import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { GET, POST } from '@/app/api/reviews/route';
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

  beforeEach(() => {
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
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

  it('POST returns 201 and sets HttpOnly cookie on first review', async () => {
    const req = new Request('http://localhost/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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

  it('POST returns 409 already_submitted when user tries to leave a second review', async () => {
    const req = new Request('http://localhost/api/reviews', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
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

  it('POST returns 400 on invalid payload', async () => {
    const req = new Request('http://localhost/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author: 'О', rating: 5, text: 'Ок' }),
    });

    const res = await POST(req);
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'invalid' });
  });
});
