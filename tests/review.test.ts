import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { GET, POST } from '@/app/api/reviews/route';
import { reviewCooldownLimiter } from '@/lib/http';
import { parseReview, REVIEW_COOKIE_NAME } from '@/lib/review';

describe('parseReview', () => {
  it('accepts valid review and normalizes whitespace', () => {
    const parsed = parseReview({
      author: '  Олена  Коваль ',
      city: '  Львів ',
      rating: 5,
      product: 'Лляна олія',
      text: '  Дуже ароматна олія гарячого віджиму, замовляємо не вперше!  ',
    });

    assert.ok(parsed);
    assert.equal(parsed.author, 'Олена Коваль');
    assert.equal(parsed.city, 'Львів');
    assert.equal(parsed.rating, 5);
    assert.equal(parsed.product, 'Лляна олія');
    assert.equal(parsed.text, 'Дуже ароматна олія гарячого віджиму, замовляємо не вперше!');
  });

  it('strips ASCII control chars and BiDi overrides and rejects arrays', () => {
    assert.equal(parseReview([]), null);

    const parsed = parseReview({
      author: 'Оле\u0000на\u202E\nКоваль',
      city: 'Ль\u0007вів\u2066',
      rating: 5,
      product: 'Свіжа лляна макуха',
      text: 'Чудова\u0008 свіжа\u202B макуха\nдля ранкової\u007F каші та випічки!',
    });

    assert.ok(parsed);
    assert.equal(parsed.author, 'Олена Коваль');
    assert.equal(parsed.city, 'Львів');
    assert.equal(parsed.product, 'Свіжа лляна макуха');
    assert.equal(parsed.text, 'Чудова свіжа макуха для ранкової каші та випічки!');
  });

  it('rejects short author, short text, out-of-range rating, and ignores unknown product', () => {
    assert.equal(parseReview(null), null);
    assert.equal(
      parseReview({ author: 'А', rating: 5, text: 'Чудова свіжа олія для салатів.' }),
      null,
    );
    assert.equal(parseReview({ author: 'Олена', rating: 5, text: 'Коротко' }), null);
    assert.equal(
      parseReview({ author: 'Олена', rating: 6, text: 'Чудова свіжа олія для салатів.' }),
      null,
    );
    assert.equal(
      parseReview({ author: 'Олена', rating: 0, text: 'Чудова свіжа олія для салатів.' }),
      null,
    );
    assert.equal(
      parseReview({ author: 'Олена', rating: 4.5, text: 'Чудова свіжа олія для салатів.' }),
      null,
    );

    const withUnknownProduct = parseReview({
      author: 'Олена',
      rating: 4,
      product: 'Невідомий товар',
      text: 'Чудова свіжа олія для салатів.',
    });
    assert.ok(withUnknownProduct);
    assert.equal(withUnknownProduct.product, undefined);
  });
});

describe('/api/reviews (max 1 review per person)', () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;
  const originalConsoleError = console.error;

  beforeEach(() => {
    reviewCooldownLimiter.clear();
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
    reviewCooldownLimiter.clear();
  });

  it('GET reports alreadySubmitted=false without cookie and true with cookie', async () => {
    const res1 = await GET(new Request('http://localhost/api/reviews'));
    assert.equal(res1.status, 200);
    assert.deepEqual(await res1.json(), { alreadySubmitted: false });

    const res2 = await GET(
      new Request('http://localhost/api/reviews', {
        headers: { cookie: `${REVIEW_COOKIE_NAME}=1` },
      }),
    );
    assert.equal(res2.status, 200);
    assert.deepEqual(await res2.json(), { alreadySubmitted: true });
  });

  it('GET does not fall back to admin Supabase client when publishable key is missing', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SECRET_KEY = 'secret-admin-key';
    let fetchCalled = false;
    globalThis.fetch = (async () => {
      fetchCalled = true;
      return new Response('[]', { status: 200 });
    }) as typeof fetch;

    const res = await GET(new Request('http://localhost/api/reviews'));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { alreadySubmitted: false });
    assert.equal(fetchCalled, false);
  });

  it('POST returns 201 and sets HttpOnly cookie on first review', async () => {
    const req = new Request('http://localhost/api/reviews', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '203.0.113.10',
      },
      body: JSON.stringify({
        author: 'Тарас',
        city: 'Тернопіль',
        rating: 5,
        product: 'Лляна олія',
        text: 'Чудова крафтова олія з приємним горіховим ароматом.',
      }),
    });

    const res = await POST(req);
    assert.equal(res.status, 201);
    const data = (await res.json()) as { review: { author: string; rating: number } };
    assert.equal(data.review.author, 'Тарас');
    assert.equal(data.review.rating, 5);

    const setCookie = res.headers.get('set-cookie') ?? '';
    assert.match(setCookie, new RegExp(`${REVIEW_COOKIE_NAME}=1`));
    assert.match(setCookie, /HttpOnly/i);
  });

  it('POST returns 409 already_submitted when cookie is set', async () => {
    const req = new Request('http://localhost/api/reviews', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '203.0.113.11',
        cookie: `${REVIEW_COOKIE_NAME}=1`,
      },
      body: JSON.stringify({
        author: 'Тарас',
        rating: 5,
        text: 'Спроба залишити другий відгук підряд.',
      }),
    });

    const res = await POST(req);
    assert.equal(res.status, 409);
    assert.deepEqual(await res.json(), { error: 'already_submitted' });
  });

  it('POST returns 409 already_submitted for duplicate IP even without cookie', async () => {
    const payload = JSON.stringify({
      author: 'Оксана',
      rating: 5,
      text: 'Справді смачна олія гарячого віджиму.',
    });

    const first = await POST(
      new Request('http://localhost/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '198.51.100.25',
        },
        body: payload,
      }),
    );
    assert.equal(first.status, 201);

    const second = await POST(
      new Request('http://localhost/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '198.51.100.25',
        },
        body: payload,
      }),
    );
    assert.equal(second.status, 409);
    assert.deepEqual(await second.json(), { error: 'already_submitted' });
  });

  it('POST returns 400 on invalid payload and does not consume IP cooldown', async () => {
    const bad = await POST(
      new Request('http://localhost/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '198.51.100.30',
        },
        body: JSON.stringify({ author: 'О', rating: 5, text: 'Ок' }),
      }),
    );
    assert.equal(bad.status, 400);
    assert.deepEqual(await bad.json(), { error: 'invalid' });

    const good = await POST(
      new Request('http://localhost/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '198.51.100.30',
        },
        body: JSON.stringify({
          author: 'Олена',
          rating: 5,
          text: 'Тепер відгук валідний і має пройти!',
        }),
      }),
    );
    assert.equal(good.status, 201);
  });

  it('POST returns 400 on malformed JSON and 413 on oversized payload', async () => {
    const malformed = await POST(
      new Request('http://localhost/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '198.51.100.40',
        },
        body: '{not-json',
      }),
    );
    assert.equal(malformed.status, 400);
    assert.deepEqual(await malformed.json(), { error: 'invalid' });

    const oversized = await POST(
      new Request('http://localhost/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '198.51.100.41',
        },
        body: JSON.stringify({
          author: 'Олена',
          rating: 5,
          text: 'а'.repeat(20_000),
        }),
      }),
    );
    assert.equal(oversized.status, 413);
    assert.deepEqual(await oversized.json(), { error: 'payload_too_large' });
  });

  it('POST logs only error.name when Telegram fetch throws a token-bearing error', async () => {
    const secretToken = 'SUPER_SECRET_BOT_TOKEN_12345';
    process.env.TELEGRAM_BOT_TOKEN = secretToken;
    process.env.TELEGRAM_CHAT_ID = '123456';

    const logged: string[] = [];
    console.error = (...args: unknown[]) => {
      logged.push(args.map((a) => String(a)).join(' '));
    };

    globalThis.fetch = (async () => {
      throw new TypeError(`request to https://api.telegram.org/bot${secretToken}/sendMessage failed`);
    }) as typeof fetch;

    const res = await POST(
      new Request('http://localhost/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '198.51.100.55',
        },
        body: JSON.stringify({
          author: 'Олена',
          rating: 5,
          text: 'Чудова олія гарячого віджиму з приємним смаком.',
        }),
      }),
    );

    assert.equal(res.status, 201);
    assert.ok(logged.some((line) => line.includes('TypeError')));
    assert.ok(logged.every((line) => !line.includes(secretToken)));
  });
});
