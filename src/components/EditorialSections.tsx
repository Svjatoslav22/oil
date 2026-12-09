'use client';

import { useState } from 'react';
import { CATALOG_PRODUCTS, type CatalogProduct, type ProductVariant } from '@/data/catalog';

interface EditorialSectionsProps {
  onAddToCart: (product: CatalogProduct, variant: ProductVariant, quantity: number) => void;
  onOpenOrder: () => void;
}

const OIL_PILLARS = [
  {
    eyebrow: '01 · ЗОЛОТИЙ ТА ТЕМНИЙ ЛЬОН',
    title: 'Два сорти в ідеальному балансі',
    body: 'Золотий льон дарує ніжний вершково-горіховий післясмак, а темний — глибокий аромат і концентровану силу поліненасичених жирних кислот.',
  },
  {
    eyebrow: '02 · ГАРЯЧИЙ ВІДЖИМ ТА АРОМАТ',
    title: 'Насичений смак і глибокий аромат',
    body: 'Делікатне прогрівання насіння перед пресуванням розкриває теплий горіховий аромат, дарує олії насичений бурштиновий колір та природну чистоту без рафінації.',
  },
  {
    eyebrow: '03 · ВІДЖИМ ПІД ЗАМОВЛЕННЯ',
    title: 'На столі за 48 годин після пресу',
    body: 'Лляна олія не любить складських полиць. Ми тиснемо невеликі партії щодня і розливаємо у темне скло одразу після відстоювання.',
  },
];

const PRODUCTION_STEPS = [
  {
    step: 'КРОК I',
    title: 'Добірне фермерське насіння',
    detail:
      'Обираємо чисте українське насіння льону без домішок і хімічної обробки, перевіряємо вологість та олійність кожної партії.',
  },
  {
    step: 'КРОК II',
    title: 'Крафтовий гарячий віджим',
    detail:
      'Насіння рівномірно прогрівається перед пресуванням, що дозволяє розкрити насичений аромат, оксамитовий смак і отримати свіжу ароматну макуху.',
  },
  {
    step: 'КРОК III',
    title: 'Природне відстоювання',
    detail:
      'Жодної агресивної фільтрації — легкий осад на дні свідчить про натуральність і збереження фосфоліпідів.',
  },
  {
    step: 'КРОК IV',
    title: 'Темне скло та воскова пробка',
    detail:
      'Захищаємо олію від ультрафіолету й кисню, щоб ви відчули смак свіжого насіння у кожній ложці.',
  },
];

function ProductCard({
  product,
  onAddToCart,
}: {
  product: CatalogProduct;
  onAddToCart: (product: CatalogProduct, variant: ProductVariant, quantity: number) => void;
}) {
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0].id);
  const [qty, setQty] = useState(1);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  return (
    <article className="group flex flex-col justify-between rounded-[28px] border border-[#421e12]/12 bg-[#fbf3ec]/85 p-7 shadow-[0_12px_36px_rgba(66,30,18,0.06)] backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1">
      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className="text-[11px] tracking-[0.18em] uppercase text-[#c8653f]">
            {product.subtitle}
          </span>
          {product.badge && (
            <span className="rounded-full bg-[#4a2316] px-3 py-1 text-[10px] tracking-[0.14em] uppercase text-[#fff8f0]">
              {product.badge}
            </span>
          )}
        </div>

        <h3 className="text-3xl leading-tight text-[#421e12]">{product.name}</h3>
        <p className="mt-3 text-base leading-relaxed text-[#421e12]/80">{product.description}</p>

        {product.variants.length > 1 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {product.variants.map((variant) => {
              const active = variant.id === activeVariant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => setSelectedVariantId(variant.id)}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs tracking-[0.12em] uppercase transition-colors ${
                    active
                      ? 'border-[#4a2316] bg-[#4a2316] text-[#fff8f0]'
                      : 'border-[#421e12]/20 bg-transparent text-[#421e12] hover:border-[#421e12]/50'
                  }`}
                >
                  {variant.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-7 border-t border-[#421e12]/10 pt-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="block text-[11px] tracking-[0.16em] uppercase text-[#421e12]/55">
              ВАРТІСТЬ
            </span>
            <span className="text-2xl text-[#421e12]">{activeVariant.price * qty} ₴</span>
          </div>

          <div className="flex items-center rounded-full border border-[#421e12]/20 bg-[#f7efe6] px-2 py-1">
            <button
              type="button"
              aria-label="Зменшити кількість"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-base text-[#421e12] transition-colors hover:bg-[#421e12]/10"
            >
              −
            </button>
            <span className="min-w-7 text-center text-sm text-[#421e12]">{qty}</span>
            <button
              type="button"
              aria-label="Збільшити кількість"
              onClick={() => setQty((q) => Math.min(20, q + 1))}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-base text-[#421e12] transition-colors hover:bg-[#421e12]/10"
            >
              +
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAddToCart(product, activeVariant, qty)}
          className="mt-4 w-full cursor-pointer rounded-full bg-[#4a2316] px-6 py-3.5 text-xs tracking-[0.16em] uppercase text-[#fff8f0] shadow-[0_8px_22px_rgba(66,30,18,0.18)] transition-all hover:bg-[#2d130a]"
        >
          ДОДАТИ ДО ЗАМОВЛЕННЯ
        </button>
      </div>
    </article>
  );
}

export function EditorialSections({ onAddToCart, onOpenOrder }: EditorialSectionsProps) {
  return (
    <main className="relative z-20 border-t border-[#421e12]/10 bg-[linear-gradient(180deg,#f3d7c1_0%,#fbf3ec_14%,#fbf3ec_86%,#f3d7c1_100%)] text-[#421e12]">
      {/* #oils */}
      <section id="oils" className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <div className="max-w-3xl">
          <p className="text-xs tracking-[0.22em] uppercase text-[#c8653f]">
            ЖИВА КРАФТОВА ОЛІЯ
          </p>
          <h2 className="mt-3 text-4xl leading-[1.05] md:text-6xl">
            Смак стиглого льону, збережений без компромісів
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-[#421e12]/80">
            Ми створюємо Llineom Oil для тих, хто цінує чистий склад і справжню свіжість. Жодних
            консервантів, освітлення чи дезодорації — лише добірне зерно, тиск і час.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {OIL_PILLARS.map((item) => (
            <div
              key={item.eyebrow}
              className="rounded-[24px] border border-[#421e12]/10 bg-[#f7efe6]/75 p-7"
            >
              <span className="text-[11px] tracking-[0.18em] uppercase text-[#c8653f]">
                {item.eyebrow}
              </span>
              <h3 className="mt-3 text-2xl leading-snug">{item.title}</h3>
              <p className="mt-3 text-base leading-relaxed text-[#421e12]/78">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* #production */}
      <section
        id="production"
        className="border-y border-[#421e12]/10 bg-[#f7efe6]/65 py-24 md:py-32"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs tracking-[0.22em] uppercase text-[#c8653f]">ВИРОБНИЦТВО</p>
              <h2 className="mt-3 text-4xl leading-[1.05] md:text-6xl">
                Шлях від поля до темної пляшки
              </h2>
            </div>
            <p className="max-w-md text-base leading-relaxed text-[#421e12]/75">
              Невелика крафтова олійня з контролем температури на кожному етапі. Пресуємо в день
              підтвердження замовлення.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PRODUCTION_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-[22px] border border-[#421e12]/10 bg-[#fbf3ec] p-6"
              >
                <span className="text-[11px] tracking-[0.2em] uppercase text-[#c8653f]">
                  {item.step}
                </span>
                <h3 className="mt-3 text-2xl leading-snug">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[#421e12]/78">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* #catalog */}
      <section id="catalog" className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.22em] uppercase text-[#c8653f]">КАТАЛОГ</p>
            <h2 className="mt-3 text-4xl leading-[1.05] md:text-6xl">
              Свіжий віджим цієї партії
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenOrder}
            className="self-start cursor-pointer rounded-full border border-[#421e12]/25 px-6 py-3 text-xs tracking-[0.16em] uppercase text-[#421e12] transition-colors hover:bg-[#421e12] hover:text-[#fff8f0]"
          >
            ВІДКРИТИ КОШИК
          </button>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {CATALOG_PRODUCTS.map((product) => (
            <ProductCard key={product.id} product={product} onAddToCart={onAddToCart} />
          ))}
        </div>
      </section>

      {/* #contacts */}
      <footer
        id="contacts"
        className="border-t border-[#421e12]/12 bg-[#f0c9ae]/45 py-20 md:py-24"
      >
        <div className="mx-auto grid max-w-6xl gap-10 px-6 md:grid-cols-3">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#c8653f]">ДОСТАВКА</p>
            <h3 className="mt-3 text-3xl">Нова Пошта по Україні</h3>
            <p className="mt-3 text-base leading-relaxed text-[#421e12]/80">
              Відправляємо свіжовідтиснуту олію щодня з понеділка по суботу у термозахисному
              пакуванні. Безкоштовна доставка при замовленні від 1 500 ₴.
            </p>
          </div>

          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#c8653f]">ЗБЕРІГАННЯ</p>
            <h3 className="mt-3 text-3xl">Як зберегти свіжість</h3>
            <p className="mt-3 text-base leading-relaxed text-[#421e12]/80">
              Тримайте пляшку в темному прохолодному місці. Після відкриття зберігайте у
              холодильнику (+2 °C…+6 °C) та використайте протягом 3 місяців. Не нагрівайте.
            </p>
          </div>

          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#c8653f]">КОНТАКТИ</p>
            <h3 className="mt-3 text-3xl">Llineom Oil</h3>
            <ul className="mt-4 space-y-2.5 text-base text-[#421e12]/85">
              <li>
                <a href="tel:+380670000000" className="hover:underline">
                  +38 (067) 000-00-00
                </a>
              </li>
              <li>
                <a href="mailto:hello@llineom.oil" className="hover:underline">
                  hello@llineom.oil
                </a>
              </li>
              <li className="flex gap-4 pt-1 text-xs tracking-[0.14em] uppercase">
                <a
                  href="https://t.me"
                  target="_blank"
                  rel="noreferrer"
                  className="underline-offset-4 hover:underline"
                >
                  Telegram
                </a>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="underline-offset-4 hover:underline"
                >
                  Instagram
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-14 flex max-w-6xl flex-col items-start justify-between gap-4 border-t border-[#421e12]/10 px-6 pt-8 text-xs tracking-[0.14em] uppercase text-[#421e12]/60 sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} LLINEOM OIL · КРАФТОВА ЛЛЯНА ОЛІЯ</span>
          <span>ЗРОБЛЕНО В УКРАЇНІ</span>
        </div>
      </footer>
    </main>
  );
}
