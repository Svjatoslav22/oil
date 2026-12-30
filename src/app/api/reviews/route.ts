import { NextResponse } from 'next/server';
import type { Review } from '@/data/reviews';
import {
  buildReviewRecord,
  formatReviewMessage,
  parseReview,
  REVIEW_COOKIE_NAME,
} from '@/lib/review';
import { getSupabaseAdminClient, getSupabasePublicClient } from '@/lib/supabase/server';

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
  const supabase = getSupabasePublicClient() ?? getSupabaseAdminClient();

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
  if (hasReviewedCookie(request)) {
    return NextResponse.json({ error: 'already_submitted' }, { status: 409 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  const parsed = parseReview(body);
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
