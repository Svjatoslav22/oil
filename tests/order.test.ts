import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CATALOG_PRODUCTS } from '@/data/catalog';
import { formatOrderMessage, parseOrder } from '@/lib/order';

describe('parseOrder', () => {
  it('recalculates prices from catalog and ignores client-supplied prices', () => {
    const oil = CATALOG_PRODUCTS.find((p) => p.id === 'flax-oil');
    const cake = CATALOG_PRODUCTS.find((p) => p.id === 'flax-cake');
    assert.ok(oil && cake);

    const oil500 = oil.variants.find((v) => v.id === '500ml');
    const cakeVar = cake.variants.find((v) => v.id === '7-10kg');
    assert.ok(oil500 && cakeVar);

    const order = parseOrder({
      name: '  Іван Тимців  ',
      phone: '+38 (098) 673-25-62',
      city: '  Львів  ',
      comment: '  Відділення №5  ',
      items: [
        { productId: 'flax-oil', variantId: '500ml', quantity: 2, price: 1 },
        { productId: 'flax-cake', variantId: '7-10kg', quantity: 1, price: 0 },
      ],
    });

    assert.ok(order);
    assert.equal(order.name, 'Іван Тимців');
    assert.equal(order.city, 'Львів');
    assert.equal(order.comment, 'Відділення №5');
    assert.equal(order.lines.length, 2);
    assert.equal(order.lines[0]?.productId, 'flax-oil');
    assert.equal(order.lines[0]?.variantId, '500ml');
    assert.equal(order.lines[0]?.price, oil500.price);
    assert.equal(order.lines[1]?.productId, 'flax-cake');
    assert.equal(order.lines[1]?.variantId, '7-10kg');
    assert.equal(order.lines[1]?.price, cakeVar.price);
    assert.equal(order.total, oil500.price * 2 + cakeVar.price);
  });

  it('rejects invalid payloads, phones, quantities, and unknown products', () => {
    assert.equal(parseOrder(null), null);
    assert.equal(parseOrder('invalid'), null);

    // Short name
    assert.equal(
      parseOrder({
        name: 'А',
        phone: '+380986732562',
        city: 'Київ',
        items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 1 }],
      }),
      null,
    );

    // Too few phone digits
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '12345',
        city: 'Київ',
        items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 1 }],
      }),
      null,
    );

    // Empty items
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '+380986732562',
        city: 'Київ',
        items: [],
      }),
      null,
    );

    // Non-integer or out-of-range quantity
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '+380986732562',
        city: 'Київ',
        items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 1.5 }],
      }),
      null,
    );
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '+380986732562',
        city: 'Київ',
        items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 101 }],
      }),
      null,
    );

    // Unknown product or variant
    assert.equal(
      parseOrder({
        name: 'Олена',
        phone: '+380986732562',
        city: 'Київ',
        items: [{ productId: 'unknown', variantId: '250ml', quantity: 1 }],
      }),
      null,
    );
  });
});

describe('formatOrderMessage', () => {
  it('formats plain-text order message with status line', () => {
    const order = parseOrder({
      name: 'Марія',
      phone: '+380986732562',
      city: 'Самбір',
      comment: '',
      items: [{ productId: 'flax-oil', variantId: '250ml', quantity: 2 }],
    });
    assert.ok(order);

    const msg = formatOrderMessage(order, 'LL-ABC123');
    assert.match(msg, /^Нове замовлення LL-ABC123/);
    assert.match(msg, /Лляна олія, 250 мл × 2 = 300 ₴/);
    assert.match(msg, /Разом: 300 ₴/);
    assert.doesNotMatch(msg, /Коментар:/);
    assert.match(msg, /Статус: Очікує підтвердження$/);
  });
});
