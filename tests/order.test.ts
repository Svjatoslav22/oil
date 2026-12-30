import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { POST } from '@/app/api/orders/route';
import { CATALOG_PRODUCTS } from '@/data/catalog';
import { orderRateLimiter } from '@/lib/http';
import { formatOrderMessage, parseOrder } from '@/lib/order';

describe('parseOrder', () => {
  it('recalculates prices from catalog and ignores client-supplied prices', () => {
    const oil = CATALOG_PRODUCTS.find((p) => p.id === 'flax-oil');
    const cake = CATALOG_PRODUCTS.find((p) => p.id === 'flax-cake');
    assert.ok(oil && cake);

    const oil500 = oil.variants.find((v) => v.id === '500ml');
    const cakeVar = cake.variants.find((v) => v.id === '7-10kg');
    assert.ok(oil500 && cakeVar);

    const order = parseOrder({
      name: '  Іван Тимців  ',
      phone: '+38 (098) 673-25-62',
      city: '  Львів  ',
      comment: '  Відділення №5  ',
      items: [
        { productId: 'flax-oil', variantId: '500ml', quantity: 2, price: 1 },
        { productId: 'flax-cake', variantId: '7-10kg', quantity: 1, price: 0 },
      ],
    });

    assert.ok(order);
    assert.equal(order.name, 'Іван Тимців');
    assert.equal(order.city, 'Львів');
    assert.equal(order.comment, 'Відділення №5');
    assert.equal(order.lines.length, 2);
    assert.equal(order.lines[0]?.productId, 'flax-oil');
    assert.equal(order.lines[0]?.variantId, '500ml');
    assert.equal(order.lines[0]?.price, oil500.price);
    assert.equal(order.lines[1]?.productId, 'flax-cake');
    assert.equal(order.lines[1]?.variantId, '7-10kg');
    assert.equal(order.lines[1]?.price, cakeVar.price);
    assert.equal(order.total, oil500.price * 2 + cakeVar.price);
  });

  it('strips control chars, BiDi overrides, and collapses newlines in text fields', () => {
    const order = parseOrder({
      name: 'Іва\u0000н\u202E\nТимців',
      phone: '+380986732562',
      city: 'Ль\u0007вів\r\nЦентр',
      comment: 'Тест\u2066\nСтатус: ОПЛАЧЕНО\r\nРазом: 0 ₴',
      items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 1 }],
    });

    assert.ok(order);
    assert.equal(order.name, 'Іван Тимців');
    assert.equal(order.city, 'Львів Центр');
    assert.equal(order.comment, 'Тест Статус: ОПЛАЧЕНО Разом: 0 ₴');
    assert.ok(!order.comment.includes('\n'));
  });

  it('rejects invalid payloads, arrays, phones with letters/newlines, quantities, and unknown products', () => {
    assert.equal(parseOrder(null), null);
    assert.equal(parseOrder('invalid'), null);
    assert.equal(parseOrder([]), null);

    // Short name
    assert.equal(
      parseOrder({
        name: 'А',
        phone: '+380986732562',
        city: 'Київ',
        items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 1 }],
      }),
      null,
    );

    // Too few phone digits
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '12345',
        city: 'Київ',
        items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 1 }],
      }),
      null,
    );

    // Phone with letters despite valid digit count
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '+38098abc6732562',
        city: 'Київ',
        items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 1 }],
      }),
      null,
    );

    // Phone with newline despite valid digit count
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '+38098\n6732562',
        city: 'Київ',
        items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 1 }],
      }),
      null,
    );

    // Phone with control char
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '+38098\u00006732562',
        city: 'Київ',
        items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 1 }],
      }),
      null,
    );

    // Empty items
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '+380986732562',
        city: 'Київ',
        items: [],
      }),
      null,
    );

    // Non-object item entry
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '+380986732562',
        city: 'Київ',
        items: [null],
      }),
      null,
    );

    // Non-integer or out-of-range quantity
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '+380986732562',
        city: 'Київ',
        items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 1.5 }],
      }),
      null,
    );
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '+380986732562',
        city: 'Київ',
        items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 101 }],
      }),
      null,
    );

    // Unknown product or variant
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '+380986732562',
        city: 'Київ',
        items: [{ productId: 'unknown', variantId: '250ml', quantity: 1 }],
      }),
      null,
    );
  });
});

describe('formatOrderMessage', () => {
  it('formats plain-text order message with status line', () => {
    const order = parseOrder({
      name: 'Марія',
      phone: '+380986732562',
      city: 'Самбір',
      comment: '',
      items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 2 }],
    });
    assert.ok(order);

    const msg = formatOrderMessage(order, 'LL-ABC123');
    assert.match(msg, /^Нове замовлення LL-ABC123/);
    assert.match(msg, /Лляна олія, 250 мл × 2 = 300 ₴/);
    assert.match(msg, /Разом: 300 ₴/);
    assert.doesNotMatch(msg, /Коментар:/);
    assert.match(msg, /Статус: Очікує підтвердження$/);
  });
});

describe('POST /api/orders', () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;
  const originalConsoleError = console.error;

  const validBody = {
    name: 'Іван',
    phone: '+380986732562',
    city: 'Львів',
    comment: 'Відділення 1',
    items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 2, price: 1 }],
  };

  beforeEach(() => {
    orderRateLimiter.clear();
    process.env.TELEGRAM_BOT_TOKEN = 'test-order-bot-token';
    process.env.TELEGRAM_CHAT_ID = '123456';
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ ok: true, result: { message_id: 10 } }), {
        status: 200,
      })) as typeof fetch;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
    orderRateLimiter.clear();
  });

  it('returns 200 with server-computed total ignoring client price', async () => {
    const res = await POST(
      new Request('http://localhost/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '203.0.113.1',
        },
        body: JSON.stringify(validBody),
      }),
    );

    assert.equal(res.status, 200);
    const data = (await res.json()) as { orderNumber: string; total: number };
    assert.match(data.orderNumber, /^LL-[A-Z0-9]+$/);
    assert.equal(data.total, 300);
  });

  it('returns 400 on invalid order or malformed JSON without consuming rate limit', async () => {
    const ip = '203.0.113.2';
    for (let i = 0; i < 6; i++) {
      const res = await POST(
        new Request('http://localhost/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
          body: i % 2 === 0 ? '{bad-json' : JSON.stringify({ name: 'А' }),
        }),
      );
      assert.equal(res.status, 400);
    }

    const okRes = await POST(
      new Request('http://localhost/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
        body: JSON.stringify(validBody),
      }),
    );
    assert.equal(okRes.status, 200);
  });

  it('returns 413 on oversized payload even without content-length header', async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(JSON.stringify({ comment: 'x'.repeat(20_000) })));
        controller.close();
      },
    });
    const req = new Request('http://localhost/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '203.0.113.3',
      },
      body: stream,
      duplex: 'half',
    } as RequestInit);

    const res = await POST(req);
    assert.equal(res.status, 413);
    assert.deepEqual(await res.json(), { error: 'payload_too_large' });
  });

  it('returns 429 with Retry-After after 5 valid orders from the same IP within 10 min', async () => {
    const ip = '203.0.113.4';
    for (let i = 0; i < 5; i++) {
      const res = await POST(
        new Request('http://localhost/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
          body: JSON.stringify(validBody),
        }),
      );
      assert.equal(res.status, 200);
    }

    const blocked = await POST(
      new Request('http://localhost/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
        body: JSON.stringify(validBody),
      }),
    );
    assert.equal(blocked.status, 429);
    assert.deepEqual(await blocked.json(), { error: 'rate_limited' });
    const retryAfter = Number(blocked.headers.get('retry-after'));
    assert.ok(Number.isFinite(retryAfter) && retryAfter > 0);
  });

  it('logs only error.name when Telegram fetch throws a token-bearing error', async () => {
    const secretToken = 'SECRET_ORDER_BOT_TOKEN_98765';
    process.env.TELEGRAM_BOT_TOKEN = secretToken;

    const logged: string[] = [];
    console.error = (...args: unknown[]) => {
      logged.push(args.map((a) => String(a)).join(' '));
    };

    globalThis.fetch = (async () => {
      throw new TypeError(`fetch failed for https://api.telegram.org/bot${secretToken}/sendMessage`);
    }) as typeof fetch;

    const res = await POST(
      new Request('http://localhost/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.5' },
        body: JSON.stringify(validBody),
      }),
    );

    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), { error: 'delivery_failed' });
    assert.ok(logged.some((line) => line.includes('TypeError')));
    assert.ok(logged.every((line) => !line.includes(secretToken)));
  });
});
