import { createHmac, randomBytes } from 'node:crypto';

export type ReadJsonResult =
  | { ok: true; data: unknown }
  | { ok: false; status: 400; error: 'invalid' }
  | { ok: false; status: 413; error: 'payload_too_large' };

const FALLBACK_HMAC_KEY = randomBytes(32);

function getHmacKey(): string | Buffer {
  const envSecret = process.env.RATE_LIMIT_SECRET?.trim();
  return envSecret ? envSecret : FALLBACK_HMAC_KEY;
}

/**
 * Reads and parses a JSON request body while strictly enforcing a byte limit.
 * Protects against missing or spoofed Content-Length headers via bounded streaming reads.
 */
export async function readJsonWithLimit(
  request: Request,
  maxBytes: number,
): Promise<ReadJsonResult> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return { ok: false, status: 413, error: 'payload_too_large' };
    }
  }

  if (!request.body) {
    return { ok: false, status: 400, error: 'invalid' };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, status: 413, error: 'payload_too_large' };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400, error: 'invalid' };
  }

  if (totalBytes === 0) {
    return { ok: false, status: 400, error: 'invalid' };
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const text = new TextDecoder('utf-8', { fatal: false }).decode(combined);
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, error: 'invalid' };
  }
}

function expandIpv6(raw: string): string[] | null {
  const parts = raw.split('::');
  if (parts.length > 2) return null;

  const left = parts[0] ? parts[0].split(':').filter(Boolean) : [];
  const right = parts[1] ? parts[1].split(':').filter(Boolean) : [];

  if (parts.length === 1) {
    return left.length === 8 ? left : null;
  }

  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;
  return [...left, ...Array<string>(missing).fill('0'), ...right];
}

function normalizeClientIp(raw: string): string {
  let ip = raw.trim().toLowerCase();
  if (!ip) return 'unknown';

  // Strip IPv6 zone ID if present (e.g. %eth0)
  const zoneIndex = ip.indexOf('%');
  if (zoneIndex !== -1) ip = ip.slice(0, zoneIndex);

  // Bracketed IPv6 with optional port: [::1]:3000
  if (ip.startsWith('[')) {
    const closeIdx = ip.indexOf(']');
    if (closeIdx !== -1) ip = ip.slice(1, closeIdx);
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(ip)) {
    // IPv4:port
    ip = ip.slice(0, ip.lastIndexOf(':'));
  }

  // Handle IPv4-mapped IPv6 (::ffff:192.0.2.1)
  const mappedMatch = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip);
  if (mappedMatch) return mappedMatch[1];

  // Normalize pure IPv6 addresses to their /64 prefix to limit rotation bypasses
  if (ip.includes(':')) {
    const groups = expandIpv6(ip);
    if (groups) {
      return `${groups.slice(0, 4).map((g) => g.padStart(4, '0')).join(':')}::/64`;
    }
  }

  return ip;
}

/**
 * Returns a non-reversible HMAC-SHA256 fingerprint for the caller's IP address.
 * Never logs or persists raw IP addresses or User-Agent headers.
 */
export function getClientFingerprint(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const firstForwarded = forwarded ? forwarded.split(',')[0] : null;
  const candidate = firstForwarded || request.headers.get('x-real-ip') || 'unknown';
  const normalizedIp = normalizeClientIp(candidate);
  return createHmac('sha256', getHmacKey()).update(normalizedIp).digest('hex');
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimitStatus {
  limited: boolean;
  retryAfterSeconds: number;
}

/**
 * Bounded in-memory fixed-window TTL rate limiter.
 *
 * Caveat: On serverless or multi-instance deployments, each runtime instance holds its own
 * Map and state resets on cold starts. This stops single-instance bursts and cookie-drop
 * retries immediately without requiring extra schema columns; for strict global enforcement,
 * back cooldowns with a shared store (e.g. Redis or indexed Supabase column).
 */
export class BoundedRateLimiter {
  private readonly store = new Map<string, RateLimitEntry>();
  private readonly maxKeys: number;
  private readonly maxHits: number;
  private readonly windowMs: number;

  constructor(options: { maxHits: number; windowMs: number; maxKeys?: number }) {
    this.maxHits = options.maxHits;
    this.windowMs = options.windowMs;
    this.maxKeys = options.maxKeys ?? 5_000;
  }

  private prune(now: number): void {
    for (const [key, entry] of this.store) {
      if (entry.resetAt <= now) {
        this.store.delete(key);
      }
    }
  }

  check(key: string, now = Date.now()): RateLimitStatus {
    const entry = this.store.get(key);
    if (!entry) return { limited: false, retryAfterSeconds: 0 };
    if (entry.resetAt <= now) {
      this.store.delete(key);
      return { limited: false, retryAfterSeconds: 0 };
    }
    if (entry.count >= this.maxHits) {
      return {
        limited: true,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      };
    }
    return { limited: false, retryAfterSeconds: 0 };
  }

  record(key: string, now = Date.now()): void {
    const existing = this.store.get(key);
    if (existing && existing.resetAt > now) {
      existing.count += 1;
      return;
    }

    if (this.store.size >= this.maxKeys) {
      this.prune(now);
    }
    if (this.store.size >= this.maxKeys) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, { count: 1, resetAt: now + this.windowMs });
  }

  clear(): void {
    this.store.clear();
  }
}

export const reviewCooldownLimiter = new BoundedRateLimiter({
  maxHits: 1,
  windowMs: 24 * 60 * 60 * 1000,
  maxKeys: 5_000,
});

export const orderRateLimiter = new BoundedRateLimiter({
  maxHits: 5,
  windowMs: 10 * 60 * 1000,
  maxKeys: 5_000,
});
