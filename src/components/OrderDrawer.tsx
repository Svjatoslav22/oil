'use client';

import { useEffect, useState } from 'react';
import { CATALOG_PRODUCTS, type CartItem } from '@/data/catalog';

interface OrderDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onQuickAddDefault: () => void;
  onClearCart: () => void;
}

interface FormErrors {
  name?: string;
  phone?: string;
  city?: string;
  branch?: string;
}

export function OrderDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onQuickAddDefault,
  onClearCart,
}: OrderDrawerProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [branch, setBranch] = useState('');
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedOrder, setSubmittedOrder] = useState<{
    orderNumber: string;
    total: number;
    customerName: string;
    city: string;
    branch: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (name.trim().length < 2) {
      nextErrors.name = 'Вкажіть ваше ім’я';
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 13) {
      nextErrors.phone = 'Введіть коректний номер телефону (напр. +380 67 123 45 67)';
    }
    if (city.trim().length < 2) {
      nextErrors.city = 'Вкажіть місто доставки';
    }
    if (branch.trim().length < 1) {
      nextErrors.branch = 'Вкажіть відділення або поштомат Нової Пошти';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!validate()) return;

    const orderNumber = `LL-${Math.floor(1000 + Math.random() * 9000)}`;
    setSubmittedOrder({
      orderNumber,
      total,
      customerName: name.trim(),
      city: city.trim(),
      branch: branch.trim(),
    });
    onClearCart();
  };

  const handleResetAndClose = () => {
    setSubmittedOrder(null);
    setErrors({});
    onClose();
  };

  if (!open) return null;

  const defaultProduct = CATALOG_PRODUCTS[0];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#2d130a]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Оформлення замовлення"
      onClick={handleResetAndClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col justify-between overflow-y-auto bg-[#fbf3ec] p-6 text-[#421e12] shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="flex items-center justify-between border-b border-[#421e12]/12 pb-5">
            <div>
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#c8653f]">
                LLINEOM OIL
              </p>
              <h2 className="mt-1 text-3xl">Ваше замовлення</h2>
            </div>
            <button
              type="button"
              aria-label="Закрити"
              onClick={handleResetAndClose}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#421e12]/15 text-xl text-[#421e12] transition-colors hover:bg-[#421e12]/8"
            >
              ×
            </button>
          </div>

          {submittedOrder ? (
            <div className="mt-8 rounded-[24px] border border-[#421e12]/12 bg-[#f7efe6] p-7 text-center">
              <p className="text-xs tracking-[0.2em] uppercase text-[#c8653f]">
                ЗАМОВЛЕННЯ ПРИЙНЯТО · {submittedOrder.orderNumber}
              </p>
              <h3 className="mt-3 text-3xl">Дякуємо, {submittedOrder.customerName}!</h3>
              <p className="mt-3 text-base leading-relaxed text-[#421e12]/80">
                Ми вже готуємо свіжий віджим на суму <strong>{submittedOrder.total} ₴</strong>.
                Доставка Новою Поштою: {submittedOrder.city}, {submittedOrder.branch}.
              </p>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="mt-7 w-full cursor-pointer rounded-full bg-[#4a2316] px-6 py-3.5 text-xs tracking-[0.16em] uppercase text-[#fff8f0] transition-colors hover:bg-[#2d130a]"
              >
                ПОВЕРНУТИСЯ НА САЙТ
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="mt-10 rounded-[24px] border border-[#421e12]/12 bg-[#f7efe6]/80 p-7 text-center">
              <p className="text-xl">Кошик поки порожній</p>
              <p className="mt-2 text-sm text-[#421e12]/70">
                Оберіть позиції в каталозі або додайте наш бестселер:
              </p>
              <button
                type="button"
                onClick={onQuickAddDefault}
                className="mt-5 cursor-pointer rounded-full bg-[#4a2316] px-6 py-3 text-xs tracking-[0.14em] uppercase text-[#fff8f0] transition-colors hover:bg-[#2d130a]"
              >
                + {defaultProduct.name} ({defaultProduct.variants[0].label}) ·{' '}
                {defaultProduct.variants[0].price} ₴
              </button>
            </div>
          ) : (
            <>
              <ul className="mt-6 divide-y divide-[#421e12]/10">
                {items.map((item) => (
                  <li
                    key={`${item.productId}-${item.variantId}`}
                    className="flex items-center justify-between gap-4 py-4"
                  >
                    <div>
                      <p className="text-lg leading-snug">{item.name}</p>
                      <p className="text-xs tracking-[0.12em] uppercase text-[#421e12]/60">
                        {item.variantLabel} · {item.price} ₴
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center rounded-full border border-[#421e12]/20 bg-[#f7efe6] px-1.5 py-0.5">
                        <button
                          type="button"
                          aria-label="Зменшити"
                          onClick={() => onUpdateQty(item.productId, item.variantId, -1)}
                          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sm hover:bg-[#421e12]/10"
                        >
                          −
                        </button>
                        <span className="min-w-6 text-center text-sm">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Збільшити"
                          onClick={() => onUpdateQty(item.productId, item.variantId, 1)}
                          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sm hover:bg-[#421e12]/10"
                        >
                          +
                        </button>
                      </div>

                      <span className="min-w-16 text-right text-base">
                        {item.price * item.quantity} ₴
                      </span>

                      <button
                        type="button"
                        aria-label="Видалити"
                        onClick={() => onRemoveItem(item.productId, item.variantId)}
                        className="cursor-pointer text-sm text-[#421e12]/45 hover:text-[#421e12]"
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-center justify-between border-t border-[#421e12]/15 pt-4">
                <span className="text-xs tracking-[0.16em] uppercase text-[#421e12]/70">
                  РАЗОМ ДО СПЛАТИ
                </span>
                <span className="text-2xl">{total} ₴</span>
              </div>

              <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs tracking-[0.14em] uppercase text-[#421e12]/75">
                    ІМ’Я ТА ПРІЗВИЩЕ *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Олена Коваленко"
                    className="w-full rounded-2xl border border-[#421e12]/20 bg-[#fff8f0] px-4 py-3 text-base text-[#421e12] outline-none focus:border-[#421e12]"
                  />
                  {errors.name && <p className="mt-1 text-xs text-[#b5371c]">{errors.name}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs tracking-[0.14em] uppercase text-[#421e12]/75">
                    ТЕЛЕФОН *
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+380 67 123 45 67"
                    className="w-full rounded-2xl border border-[#421e12]/20 bg-[#fff8f0] px-4 py-3 text-base text-[#421e12] outline-none focus:border-[#421e12]"
                  />
                  {errors.phone && <p className="mt-1 text-xs text-[#b5371c]">{errors.phone}</p>}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs tracking-[0.14em] uppercase text-[#421e12]/75">
                      МІСТО *
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Київ"
                      className="w-full rounded-2xl border border-[#421e12]/20 bg-[#fff8f0] px-4 py-3 text-base text-[#421e12] outline-none focus:border-[#421e12]"
                    />
                    {errors.city && <p className="mt-1 text-xs text-[#b5371c]">{errors.city}</p>}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs tracking-[0.14em] uppercase text-[#421e12]/75">
                      НОВА ПОШТА *
                    </label>
                    <input
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      placeholder="Відділення №12"
                      className="w-full rounded-2xl border border-[#421e12]/20 bg-[#fff8f0] px-4 py-3 text-base text-[#421e12] outline-none focus:border-[#421e12]"
                    />
                    {errors.branch && (
                      <p className="mt-1 text-xs text-[#b5371c]">{errors.branch}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs tracking-[0.14em] uppercase text-[#421e12]/75">
                    КОМЕНТАР ДО ЗАМОВЛЕННЯ
                  </label>
                  <textarea
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Побажання щодо відправки чи дзвінка"
                    className="w-full resize-none rounded-2xl border border-[#421e12]/20 bg-[#fff8f0] px-4 py-2.5 text-base text-[#421e12] outline-none focus:border-[#421e12]"
                  />
                </div>

                <button
                  type="submit"
                  className="mt-2 w-full cursor-pointer rounded-full bg-[#4a2316] px-6 py-4 text-xs tracking-[0.16em] uppercase text-[#fff8f0] shadow-[0_8px_24px_rgba(66,30,18,0.22)] transition-colors hover:bg-[#2d130a]"
                >
                  ПІДТВЕРДИТИ ЗАМОВЛЕННЯ · {total} ₴
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
