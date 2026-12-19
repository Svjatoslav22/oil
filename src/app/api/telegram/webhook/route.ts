import { NextResponse } from 'next/server';

interface TelegramCallbackQuery {
  id: string;
  data?: string;
  message?: {
    message_id: number;
    text?: string;
    chat: {
      id: number | string;
    };
  };
}

interface TelegramUpdate {
  callback_query?: TelegramCallbackQuery;
}

const ACTION_PATTERN = /^(approve|reject):(LL-[A-Z0-9]+)$/;

async function callTelegram(token: string, method: string, payload: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    console.error(`Telegram webhook: ${method} responded with ${res.status}`);
  }
}

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const allowedChatId = process.env.TELEGRAM_CHAT_ID;
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;

  if (!token || !allowedChatId) {
    return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  }

  if (webhookSecret) {
    const headerSecret = request.headers.get('x-telegram-bot-api-secret-token');
    if (headerSecret !== webhookSecret) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }
  }

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ ok: true });
  }

  const query = update.callback_query;
  if (!query || !query.data || !query.message) {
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
  const statusLabel = action === 'approve' ? 'Схвалено' : 'Відхилено';
  const toastText =
    action === 'approve'
      ? `Замовлення ${orderNumber} схвалено`
      : `Замовлення ${orderNumber} відхилено`;

  // TODO: Update order status in Supabase here when database integration is connected.

  const originalText = query.message.text ?? `Замовлення ${orderNumber}`;
  const updatedText = originalText.includes('Статус:')
    ? originalText.replace(/Статус:.*$/, `Статус: ${statusLabel}`)
    : `${originalText}\n\nСтатус: ${statusLabel}`;

  try {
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
  } catch (error) {
    console.error(
      'Telegram webhook: request failed:',
      error instanceof Error ? error.name : 'unknown',
    );
  }

  return NextResponse.json({ ok: true });
}
