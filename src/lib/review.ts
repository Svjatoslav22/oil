import { CATALOG_PRODUCTS } from '@/data/catalog';
import type { Review } from '@/data/reviews';

export const REVIEW_COOKIE_NAME = 'llineom_reviewed';

export interface ReviewInput {
  author: string;
  city?: string;
  rating: number;
  product?: string;
  text: string;
}

const CONTROL_AND_BIDI_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;

function cleanText(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  // Cap raw input before running regexes to avoid unnecessary work on oversized strings.
  const bounded = value.slice(0, max * 4);
  return bounded
    .replace(CONTROL_AND_BIDI_PATTERN, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

const ALLOWED_PRODUCTS = new Set(CATALOG_PRODUCTS.map((p) => p.name));

/** Validates an untrusted review submission. Returns null if invalid. */
export function parseReview(body: unknown): ReviewInput | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const data = body as Record<string, unknown>;

  const author = cleanText(data.author, 60);
  const city = cleanText(data.city, 60);
  const text = cleanText(data.text, 600);
  const productRaw = cleanText(data.product, 80);
  const rating = data.rating;

  if (author.length < 2) return null;
  if (text.length < 10) return null;
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return null;
  }

  const product = productRaw && ALLOWED_PRODUCTS.has(productRaw) ? productRaw : undefined;

  return {
    author,
    ...(city ? { city } : {}),
    rating,
    ...(product ? { product } : {}),
    text,
  };
}

export function buildReviewRecord(input: ReviewInput, now = new Date()): Review {
  const id = `rev-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const date = now.toISOString().slice(0, 10);
  return {
    id,
    author: input.author,
    ...(input.city ? { city: input.city } : {}),
    rating: input.rating,
    ...(input.product ? { product: input.product } : {}),
    text: input.text,
    date,
  };
}

/** Plain text on purpose: without parse_mode, user input cannot inject formatting. */
export function formatReviewMessage(review: Review): string {
  const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
  return [
    `Новий відгук (${stars} ${review.rating}/5)`,
    '',
    `Автор: ${review.author}${review.city ? `, ${review.city}` : ''}`,
    ...(review.product ? [`Товар: ${review.product}`] : []),
    '',
    review.text,
  ].join('\n');
}
