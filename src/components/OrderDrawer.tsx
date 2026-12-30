'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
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
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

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
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedOrder, setSubmittedOrder] = useState<{
    orderNumber: string;
    total: number;
    customerName: string;
    city: string;
  } | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  const baseId = useId();
  const nameId = `${baseId}-name`;
  const phoneId = `${baseId}-phone`;
  const cityId = `${baseId}-city`;
  const commentId = `${baseId}-comment`;
  const nameErrorId = `${baseId}-name-error`;
  const phoneErrorId = `${baseId}-phone-error`;
  const cityErrorId = `${baseId}-city-error`;

  const handleResetAndClose = useCallback(() => {
    setSubmittedOrder(null);
    setErrors({});
    setSendError('');
    onCloseRef.current();
  }, []);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleResetAndClose();
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusable.length === 0) {
          e.preventDefault();
          panelRef.current.focus();
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || active === panelRef.current) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    };
  }, [open, handleResetAndClose]);

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (name.trim().length < 2) {
      nextErrors.name = 'Вкажіть ваше ім’я';
    }
    const cleanPhone = phone.trim();
    const digits = cleanPhone.replace(/\D/g, '');
    if (
      !/^[+\d\s\-()]{10,30}$/.test(cleanPhone) ||
      digits.length < 10 ||
      digits.length > 13
    ) {
      nextErrors.phone = 'Введіть коректний номер телефону (напр. +380 67 123 45 67)';
    }
    if (city.trim().length < 2) {
      nextErrors.city = 'Вкажіть місто доставки';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending || items.length === 0) return;
    if (!validate()) return;

    setSending(true);
    setSendError('');
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          city,
          comment,
          items: items.map(({ productId, variantId, quantity }) => ({
            productId,
            variantId,
            quantity,
          })),
        }),
      });
      if (!res.ok) {
        if (res.status === 429) {
          setSendError('Забагато замовлень за короткий час. Спробуйте ще раз через кілька хвилин.');
          return;
        }
        if (res.status === 400 || res.status === 413) {
          setSendError('Перевірте правильність заповнених полів і спробуйте ще раз.');
          return;
        }
        if (res.status === 502 || res.status === 503) {
          setSendError('Сервіс прийому замовлень тимчасово недоступний. Спробуйте пізніше або зателефонуйте нам.');
          return;
        }
        setSendError('Замовлення не надіслано. Спробуйте ще раз.');
        return;
      }
      const data: { orderNumber: string; total: number } = await res.json();
      setSubmittedOrder({
        orderNumber: data.orderNumber,
        total: data.total,
        customerName: name.trim(),
        city: city.trim(),
      });
      setComment('');
      onClearCart();
    } catch {
      // The cart and the typed fields stay, so the customer can simply retry.
      setSendError('Замовлення не надіслано. Перевірте інтернет і спробуйте ще раз.');
    } finally {
      setSending(false);
    }
  };

  if (!open) return null;

  const defaultProduct = CATALOG_PRODUCTS[0];

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex justify-end bg-[#230e07]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Оформлення замовлення"
      onClick={handleResetAndClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        data-lenis-prevent
        className="flex h-dvh w-full max-w-lg flex-col justify-between overflow-y-auto overscroll-contain border-l border-[#421e12]/35 bg-[#f8efe5] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-[#421e12] outline-none sm:p-8 sm:pb-[calc(2rem+env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative z-10">
          <div className="flex items-center justify-between border-b-[3px] border-double border-[#421e12]/35 pb-5">
            <div>
              <p className="text-sm tracking-[0.01em] text-[#8c520c]">
                Llineom Oil · формуляр
              </p>
              <h2 className="mt-1 text-3xl sm:text-4xl">Ваше замовлення</h2>
            </div>
            <button
              type="button"
              aria-label="Закрити"
              onClick={handleResetAndClose}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-[10px] border border-[#421e12]/55 text-2xl text-[#421e12] transition-colors hover:border-[#8c520c] hover:text-[#8c520c]"
            >
              ×
            </button>
          </div>

          {submittedOrder ? (
            <div className="apothecary-frame mt-8 p-6 text-center sm:p-8">
              <p className="text-sm tracking-[0.01em] text-[#8c520c]">
                ЗАМОВЛЕННЯ ПРИЙНЯТО · {submittedOrder.orderNumber}
              </p>
              <h3 className="mt-3 text-3xl">Дякуємо, {submittedOrder.customerName}!</h3>
              <p className="mt-3 text-lg leading-[1.6] text-[#5c3322]">
                Ми вже готуємо свіжий віджим на суму{' '}
                <strong className="text-[#8c520c]">{submittedOrder.total} ₴</strong>. Місто:{' '}
                {submittedOrder.city}. Ми зв’яжемося з вами для підтвердження.
              </p>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="mt-7 w-full cursor-pointer rounded-[10px] border border-[#421e12] bg-[#421e12] px-6 py-4 text-sm tracking-[0.01em] text-[#fff8f0] transition-colors hover:border-[#8c520c] hover:bg-[#2b1209]"
              >
                Повернутися на сайт
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="apothecary-frame mt-10 p-6 text-center sm:p-8">
              <p className="text-2xl">Кошик поки порожній</p>
              <p className="mt-2 text-base text-[#5c3322]">
                Оберіть позиції в каталозі або додайте наш бестселер:
              </p>
              <button
                type="button"
                onClick={onQuickAddDefault}
                className="mt-5 cursor-pointer rounded-[10px] border border-[#421e12] bg-[#421e12] px-6 py-4 text-sm tracking-[0.01em] text-[#fff8f0] transition-colors hover:border-[#8c520c] hover:bg-[#2b1209]"
              >
                + {defaultProduct.name} ({defaultProduct.variants[0].label}) ·{' '}
                {defaultProduct.variants[0].price} ₴
              </button>
            </div>
          ) : (
            <>
              <ul className="mt-6 divide-y divide-[#421e12]/20">
                {items.map((item) => (
                  <li
                    key={`${item.productId}-${item.variantId}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-4"
                  >
                    <div>
                      <p className="text-xl leading-snug text-[#421e12]">{item.name}</p>
                      <p className="text-sm tracking-[0.01em] text-[#5c3322] tabular-nums">
                        {item.variantLabel} · {item.price} ₴
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center rounded-[10px] border border-[#421e12]/55 bg-[#f3e5d5]">
                        <button
                          type="button"
                          aria-label="Зменшити"
                          onClick={() => onUpdateQty(item.productId, item.variantId, -1)}
                          className="flex h-10 w-10 cursor-pointer items-center justify-center text-base text-[#421e12] hover:bg-[#421e12]/10"
                        >
                          −
                        </button>
                        <span className="min-w-7 border-x border-[#421e12]/20 px-2 text-center text-sm text-[#421e12] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Збільшити"
                          onClick={() => onUpdateQty(item.productId, item.variantId, 1)}
                          className="flex h-10 w-10 cursor-pointer items-center justify-center text-base text-[#421e12] hover:bg-[#421e12]/10"
                        >
                          +
                        </button>
                      </div>

                      <span className="min-w-16 text-right text-lg text-[#8c520c] tabular-nums">
                        {item.price * item.quantity} ₴
                      </span>

                      <button
                        type="button"
                        aria-label="Видалити"
                        onClick={() => onRemoveItem(item.productId, item.variantId)}
                        className="flex h-10 w-10 cursor-pointer items-center justify-center text-sm text-[#5c3322] transition-colors hover:text-[#421e12]"
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-baseline justify-between border-t-[3px] border-double border-[#421e12]/35 pt-4">
                <span className="text-sm tracking-[0.01em] text-[#5c3322]">
                  Разом до сплати
                </span>
                <span className="text-3xl text-[#8c520c] tabular-nums">{total} ₴</span>
              </div>

              <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
                <div>
                  <label htmlFor={nameId} className="mb-2 block text-sm tracking-[0.01em] text-[#5c3322]">
                    Ім’я та прізвище *
                  </label>
                  <input
                    id={nameId}
                    type="text"
                    autoComplete="name"
                    value={name}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? nameErrorId : undefined}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    placeholder="Ваше ім’я та прізвище"
                    className="w-full rounded-[10px] border border-[#421e12]/55 bg-[#fff8f0] px-4 py-3 text-lg text-[#421e12] outline-none transition-colors focus:border-[#8c520c]"
                  />
                  {errors.name && (
                    <p id={nameErrorId} role="alert" className="mt-1 text-sm text-[#9e2a12]">
                      Помилка: {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor={phoneId} className="mb-2 block text-sm tracking-[0.01em] text-[#5c3322]">
                    Телефон *
                  </label>
                  <input
                    id={phoneId}
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    value={phone}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? phoneErrorId : undefined}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    placeholder="+380 67 123 45 67"
                    className="w-full rounded-[10px] border border-[#421e12]/55 bg-[#fff8f0] px-4 py-3 text-lg text-[#421e12] outline-none transition-colors focus:border-[#8c520c]"
                  />
                  {errors.phone && (
                    <p id={phoneErrorId} role="alert" className="mt-1 text-sm text-[#9e2a12]">
                      Помилка: {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor={cityId} className="mb-2 block text-sm tracking-[0.01em] text-[#5c3322]">
                    Місто *
                  </label>
                  <input
                    id={cityId}
                    type="text"
                    autoComplete="address-level2"
                    value={city}
                    aria-invalid={Boolean(errors.city)}
                    aria-describedby={errors.city ? cityErrorId : undefined}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (errors.city) setErrors((prev) => ({ ...prev, city: undefined }));
                    }}
                    placeholder="Ваше місто або населений пункт"
                    className="w-full rounded-[10px] border border-[#421e12]/55 bg-[#fff8f0] px-4 py-3 text-lg text-[#421e12] outline-none transition-colors focus:border-[#8c520c]"
                  />
                  {errors.city && (
                    <p id={cityErrorId} role="alert" className="mt-1 text-sm text-[#9e2a12]">
                      Помилка: {errors.city}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor={commentId} className="mb-2 block text-sm tracking-[0.01em] text-[#5c3322]">
                    Коментар до замовлення
                  </label>
                  <textarea
                    id={commentId}
                    rows={2}
                    maxLength={500}
                    autoComplete="off"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Побажання щодо відправки чи дзвінка"
                    className="w-full resize-none rounded-[10px] border border-[#421e12]/55 bg-[#fff8f0] px-4 py-3 text-lg text-[#421e12] outline-none transition-colors focus:border-[#8c520c]"
                  />
                </div>

                {sendError && (
                  <p role="alert" className="text-base text-[#9e2a12]">
                    {sendError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="mt-2 w-full cursor-pointer disabled:cursor-wait disabled:opacity-60 rounded-[10px] border border-[#421e12] bg-[#421e12] px-6 py-4 text-sm tracking-[0.01em] text-[#fff8f0] transition-colors hover:border-[#8c520c] hover:bg-[#2b1209] hover:text-[#f5cf8b]"
                >
                  {sending ? 'Надсилаємо…' : `Підтвердити замовлення · ${total} ₴`}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
