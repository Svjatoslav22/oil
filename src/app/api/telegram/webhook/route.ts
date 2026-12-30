import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { readJsonWithLimit } from '@/lib/http';
import { getSupabaseAdminClient } from '@/lib/supabase/server';

const MAX_WEBHOOK_BODY_BYTES = 65_536;
const PENDING_STATUS_LINE = /\nСтатус: Очікує підтвердження$/;

interface TelegramCallbackQuery {
  id: string;
  data?: string;
  message?: {
    message_id: number;
    text?: string;
    chat?: {
      id: number | string;
    };
  };
}

interface TelegramUpdate {
  callback_query?: TelegramCallbackQuery;
}

const ACTION_PATTERN = /^(approve|reject):(LL-[A-Z0-9]+)$/;

function secretsMatch(expected: string, actual: string | null): boolean {
  if (!actual) return false;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(actual, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

async function callTelegram(token: string, method: string, payload: Record<string, unknown>) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`Telegram webhook: ${method} responded with ${res.status}`);
    }
  } catch (error) {
    // Log only error.name so the Telegram bot token in the request URL is never exposed.
    console.error(
      `Telegram webhook: ${method} failed:`,
      error instanceof Error ? error.name : 'unknown',
    );
  }
}

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const allowedChatId = process.env.TELEGRAM_CHAT_ID;
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;

  if (!token || !allowedChatId || !webhookSecret) {
    return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  }

  const headerSecret = request.headers.get('x-telegram-bot-api-secret-token');
  if (!secretsMatch(webhookSecret, headerSecret)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const bodyResult = await readJsonWithLimit(request, MAX_WEBHOOK_BODY_BYTES);
  if (!bodyResult.ok) {
    if (bodyResult.status === 413) {
      return NextResponse.json({ error: bodyResult.error }, { status: 413 });
    }
    return NextResponse.json({ ok: true });
  }

  const update = (bodyResult.data ?? {}) as TelegramUpdate;
  const query = update.callback_query;
  if (!query?.id || !query.data || !query.message?.chat) {
    return NextResponse.json({ ok: true });
  }

  if (String(query.message.chat.id) !== String(allowedChatId)) {
    await callTelegram(token, 'answerCallbackQuery', {
      callback_query_id: query.id,
      text: 'Немає доступу для зміни статусу.',
      show_alert: true,
    });
    return NextResponse.json({ ok: true });
  }

  const match = ACTION_PATTERN.exec(query.data);
  if (!match) {
    await callTelegram(token, 'answerCallbackQuery', { callback_query_id: query.id });
    return NextResponse.json({ ok: true });
  }

  const [, action, orderNumber] = match;
  let effectiveStatus: 'approved' | 'rejected' = action === 'approve' ? 'approved' : 'rejected';
  let alreadyProcessed = false;

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      const { data: updated, error } = await supabase
        .from('orders')
        .update({ status: effectiveStatus })
        .eq('order_number', orderNumber)
        .eq('status', 'pending')
        .select('id, status');

      if (error) {
        console.error('Telegram webhook: Supabase status update failed:', error.code ?? 'unknown');
        await callTelegram(token, 'answerCallbackQuery', {
          callback_query_id: query.id,
          text: 'Не вдалося оновити статус у базі даних. Спробуйте ще раз.',
          show_alert: true,
        });
        return NextResponse.json({ ok: true });
      }

      if (!updated || updated.length === 0) {
        const { data: existing, error: lookupError } = await supabase
          .from('orders')
          .select('status')
          .eq('order_number', orderNumber)
          .maybeSingle();

        if (lookupError) {
          console.error('Telegram webhook: Supabase lookup failed:', lookupError.code ?? 'unknown');
          await callTelegram(token, 'answerCallbackQuery', {
            callback_query_id: query.id,
            text: 'Не вдалося перевірити статус у базі даних. Спробуйте ще раз.',
            show_alert: true,
          });
          return NextResponse.json({ ok: true });
        }

        if (existing?.status === 'approved' || existing?.status === 'rejected') {
          effectiveStatus = existing.status;
          alreadyProcessed = true;
        } else if (!existing) {
          console.warn('Telegram webhook: order not found in Supabase:', orderNumber);
        }
      }
    } catch (error) {
      console.error(
        'Telegram webhook: Supabase request failed:',
        error instanceof Error ? error.name : 'unknown',
      );
      await callTelegram(token, 'answerCallbackQuery', {
        callback_query_id: query.id,
        text: 'Помилка з’єднання з базою даних. Спробуйте ще раз.',
        show_alert: true,
      });
      return NextResponse.json({ ok: true });
    }
  }

  const statusLabel = effectiveStatus === 'approved' ? 'Схвалено' : 'Відхилено';
  const toastText = alreadyProcessed
    ? `Замовлення ${orderNumber} вже має статус: ${statusLabel}`
    : effectiveStatus === 'approved'
      ? `Замовлення ${orderNumber} схвалено`
      : `Замовлення ${orderNumber} відхилено`;

  const originalText = query.message.text ?? `Замовлення ${orderNumber}`;
  const updatedText = PENDING_STATUS_LINE.test(originalText)
    ? originalText.replace(PENDING_STATUS_LINE, `\nСтатус: ${statusLabel}`)
    : `${originalText}\n\nСтатус: ${statusLabel}`;

  await Promise.all([
    callTelegram(token, 'editMessageText', {
      chat_id: query.message.chat.id,
      message_id: query.message.message_id,
      text: updatedText,
      reply_markup: { inline_keyboard: [] },
    }),
    callTelegram(token, 'answerCallbackQuery', {
      callback_query_id: query.id,
      text: toastText,
    }),
  ]);

  return NextResponse.json({ ok: true });
}
