'use client';

import { useEffect, useRef, useState } from 'react';
import { CATALOG_PRODUCTS, type CatalogProduct, type ProductVariant } from '@/data/catalog';

interface EditorialSectionsProps {
  onAddToCart: (product: CatalogProduct, variant: ProductVariant, quantity: number) => void;
  onOpenOrder: () => void;
  onNavigateSection: (sectionId: string) => void;
}

const OIL_PILLARS = [
  {
    num: '01',
    eyebrow: 'ЗОЛОТИЙ ТА ТЕМНИЙ ЛЬОН',
    title: 'Два сорти в ідеальному балансі',
    body: 'Золотий льон дарує ніжний вершково-горіховий післясмак, а темний — глибокий аромат і концентровану силу поліненасичених жирних кислот.',
  },
  {
    num: '02',
    eyebrow: 'ГАРЯЧИЙ ВІДЖИМ ТА АРОМАТ',
    title: 'Насичений смак і глибокий аромат',
    body: 'Делікатне прогрівання насіння перед пресуванням розкриває теплий горіховий аромат, дарує олії насичений бурштиновий колір та природну чистоту без рафінації.',
  },
  {
    num: '03',
    eyebrow: 'ВІДЖИМ ПІД ЗАМОВЛЕННЯ',
    title: 'На столі за 48 годин після пресу',
    body: 'Лляна олія не любить складських полиць. Ми тиснемо невеликі партії щодня і розливаємо у темне скло одразу після відстоювання.',
  },
];

type Clip = { src: string; poster: string };

const PRODUCTION_STEPS: {
  num: string;
  label: string;
  title: string;
  detail: string;
  clips: Clip[];
}[] = [
  {
    num: '01',
    label: 'НАСІННЯ',
    title: 'Насіння льону',
    detail: 'Усе починається з насіння золотого й темного льону, яке ми перебираємо в долонях.',
    clips: [{ src: '/media/clips/seeds.mp4', poster: '/media/clips/seeds.webp' }],
  },
  {
    num: '02',
    label: 'ПОДРІБНЕННЯ',
    title: 'Помел',
    detail: 'Насіння проходить через млин і перетворюється на дрібний помел.',
    clips: [{ src: '/media/clips/mill.mp4', poster: '/media/clips/mill.webp' }],
  },
  {
    num: '03',
    label: 'ПРОГРІВАННЯ',
    title: 'Піч і тепло',
    detail: 'Розпалюємо піч дровами й прогріваємо помел перед пресуванням.',
    clips: [{ src: '/media/clips/heat.mp4', poster: '/media/clips/heat.webp' }],
  },
  {
    num: '04',
    label: 'ВІДЖИМ І РОЗЛИВ',
    title: 'Прес і пляшка',
    detail: 'Під пресом олія стікає тонким струменем, а потім ми розливаємо її у пляшки.',
    clips: [
      { src: '/media/clips/press.mp4', poster: '/media/clips/press.webp' },
      { src: '/media/clips/bottle.mp4', poster: '/media/clips/bottle.webp' },
    ],
  },
];

/**
 * Vertical clip(s) that play only while on screen. A single clip loops;
 * several clips play in turn with a crossfade. Paused for reduced motion.
 */
function StepClip({ clips }: { clips: Clip[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const multi = clips.length > 1;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.25,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    videoRefs.current.forEach((v, i) => {
      if (!v) return;
      if (i === active && visible && !reduced) v.play().catch(() => {});
      else v.pause();
    });
  }, [active, visible, reduced]);

  const handleEnded = (i: number) => {
    if (!multi) return;
    const next = (i + 1) % clips.length;
    const v = videoRefs.current[next];
    if (v) v.currentTime = 0;
    setActive(next);
  };

  return (
    <div
      ref={wrapRef}
      className="relative aspect-[9/16] w-full overflow-hidden rounded-[22px] bg-[#421e12]"
    >
      {clips.map((clip, i) => (
        <video
          key={clip.src}
          ref={(el) => {
            videoRefs.current[i] = el;
          }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            i === active ? 'opacity-100' : 'opacity-0'
          }`}
          src={clip.src}
          poster={clip.poster}
          width={720}
          height={1280}
          muted
          loop={!multi}
          playsInline
          preload="metadata"
          onEnded={() => handleEnded(i)}
          aria-hidden="true"
          tabIndex={-1}
          disablePictureInPicture
        />
      ))}
    </div>
  );
}

/** Decorative looping clip; paused for users who prefer reduced motion. */
function PressVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      if (mq.matches) video.pause();
      else video.play().catch(() => {});
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return (
    <video
      ref={ref}
      className="block aspect-[9/16] w-full rounded-[28px] bg-[#e4b18c] object-cover shadow-[0_24px_60px_rgba(66,30,18,0.18)]"
      src="/media/clips/press.mp4"
      poster="/media/clips/press.webp"
      width={720}
      height={1280}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
    />
  );
}

function CatalogProductCard({
  product,
  featured = false,
  variantHeading,
  onAddToCart,
}: {
  product: CatalogProduct;
  featured?: boolean;
  variantHeading: string;
  onAddToCart: (product: CatalogProduct, variant: ProductVariant, quantity: number) => void;
}) {
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0].id);
  const [qty, setQty] = useState(1);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const activeBadge = activeVariant.badge ?? (featured ? undefined : product.badge);
  const subtitleText = activeVariant.note
    ? `${activeVariant.label} · ${activeVariant.note}`
    : `${activeVariant.label} · ${product.subtitle}`;

  return (
    <article
      className={`reveal-block group grid grid-cols-1 gap-6 rounded-[32px] border border-[#421e12]/12 bg-[#fbf3ec]/90 p-5 shadow-[0_14px_40px_rgba(66,30,18,0.07)] backdrop-blur-sm sm:p-7 md:gap-8 lg:gap-10 ${
        featured
          ? 'md:grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)]'
          : 'md:grid-cols-[minmax(0,0.92fr)_minmax(0,1fr)]'
      }`}
    >
      <div
        className={`relative overflow-hidden rounded-[22px] bg-[#e4b18c]/30 ${
          featured ? 'aspect-[4/5] max-h-[540px] w-full md:h-full md:max-h-none' : 'aspect-[4/3] w-full md:h-full'
        }`}
      >
        <img
          src={product.image}
          alt={product.imageAlt}
          width={product.imageWidth}
          height={product.imageHeight}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-center transition-transform duration-500 motion-reduce:transition-none group-hover:scale-[1.02]"
        />
        {activeBadge && (
          <span className="absolute top-4 left-4 rounded-full bg-[#4a2316]/92 px-3.5 py-1.5 text-[10px] tracking-[0.14em] uppercase text-[#fff8f0] backdrop-blur-xs">
            {activeBadge}
          </span>
        )}
      </div>

      <div className="flex flex-col justify-between py-1">
        <div>
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#c8653f]">{subtitleText}</p>

          <h3
            className={`mt-2.5 leading-[1.05] text-[#421e12] ${
              featured ? 'text-4xl md:text-5xl' : 'text-3xl md:text-4xl'
            }`}
          >
            {product.name}
          </h3>

          <p className="mt-3.5 text-base leading-relaxed text-[#421e12]/80 md:text-lg">
            {product.description}
          </p>

          {product.variants.length > 1 && (
            <div className="mt-6">
              <p className="mb-2.5 text-[11px] tracking-[0.16em] uppercase text-[#421e12]/55">
                {variantHeading}
              </p>
              <div
                role="radiogroup"
                aria-label={variantHeading}
                className={`grid gap-2.5 ${
                  product.variants.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:max-w-sm'
                }`}
              >
                {product.variants.map((variant) => {
                  const active = variant.id === activeVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border px-3 py-3 text-center transition-colors ${
                        active
                          ? 'border-[#4a2316] bg-[#4a2316] text-[#fff8f0] shadow-[0_6px_18px_rgba(66,30,18,0.16)]'
                          : 'border-[#421e12]/18 bg-[#f7efe6]/70 text-[#421e12] hover:border-[#421e12]/45'
                      }`}
                    >
                      <span className="text-sm tracking-[0.06em] uppercase sm:text-base">
                        {variant.label}
                      </span>
                      <span
                        className={`mt-0.5 text-xs tabular-nums ${
                          active ? 'text-[#fff8f0]/80' : 'text-[#421e12]/60'
                        }`}
                      >
                        {variant.price} ₴
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="mt-7 border-t border-[#421e12]/12 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="block text-[11px] tracking-[0.16em] uppercase text-[#421e12]/55">
                ВАРТІСТЬ
              </span>
              <span className="text-3xl tabular-nums text-[#421e12]">
                {activeVariant.price * qty} ₴
              </span>
            </div>

            <div className="flex items-center rounded-full border border-[#421e12]/20 bg-[#f7efe6] px-2 py-1">
              <button
                type="button"
                aria-label="Зменшити кількість"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-base text-[#421e12] transition-colors hover:bg-[#421e12]/10"
              >
                −
              </button>
              <span className="min-w-8 text-center text-sm tabular-nums text-[#421e12]">{qty}</span>
              <button
                type="button"
                aria-label="Збільшити кількість"
                onClick={() => setQty((q) => Math.min(20, q + 1))}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-base text-[#421e12] transition-colors hover:bg-[#421e12]/10"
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
      </div>
    </article>
  );
}

export function EditorialSections({
  onAddToCart,
  onOpenOrder,
  onNavigateSection,
}: EditorialSectionsProps) {
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    if (
      typeof CSS !== 'undefined' &&
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)')
    ) {
      return;
    }
    if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      return;
    }

    const nodes = Array.from(root.querySelectorAll<HTMLElement>('.reveal-block'));
    if (nodes.length === 0) return;

    nodes.forEach((node) => node.classList.add('reveal-fallback'));

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );

    nodes.forEach((node) => io.observe(node));
    return () => {
      io.disconnect();
      nodes.forEach((node) => node.classList.remove('reveal-fallback', 'is-visible'));
    };
  }, []);

  return (
    <main
      ref={mainRef}
      className="relative z-20 border-t border-[#421e12]/10 bg-[linear-gradient(180deg,#f3d7c1_0%,#fbf3ec_14%,#fbf3ec_86%,#f3d7c1_100%)] text-[#421e12]"
    >
      {/* #oils */}
      <section
        id="oils"
        className="mx-auto grid max-w-6xl grid-cols-1 gap-x-16 gap-y-10 px-6 py-24 md:grid-cols-[minmax(0,1fr)_minmax(0,0.62fr)] md:py-32 lg:gap-x-24"
      >
        {/* Heading — first on every breakpoint */}
        <div className="reveal-block md:col-start-1 md:row-start-1">
          <p className="text-xs tracking-[0.22em] uppercase text-[#c8653f]">
            ЖИВА КРАФТОВА ОЛІЯ
          </p>
          <h2 className="mt-4 text-[clamp(2.75rem,8.5vw,6rem)] leading-[0.98] tracking-[-0.01em] text-balance">
            Смак стиглого льону, збережений{' '}
            <em className="italic text-[#b5731c]">без компромісів</em>
          </h2>
        </div>

        {/* Video — under the heading on mobile, right column on desktop */}
        <div className="reveal-block mx-auto w-full max-w-[320px] md:col-start-2 md:row-span-2 md:row-start-1 md:mx-0 md:max-w-none md:self-center">
          <PressVideo />
        </div>

        {/* Description + advantages */}
        <div className="md:col-start-1 md:row-start-2">
          <div className="reveal-block">
            <p className="max-w-xl text-lg leading-relaxed text-[#421e12]/80">
              Ми створюємо Llineom Oil для тих, хто цінує чистий склад і справжню свіжість. Жодних
              консервантів, освітлення чи дезодорації — лише добірне зерно, тиск і час.
            </p>
            <p className="mt-4 max-w-xl text-base italic text-[#421e12]/65">
              Виготовлено родиною Тимців у селі Воля-Баранецька
            </p>
          </div>

          <ol className="mt-12 border-t border-[#421e12]/15">
            {OIL_PILLARS.map((item) => (
              <li
                key={item.num}
                className="reveal-block grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 border-b border-[#421e12]/15 py-7 md:grid-cols-[4rem_minmax(0,1fr)]"
              >
                <span
                  aria-hidden="true"
                  className="text-2xl leading-none text-[#b5731c] tabular-nums md:text-3xl"
                >
                  {item.num}
                </span>
                <div>
                  <span className="text-[11px] tracking-[0.18em] uppercase text-[#c8653f]">
                    {item.eyebrow}
                  </span>
                  <h3 className="mt-2 text-2xl leading-snug">{item.title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-[#421e12]/78">{item.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* #production */}
      <section id="production" className="bg-[#2d130a] py-24 text-[#f7efe6] md:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <div className="reveal-block flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs tracking-[0.22em] uppercase text-[#e0a458]">ВИРОБНИЦТВО</p>
              <h2 className="mt-3 text-4xl leading-[1.05] md:text-6xl">
                Шлях від насіння до пляшки
              </h2>
            </div>
            <p className="max-w-md text-base leading-relaxed text-[#f7efe6]/70">
              Невелика крафтова олійня з контролем температури на кожному етапі. Пресуємо в день
              підтвердження замовлення.
            </p>
          </div>

          <ol className="mt-14 grid grid-cols-1 gap-x-6 gap-y-14 md:grid-cols-2 lg:grid-cols-4">
            {PRODUCTION_STEPS.map((item) => (
              <li key={item.num} className="reveal-block mx-auto w-full max-w-[360px] md:max-w-none">
                <StepClip clips={item.clips} />
                <div className="mt-6 flex items-baseline gap-3 border-t border-[#f7efe6]/15 pt-5">
                  <span aria-hidden="true" className="text-2xl leading-none text-[#e0a458] tabular-nums">
                    {item.num}
                  </span>
                  <span className="text-[11px] tracking-[0.2em] uppercase text-[#f7efe6]/55">
                    {item.label}
                  </span>
                </div>
                <h3 className="mt-3 text-2xl leading-snug">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#f7efe6]/72">{item.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* #catalog */}
      <section id="catalog" className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <div className="reveal-block flex flex-col justify-between gap-6 md:flex-row md:items-end">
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

        <div className="mt-14 space-y-8">
          {CATALOG_PRODUCTS.map((product) => {
            const isOil = product.id === 'flax-oil';
            return (
              <CatalogProductCard
                key={product.id}
                product={product}
                featured={isOil}
                variantHeading={isOil ? 'Оберіть об’єм' : 'Оберіть вагу'}
                onAddToCart={onAddToCart}
              />
            );
          })}
        </div>
      </section>

      {/* Pre-footer CTA */}
      <section aria-labelledby="order-fresh-heading" className="mx-auto max-w-6xl px-6 pb-24 md:pb-28">
        <div className="reveal-block rounded-[32px] border border-[#421e12]/14 bg-[linear-gradient(135deg,#f6e2d0_0%,#fbf3ec_55%,#f2d4bc_100%)] px-6 py-12 text-center shadow-[0_18px_48px_rgba(66,30,18,0.08)] sm:px-12 sm:py-16 md:py-20">
          <p className="text-xs tracking-[0.22em] uppercase text-[#c8653f]">
            СВІЖИЙ ВІДЖИМ ПІД ЗАМОВЛЕННЯ
          </p>
          <h2
            id="order-fresh-heading"
            className="mx-auto mt-3 max-w-2xl text-4xl leading-[1.05] text-balance text-[#421e12] md:text-6xl"
          >
            Замовити свіжу олію
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#421e12]/78 md:text-lg">
            Тиснемо невеликі партії щодня у Волі-Баранецькій та відправляємо Новою Поштою по всій
            Україні. Оберіть потрібний об’єм у каталозі — і ми підготуємо ваш віджим.
          </p>
          <div className="mt-8 flex justify-center">
            <a
              href="#catalog"
              onClick={(e) => {
                e.preventDefault();
                onNavigateSection('catalog');
              }}
              className="inline-flex cursor-pointer items-center justify-center rounded-full bg-[#4a2316] px-8 py-4 text-xs tracking-[0.16em] uppercase text-[#fff8f0] shadow-[0_10px_28px_rgba(66,30,18,0.2)] transition-all hover:-translate-y-0.5 hover:bg-[#2d130a]"
            >
              ПЕРЕЙТИ ДО КАТАЛОГУ
            </a>
          </div>
        </div>
      </section>

      {/* #contacts */}
      <footer
        id="contacts"
        className="border-t border-[#f7efe6]/12 bg-[#230e07] py-20 text-[#f7efe6] md:py-24"
      >
        <div className="mx-auto grid max-w-6xl gap-10 px-6 md:grid-cols-3">
          <div className="reveal-block reveal-block--footer">
            <p className="text-xs tracking-[0.2em] uppercase text-[#e0a458]">ДОСТАВКА</p>
            <h3 className="mt-3 text-3xl text-[#fff8f0]">Нова Пошта по Україні</h3>
            <p className="mt-3 text-base leading-relaxed text-[#f7efe6]/75">
              Відправляємо свіжовідтиснуту олію щодня з понеділка по суботу у термозахисному
              пакуванні. Безкоштовна доставка при замовленні від 1 500 ₴.
            </p>
          </div>

          <div className="reveal-block reveal-block--footer">
            <p className="text-xs tracking-[0.2em] uppercase text-[#e0a458]">ЗБЕРІГАННЯ</p>
            <h3 className="mt-3 text-3xl text-[#fff8f0]">Як зберегти свіжість</h3>
            <p className="mt-3 text-base leading-relaxed text-[#f7efe6]/75">
              Тримайте пляшку в темному прохолодному місці. Після відкриття зберігайте у
              холодильнику (+2 °C…+6 °C) та використайте протягом 3 місяців. Не нагрівайте.
            </p>
          </div>

          <div className="reveal-block reveal-block--footer">
            <p className="text-xs tracking-[0.2em] uppercase text-[#e0a458]">КОНТАКТИ</p>
            <h3 className="mt-3 text-3xl text-[#fff8f0]">Llineom Oil</h3>
            <ul className="mt-4 space-y-2.5 text-base text-[#f7efe6]/85">
              <li>
                <a href="tel:+380670000000" className="transition-colors hover:text-[#fff8f0] hover:underline">
                  +38 (067) 000-00-00
                </a>
              </li>
              <li>
                <a href="mailto:hello@llineom.oil" className="transition-colors hover:text-[#fff8f0] hover:underline">
                  hello@llineom.oil
                </a>
              </li>
              <li className="flex gap-4 pt-1 text-xs tracking-[0.14em] uppercase">
                <a
                  href="https://t.me"
                  target="_blank"
                  rel="noreferrer"
                  className="underline-offset-4 transition-colors hover:text-[#fff8f0] hover:underline"
                >
                  Telegram
                </a>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="underline-offset-4 transition-colors hover:text-[#fff8f0] hover:underline"
                >
                  Instagram
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-14 flex max-w-6xl flex-col items-start justify-between gap-4 border-t border-[#f7efe6]/12 px-6 pt-8 text-xs tracking-[0.14em] uppercase text-[#f7efe6]/55 sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} LLINEOM OIL · КРАФТОВА ЛЛЯНА ОЛІЯ</span>
          <span>ЗРОБЛЕНО В УКРАЇНІ</span>
        </div>
      </footer>
    </main>
  );
}
