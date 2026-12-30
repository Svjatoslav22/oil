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

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/** Validates an untrusted request body. Prices always come from the catalog, never from the client. */
export function parseOrder(body: unknown): Order | null {
  if (!body || typeof body !== 'object') return null;
  const data = body as Record<string, unknown>;

  const name = text(data.name, 80);
  const phone = text(data.phone, 30);
  const city = text(data.city, 80);
  const comment = text(data.comment, 500);
  const digits = phone.replace(/\D/g, '').length;
  if (name.length < 2 || city.length < 2 || digits < 10 || digits > 13) return null;

  if (!Array.isArray(data.items) || data.items.length === 0 || data.items.length > 20) return null;

  const lines: OrderLine[] = [];
  for (const raw of data.items) {
    const item = (raw ?? {}) as Record<string, unknown>;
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
