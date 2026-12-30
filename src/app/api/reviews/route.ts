import { NextResponse } from 'next/server';
import type { Review } from '@/data/reviews';
import {
  getClientFingerprint,
  readJsonWithLimit,
  reviewCooldownLimiter,
} from '@/lib/http';
import {
  buildReviewRecord,
  formatReviewMessage,
  parseReview,
  REVIEW_COOKIE_NAME,
} from '@/lib/review';
import { getSupabaseAdminClient, getSupabasePublicClient } from '@/lib/supabase/server';

const MAX_REVIEW_BODY_BYTES = 16_384;

function hasReviewedCookie(request: Request): boolean {
  const cookieHeader = request.headers.get('cookie') ?? '';
  return cookieHeader
    .split(';')
    .some((part) => part.trim() === `${REVIEW_COOKIE_NAME}=1`);
}

function mapReviewRow(row: {
  id: number;
  author: string;
  city: string | null;
  rating: number;
  product: string | null;
  text: string;
  review_date: string;
}): Review {
  return {
    id: String(row.id),
    author: row.author,
    ...(row.city ? { city: row.city } : {}),
    rating: row.rating,
    ...(row.product ? { product: row.product } : {}),
    text: row.text,
    date: row.review_date,
  };
}

export async function GET(request: Request) {
  const alreadySubmitted = hasReviewedCookie(request);
  // Least privilege: unauthenticated GET must only use the RLS-enforced public client.
  const supabase = getSupabasePublicClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('id, author, city, rating, product, text, review_date')
        .eq('is_published', true)
        .order('review_date', { ascending: false })
        .order('id', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Reviews: Supabase fetch failed:', error.code ?? 'unknown');
      } else if (data) {
        return NextResponse.json(
          {
            alreadySubmitted,
            reviews: data.map(mapReviewRow),
          },
          { headers: { 'Cache-Control': 'private, no-store' } },
        );
      }
    } catch (error) {
      console.error(
        'Reviews: Supabase GET failed:',
        error instanceof Error ? error.name : 'unknown',
      );
    }
  }

  return NextResponse.json(
    { alreadySubmitted },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export async function POST(request: Request) {
  const clientFingerprint = getClientFingerprint(request);
  if (hasReviewedCookie(request) || reviewCooldownLimiter.check(clientFingerprint).limited) {
    return NextResponse.json({ error: 'already_submitted' }, { status: 409 });
  }

  const bodyResult = await readJsonWithLimit(request, MAX_REVIEW_BODY_BYTES);
  if (!bodyResult.ok) {
    return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = parseReview(bodyResult.data);
  if (!parsed) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  let review: Review;
  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .insert({
          author: parsed.author,
          city: parsed.city ?? null,
          rating: parsed.rating,
          product: parsed.product ?? null,
          text: parsed.text,
        })
        .select('id, author, city, rating, product, text, review_date')
        .single();

      if (error || !data) {
        console.error('Reviews: Supabase insert failed:', error?.code ?? 'unknown');
        return NextResponse.json({ error: 'storage_failed' }, { status: 502 });
      }
      review = mapReviewRow(data);
    } catch (error) {
      console.error(
        'Reviews: Supabase POST failed:',
        error instanceof Error ? error.name : 'unknown',
      );
      return NextResponse.json({ error: 'storage_failed' }, { status: 502 });
    }
  } else {
    review = buildReviewRecord(parsed);
  }

  // Record the 24h per-IP cooldown only after validation and persistence succeed (201 path).
  reviewCooldownLimiter.record(clientFingerprint);

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (token && chatId) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: formatReviewMessage(review),
        }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) {
        console.error(`Reviews: Telegram responded with ${res.status}`);
      }
    } catch (error) {
      // Log only error.name so the Telegram bot token in the URL is never exposed.
      console.error('Reviews: Telegram request failed:', error instanceof Error ? error.name : 'unknown');
    }
  }

  const response = NextResponse.json({ review }, { status: 201 });
  response.cookies.set(REVIEW_COOKIE_NAME, '1', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
