import { CATALOG_PRODUCTS } from '@/data/catalog';

export interface OrderRequest {
  name: string;
  phone: string;
  city: string;
  comment: string;
  items: { productId: string; variantId: string; quantity: number }[];
}

export interface OrderLine {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  price: number;
  quantity: number;
}

export interface Order {
  name: string;
  phone: string;
  city: string;
  comment: string;
  lines: OrderLine[];
  total: number;
}

const CONTROL_AND_BIDI_CHARS = '[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F\\u202A-\\u202E\\u2066-\\u2069]';
const CONTROL_AND_BIDI_PATTERN = new RegExp(CONTROL_AND_BIDI_CHARS, 'g');
const HAS_CONTROL_OR_BIDI_PATTERN = new RegExp(CONTROL_AND_BIDI_CHARS);
const PHONE_PATTERN = /^[+\d\s\-()]{10,30}$/;

function cleanSingleLine(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  // Cap raw input before running regexes to keep processing bounded.
  const bounded = value.slice(0, max * 4);
  return bounded
    .replace(CONTROL_AND_BIDI_PATTERN, '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function cleanComment(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  const bounded = value.slice(0, max * 4);
  // Collapse newlines to spaces so untrusted comments cannot spoof Telegram status/total lines.
  return bounded
    .replace(CONTROL_AND_BIDI_PATTERN, '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** Validates an untrusted request body. Prices always come from the catalog, never from the client. */
export function parseOrder(body: unknown): Order | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const data = body as Record<string, unknown>;

  if (typeof data.phone !== 'string') return null;
  const rawPhone = data.phone.slice(0, 120);
  if (/[\r\n]/.test(rawPhone) || HAS_CONTROL_OR_BIDI_PATTERN.test(rawPhone)) return null;

  const name = cleanSingleLine(data.name, 80);
  const phone = cleanSingleLine(rawPhone, 30);
  const city = cleanSingleLine(data.city, 80);
  const comment = cleanComment(data.comment, 500);
  const digits = phone.replace(/\D/g, '').length;
  if (
    name.length < 2 ||
    city.length < 2 ||
    !PHONE_PATTERN.test(phone) ||
    digits < 10 ||
    digits > 13
  ) {
    return null;
  }

  if (!Array.isArray(data.items) || data.items.length === 0 || data.items.length > 20) return null;

  const lines: OrderLine[] = [];
  for (const raw of data.items) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const item = raw as Record<string, unknown>;
    const product = CATALOG_PRODUCTS.find((p) => p.id === item.productId);
    const variant = product?.variants.find((v) => v.id === item.variantId);
    const quantity = item.quantity;
    if (!product || !variant) return null;
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      return null;
    }
    lines.push({
      productId: product.id,
      variantId: variant.id,
      name: product.name,
      variantLabel: variant.label,
      price: variant.price,
      quantity,
    });
  }

  const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  return { name, phone, city, comment, lines, total };
}

/** Plain text on purpose: without parse_mode, customer input cannot inject formatting. */
export function formatOrderMessage(order: Order, orderNumber: string): string {
  return [
    `Нове замовлення ${orderNumber}`,
    '',
    ...order.lines.map(
      (l) => `• ${l.name}, ${l.variantLabel} × ${l.quantity} = ${l.price * l.quantity} ₴`,
    ),
    '',
    `Разом: ${order.total} ₴`,
    '',
    `Ім’я: ${order.name}`,
    `Телефон: ${order.phone}`,
    `Місто: ${order.city}`,
    ...(order.comment ? [`Коментар: ${order.comment}`] : []),
    '',
    'Статус: Очікує підтвердження',
  ].join('\n');
}
