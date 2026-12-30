import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { POST } from '@/app/api/telegram/webhook/route';

interface FetchCall {
  url: string;
  body: Record<string, unknown>;
}

describe('POST /api/telegram/webhook', () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;
  let fetchCalls: FetchCall[] = [];

  beforeEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = 'test-bot-token';
    process.env.TELEGRAM_CHAT_ID = '123456';
    process.env.TELEGRAM_WEBHOOK_SECRET = 'test-secret';
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    fetchCalls = [];

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
      fetchCalls.push({ url, body });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    globalThis.fetch = originalFetch;
  });

  it('returns 503 when Telegram env vars are missing', async () => {
    delete process.env.TELEGRAM_BOT_TOKEN;
    const req = new Request('http://localhost/api/telegram/webhook', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const res = await POST(req);
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { error: 'not_configured' });
  });

  it('returns 503 when TELEGRAM_WEBHOOK_SECRET is missing (fail-closed)', async () => {
    delete process.env.TELEGRAM_WEBHOOK_SECRET;
    const req = new Request('http://localhost/api/telegram/webhook', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const res = await POST(req);
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { error: 'not_configured' });
    assert.equal(fetchCalls.length, 0);
  });

  it('returns 401 when webhook secret header does not match', async () => {
    const req = new Request('http://localhost/api/telegram/webhook', {
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': 'wrong-secret' },
      body: JSON.stringify({}),
    });
    const res = await POST(req);
    assert.equal(res.status, 401);
    assert.deepEqual(await res.json(), { error: 'unauthorized' });
    assert.equal(fetchCalls.length, 0);
  });

  it('rejects callback from unauthorized chat without editing message', async () => {
    const req = new Request('http://localhost/api/telegram/webhook', {
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': 'test-secret' },
      body: JSON.stringify({
        callback_query: {
          id: 'cb-1',
          data: 'approve:LL-ABC123',
          message: {
            message_id: 42,
            text: 'Нове замовлення LL-ABC123\n\nСтатус: Очікує підтвердження',
            chat: { id: 999999 },
          },
        },
      }),
    });

    const res = await POST(req);
    assert.equal(res.status, 200);
    assert.equal(fetchCalls.length, 1);
    assert.match(fetchCalls[0]!.url, /\/answerCallbackQuery$/);
    assert.equal(fetchCalls[0]!.body.show_alert, true);
  });

  it('approves valid order callback, updates status text, and clears inline keyboard', async () => {
    const req = new Request('http://localhost/api/telegram/webhook', {
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': 'test-secret' },
      body: JSON.stringify({
        callback_query: {
          id: 'cb-2',
          data: 'approve:LL-ABC123',
          message: {
            message_id: 77,
            text: 'Нове замовлення LL-ABC123\n\nСтатус: Очікує підтвердження',
            chat: { id: 123456 },
          },
        },
      }),
    });

    const res = await POST(req);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
    assert.equal(fetchCalls.length, 2);

    const editCall = fetchCalls.find((c) => c.url.endsWith('/editMessageText'));
    const answerCall = fetchCalls.find((c) => c.url.endsWith('/answerCallbackQuery'));
    assert.ok(editCall && answerCall);
    assert.equal(editCall.body.message_id, 77);
    assert.match(String(editCall.body.text), /Статус: Схвалено$/);
    assert.deepEqual(editCall.body.reply_markup, { inline_keyboard: [] });
    assert.equal(answerCall.body.callback_query_id, 'cb-2');
    assert.match(String(answerCall.body.text), /LL-ABC123 схвалено/);
  });

  it('rejects valid order callback and sets status to Відхилено', async () => {
    const req = new Request('http://localhost/api/telegram/webhook', {
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': 'test-secret' },
      body: JSON.stringify({
        callback_query: {
          id: 'cb-3',
          data: 'reject:LL-XYZ999',
          message: {
            message_id: 88,
            text: 'Нове замовлення LL-XYZ999\n\nСтатус: Очікує підтвердження',
            chat: { id: 123456 },
          },
        },
      }),
    });

    const res = await POST(req);
    assert.equal(res.status, 200);
    const editCall = fetchCalls.find((c) => c.url.endsWith('/editMessageText'));
    assert.ok(editCall);
    assert.match(String(editCall.body.text), /Статус: Відхилено$/);
  });
});
