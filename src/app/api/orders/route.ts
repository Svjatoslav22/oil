import { NextResponse } from 'next/server';
import { formatOrderMessage, parseOrder } from '@/lib/order';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  const order = parseOrder(body);
  if (!order) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error('Orders: TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not set');
    return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  }

  // Date and time based, so two orders do not share a number in normal use.
  const orderNumber = `LL-${Date.now().toString(36).slice(-6).toUpperCase()}`;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: formatOrderMessage(order, orderNumber),
        reply_markup: {
          inline_keyboard: [
            [
              { text: 'Схвалено', callback_data: `approve:${orderNumber}` },
              { text: 'Відхилено', callback_data: `reject:${orderNumber}` },
            ],
          ],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`Orders: Telegram responded with ${res.status}`);
      return NextResponse.json({ error: 'delivery_failed' }, { status: 502 });
    }
  } catch (error) {
    // Log only the error name: the message may contain the request URL with the token.
    console.error('Orders: Telegram request failed:', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: 'delivery_failed' }, { status: 502 });
  }

  return NextResponse.json({ orderNumber, total: order.total });
}
