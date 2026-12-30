'use client';

import { useEffect, useState } from 'react';
import { CATALOG_PRODUCTS } from '@/data/catalog';
import { INITIAL_REVIEWS, type Review } from '@/data/reviews';

const STORAGE_KEY = 'llineom_user_review_v1';

function formatReviewDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5 text-[#8c520c]" aria-label={`Оцінка ${rating} з 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} aria-hidden="true" className={n <= rating ? 'opacity-100' : 'opacity-25'}>
          ★
        </span>
      ))}
    </div>
  );
}

export function ReviewsSection() {
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);

  const [author, setAuthor] = useState('');
  const [city, setCity] = useState('');
  const [product, setProduct] = useState<string>(CATALOG_PRODUCTS[0]?.name ?? '');
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Review>;
        if (
          parsed &&
          typeof parsed.id === 'string' &&
          typeof parsed.author === 'string' &&
          typeof parsed.text === 'string' &&
          typeof parsed.date === 'string' &&
          typeof parsed.rating === 'number' &&
          parsed.rating >= 1 &&
          parsed.rating <= 5
        ) {
          setUserReview(parsed as Review);
          setAlreadySubmitted(true);
        }
      }
    } catch {
      // Ignore storage read errors in restricted browsing modes.
    }

    let cancelled = false;
    fetch('/api/reviews')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { alreadySubmitted?: boolean; reviews?: Review[] } | null) => {
        if (cancelled || !data) return;
        if (data.alreadySubmitted) {
          setAlreadySubmitted(true);
        }
        if (Array.isArray(data.reviews) && data.reviews.length > 0) {
          setReviews(data.reviews);
        }
      })
      .catch(() => {
        // Non-critical check; server still enforces the 1-review cookie on POST.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const allReviews =
    userReview && !reviews.some((item) => item.id === userReview.id)
      ? [userReview, ...reviews]
      : reviews;
  const averageRating =
    allReviews.reduce((sum, item) => sum + item.rating, 0) / Math.max(1, allReviews.length);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (alreadySubmitted || submitting) return;

    const cleanAuthor = author.trim();
    const cleanText = text.trim();
    if (cleanAuthor.length < 2) {
      setErrorMsg('Вкажіть ваше ім’я (щонайменше 2 символи).');
      return;
    }
    if (cleanText.length < 10) {
      setErrorMsg('Напишіть хоча б кілька слів у відгуку (від 10 символів).');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: cleanAuthor,
          city: city.trim(),
          product,
          rating,
          text: cleanText,
        }),
      });

      if (res.status === 409) {
        setAlreadySubmitted(true);
        setErrorMsg('Ви вже залишали відгук — можна залишити лише 1 відгук.');
        return;
      }

      if (!res.ok) {
        setErrorMsg('Не вдалося надіслати відгук. Перевірте поля та спробуйте ще раз.');
        return;
      }

      const data = (await res.json()) as { review: Review };
      setUserReview(data.review);
      setAlreadySubmitted(true);
      setAuthor('');
      setCity('');
      setText('');
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data.review));
      } catch {
        // Ignore storage write errors.
      }
    } catch {
      setErrorMsg('Помилка з’єднання. Спробуйте ще раз трохи пізніше.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="relative z-10 scroll-mt-24 border-t border-[#421e12]/22 bg-[#f8efe5] py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 min-[400px]:px-5 sm:px-8 lg:px-12">
        {/* Section header */}
        <div className="reveal-block border-y-[3px] border-double border-[#421e12]/35 py-6 md:py-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-sm tracking-[0.01em] text-[#8c520c]">Відгуки покупців</p>
              <h2
                id="reviews-heading"
                className="mt-2 text-[clamp(2.25rem,5.4vw,4.5rem)] leading-[0.96] tracking-[-0.015em] text-balance text-[#421e12]"
              >
                Що кажуть про нашу олію
              </h2>
            </div>

            <div className="flex items-baseline gap-3 self-start md:self-end">
              <span className="text-4xl leading-none text-[#8c520c] tabular-nums">
                {averageRating.toFixed(1)}
              </span>
              <div className="text-sm text-[#5c3322]">
                <StarRow rating={Math.round(averageRating)} />
                <p className="mt-0.5 tabular-nums">На основі {allReviews.length} відгуків</p>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews grid */}
        <div className="reveal-block mt-10 grid grid-cols-1 gap-5 md:mt-14 md:grid-cols-3">
          {allReviews.map((review) => {
            const isOwn = userReview?.id === review.id;
            return (
              <article
                key={review.id}
                className={`flex flex-col justify-between rounded-[16px] border p-6 ${
                  isOwn
                    ? 'border-[#8c520c]/55 bg-[#fbf3ec]'
                    : 'border-[#421e12]/14 bg-[#fbf3ec]/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <StarRow rating={review.rating} />
                    {isOwn && (
                      <span className="rounded-[6px] bg-[#4a2316] px-2.5 py-0.5 text-xs tracking-[0.01em] text-[#fff8f0]">
                        Ваш відгук
                      </span>
                    )}
                  </div>

                  <p className="mt-4 text-base leading-[1.6] text-[#421e12]/90 md:text-lg">
                    «{review.text}»
                  </p>
                </div>

                <div className="mt-6 border-t border-[#421e12]/12 pt-4">
                  <p className="text-base text-[#421e12]">
                    {review.author}
                    {review.city ? <span className="text-[#5c3322]"> · {review.city}</span> : null}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs tracking-[0.01em] text-[#5c3322]">
                    {review.product ? <span className="text-[#8c520c]">{review.product}</span> : <span />}
                    <time dateTime={review.date}>{formatReviewDate(review.date)}</time>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Leave a review block (strictly max 1 per person) */}
        <div className="reveal-block mt-10 rounded-[20px] border border-[#421e12]/16 bg-[#fbf3ec] p-6 sm:p-8 md:mt-14">
          {alreadySubmitted ? (
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm tracking-[0.01em] text-[#8c520c]">Дякуємо за відгук</p>
                <h3 className="mt-1 text-2xl text-[#421e12] md:text-3xl">
                  Ви вже залишили свій відгук
                </h3>
                <p className="mt-2 max-w-prose text-base text-[#5c3322]">
                  Щоб відгуки залишалися чесними, кожен покупець може залишити не більше одного
                  відгуку.
                </p>
              </div>
              <span className="rounded-[8px] border border-[#8c520c]/35 bg-[#efe0ce]/70 px-4 py-2 text-sm text-[#421e12]">
                1 / 1 відгук надіслано
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <p className="text-sm tracking-[0.01em] text-[#8c520c]">Поділіться враженням</p>
                  <h3 className="mt-1 text-2xl text-[#421e12] md:text-3xl">Залишити відгук</h3>
                </div>
                <p className="text-sm text-[#5c3322]">Можна залишити 1 відгук</p>
              </div>

              {/* Star rating selector */}
              <div>
                <span className="block text-sm tracking-[0.01em] text-[#5c3322]">Ваша оцінка</span>
                <div
                  role="radiogroup"
                  aria-label="Оцінка від 1 до 5 зірок"
                  className="mt-2 inline-flex items-center gap-1"
                >
                  {[1, 2, 3, 4, 5].map((value) => {
                    const active = value <= rating;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={rating === value}
                        aria-label={`${value} з 5`}
                        onClick={() => setRating(value)}
                        className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-[8px] text-2xl transition-colors ${
                          active
                            ? 'text-[#8c520c]'
                            : 'text-[#421e12]/25 hover:text-[#8c520c]/70'
                        }`}
                      >
                        ★
                      </button>
                    );
                  })}
                  <span className="ml-2 text-sm text-[#5c3322] tabular-nums">{rating} / 5</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-sm tracking-[0.01em] text-[#5c3322]">Ім’я *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Наприклад, Олена"
                    className="mt-1.5 w-full rounded-[10px] border border-[#421e12]/22 bg-[#f8efe5] px-4 py-3 text-base text-[#421e12] placeholder:text-[#5c3322]/55 focus:border-[#8c520c] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-sm tracking-[0.01em] text-[#5c3322]">Місто</span>
                  <input
                    type="text"
                    maxLength={60}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Львів, Київ..."
                    className="mt-1.5 w-full rounded-[10px] border border-[#421e12]/22 bg-[#f8efe5] px-4 py-3 text-base text-[#421e12] placeholder:text-[#5c3322]/55 focus:border-[#8c520c] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-sm tracking-[0.01em] text-[#5c3322]">Товар</span>
                  <select
                    value={product}
                    onChange={(e) => setProduct(e.target.value)}
                    className="mt-1.5 w-full rounded-[10px] border border-[#421e12]/22 bg-[#f8efe5] px-4 py-3 text-base text-[#421e12] focus:border-[#8c520c] focus:outline-none"
                  >
                    {CATALOG_PRODUCTS.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm tracking-[0.01em] text-[#5c3322]">Ваш відгук *</span>
                  <span className="text-xs text-[#5c3322]/80 tabular-nums">{text.length} / 600</span>
                </div>
                <textarea
                  required
                  minLength={10}
                  maxLength={600}
                  rows={3}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Розкажіть про смак, аромат або доставку..."
                  className="mt-1.5 w-full rounded-[10px] border border-[#421e12]/22 bg-[#f8efe5] px-4 py-3 text-base text-[#421e12] placeholder:text-[#5c3322]/55 focus:border-[#8c520c] focus:outline-none"
                />
              </label>

              {errorMsg && (
                <p role="alert" className="text-sm text-[#a6341b]">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="cursor-pointer rounded-[10px] bg-[#4a2316] px-7 py-3.5 text-sm tracking-[0.01em] text-[#fff8f0] transition-colors hover:bg-[#2d130a] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Надсилаємо...' : 'Надіслати відгук'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
