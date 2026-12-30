import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  getClientFingerprint,
  orderRateLimiter,
  readJsonWithLimit,
} from '@/lib/http';
import { formatOrderMessage, parseOrder } from '@/lib/order';
import { getSupabaseAdminClient } from '@/lib/supabase/server';

const MAX_ORDER_BODY_BYTES = 16_384;

interface TelegramSendResponse {
  ok?: boolean;
  result?: {
    message_id?: number;
  };
}

export async function POST(request: Request) {
  const clientFingerprint = getClientFingerprint(request);
  const rateLimit = orderRateLimiter.check(clientFingerprint);
  if (rateLimit.limited) {
    return NextResponse.json(
      { error: 'rate_limited' },
      {
        status: 429,
        headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
      },
    );
  }

  const bodyResult = await readJsonWithLimit(request, MAX_ORDER_BODY_BYTES);
  if (!bodyResult.ok) {
    return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const order = parseOrder(bodyResult.data);
  if (!order) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error('Orders: TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not set');
    return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  }

  // Record only after validation and configuration checks pass so 400/413/503 do not consume quota.
  orderRateLimiter.record(clientFingerprint);

  // Timestamp + random suffix prevents same-millisecond collisions while matching ^LL-[A-Z0-9]+$.
  const orderNumber = `LL-${Date.now().toString(36).slice(-6).toUpperCase()}${randomBytes(2).toString('hex').toUpperCase()}`;
  let telegramMessageId: number | null = null;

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
    try {
      const telegramData = (await res.json()) as TelegramSendResponse;
      const msgId = telegramData?.result?.message_id;
      if (typeof msgId === 'number' && Number.isInteger(msgId)) {
        telegramMessageId = msgId;
      }
    } catch {
      // Non-critical: Telegram already accepted the message.
    }
  } catch (error) {
    // Log only the error name: the message may contain the request URL with the token.
    console.error('Orders: Telegram request failed:', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: 'delivery_failed' }, { status: 502 });
  }

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      const { data: savedOrder, error: orderError } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          customer_name: order.name,
          phone: order.phone,
          city: order.city,
          comment: order.comment,
          total_uah: order.total,
          status: 'pending',
          telegram_message_id: telegramMessageId,
        })
        .select('id')
        .single();

      if (orderError || !savedOrder) {
        console.error('Orders: Supabase order insert failed:', orderError?.code ?? 'unknown');
      } else {
        const { error: itemsError } = await supabase.from('order_items').insert(
          order.lines.map((line) => ({
            order_id: savedOrder.id,
            product_id: line.productId,
            variant_id: line.variantId,
            product_name: line.name,
            variant_label: line.variantLabel,
            unit_price_uah: line.price,
            quantity: line.quantity,
          })),
        );
        if (itemsError) {
          console.error('Orders: Supabase order_items insert failed:', itemsError.code ?? 'unknown');
          // Roll back parent row so no orphaned order without items remains.
          const { error: cleanupError } = await supabase
            .from('orders')
            .delete()
            .eq('id', savedOrder.id);
          if (cleanupError) {
            console.error('Orders: Supabase rollback failed:', cleanupError.code ?? 'unknown');
          }
        }
      }
    } catch (error) {
      console.error(
        'Orders: Supabase persistence failed:',
        error instanceof Error ? error.name : 'unknown',
      );
    }
  }

  return NextResponse.json({ orderNumber, total: order.total });
}
