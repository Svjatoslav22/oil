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

const FAQ_ITEMS = [
  {
    q: 'Коли віджимають мою олію?',
    a: 'Тиснемо невеликі партії щодня, а ваше замовлення пресуємо в день його підтвердження.',
  },
  {
    q: 'Як доставляєте і скільки це коштує?',
    a: 'Новою Поштою по всій Україні, з понеділка по суботу, у термозахисному пакуванні. При замовленні від 1 500 ₴ доставка безкоштовна.',
  },
  {
    q: 'Як зберігати олію?',
    a: 'У темному прохолодному місці, після відкриття в холодильнику (+2 °C…+6 °C). Використайте протягом 3 місяців.',
  },
  {
    q: 'Чи можна на ній смажити?',
    a: 'Ні, лляну олію не нагрівають. Додавайте її в готові страви: салати, каші, овочі.',
  },
  {
    q: 'Що таке лляна макуха?',
    a: 'Це пресоване насіння, яке залишається після віджиму. Її додають у смузі, випічку та каші.',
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
 * Editorial plate clip(s) that play while on screen. A single clip loops;
 * several clips play in turn with a crossfade. Paused for reduced motion or manual toggle.
 */
function StepClip({
  clips,
  stepNum,
  stepLabel,
  aspectClass,
}: {
  clips: Clip[];
  stepNum: string;
  stepLabel: string;
  aspectClass: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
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

  const shouldPlay = visible && !reduced && !userPaused;

  useEffect(() => {
    videoRefs.current.forEach((v, i) => {
      if (!v) return;
      if (i === active && shouldPlay) v.play().catch(() => {});
      else v.pause();
    });
  }, [active, shouldPlay]);

  const handleEnded = (i: number) => {
    if (!multi) return;
    const next = (i + 1) % clips.length;
    const v = videoRefs.current[next];
    if (v) v.currentTime = 0;
    setActive(next);
  };

  return (
    <figure className="parallax-wrap border border-[#421e12]/30 bg-[#f8efe5] p-2">
      <div
        ref={wrapRef}
        className={`relative w-full overflow-hidden bg-[#421e12] ${aspectClass}`}
      >
        {clips.map((clip, i) => (
          <video
            key={clip.src}
            ref={(el) => {
              videoRefs.current[i] = el;
            }}
            className={`parallax-media absolute inset-x-0 -top-3 h-[calc(100%+24px)] w-full object-cover transition-opacity duration-500 ${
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
            aria-label={`Етап ${stepNum}: ${stepLabel}`}
            disablePictureInPicture
          />
        ))}
      </div>
      <figcaption className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#421e12]/20 px-1 pt-2">
        <span className="text-sm tracking-[0.12em] uppercase text-[#5c3322]">
          ЕТАП {stepNum} · {stepLabel}
        </span>
        <button
          type="button"
          onClick={() => setUserPaused((p) => !p)}
          className="cursor-pointer border border-[#421e12]/55 px-2.5 py-0.5 text-sm tracking-[0.12em] uppercase text-[#421e12] transition-colors hover:border-[#8c520c] hover:text-[#8c520c]"
        >
          {reduced || userPaused ? 'ВІДТВОРИТИ' : 'ПАУЗА'}
        </button>
      </figcaption>
    </figure>
  );
}

/** Editorial plate with looping press clip, <=20px parallax, and accessible pause toggle. */
function PressVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      if (mq.matches) {
        video.pause();
        setPaused(true);
      } else {
        setPaused(false);
        video.play().catch(() => {});
      }
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const togglePlay = () => {
    const video = ref.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setPaused(false);
    } else {
      video.pause();
      setPaused(true);
    }
  };

  return (
    <figure className="parallax-wrap border border-[#421e12]/30 bg-[#f3e5d5] p-2">
      <div className="relative aspect-[9/15] w-full overflow-hidden bg-[#421e12]">
        <video
          ref={ref}
          className="parallax-media block h-[calc(100%+24px)] -mt-3 w-full object-cover"
          src="/media/clips/press.mp4"
          poster="/media/clips/press.webp"
          width={720}
          height={1280}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-label="Відео гарячого віджиму лляної олії на дерев’яному пресі"
          disablePictureInPicture
        />
      </div>
      <figcaption className="mt-2.5 flex items-center justify-between gap-3 border-t border-[#421e12]/20 pt-2 px-1">
        <span className="text-sm tracking-[0.12em] uppercase text-[#5c3322]">
          РИС. 01 · ПРЕС
        </span>
        <button
          type="button"
          onClick={togglePlay}
          className="cursor-pointer border border-[#421e12]/55 px-2.5 py-0.5 text-sm tracking-[0.12em] uppercase text-[#421e12] transition-colors hover:border-[#8c520c] hover:text-[#8c520c]"
        >
          {paused ? 'ВІДТВОРИТИ' : 'ПАУЗА'}
        </button>
      </figcaption>
    </figure>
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
        {/* eslint-disable-next-line @next/next/no-img-element */}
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
          <span className="absolute top-4 left-4 rounded-full bg-[#4a2316]/92 px-3.5 py-1.5 text-[13px] tracking-[0.14em] uppercase text-[#fff8f0] backdrop-blur-xs">
            {activeBadge}
          </span>
        )}
      </div>

      <div className="flex flex-col justify-between py-1">
        <div>
          <p className="text-[13px] tracking-[0.18em] uppercase text-[#c8653f]">{subtitleText}</p>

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

          {product.variants.length > 1 ? (
            <div className="mt-6">
              <p className="mb-2.5 text-[13px] tracking-[0.16em] uppercase text-[#5c3322]">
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
                        className={`mt-0.5 text-sm tabular-nums ${
                          active ? 'text-[#fff8f0]/80' : 'text-[#5c3322]'
                        }`}
                      >
                        {variant.price} ₴
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-6">
              <p className="mb-2.5 text-[13px] tracking-[0.16em] uppercase text-[#5c3322]">
                Фасування
              </p>
              <div className="inline-flex items-baseline gap-2 rounded-2xl border border-[#421e12]/18 bg-[#f7efe6]/70 px-4 py-2.5 text-[#421e12]">
                <span className="text-base tracking-[0.06em] uppercase">
                  {activeVariant.label}
                </span>
                <span className="text-sm tabular-nums text-[#5c3322]">· {activeVariant.price} ₴</span>
              </div>
            </div>
          )}
        </div>

        <div className="mt-7 border-t border-[#421e12]/12 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="block text-[13px] tracking-[0.16em] uppercase text-[#5c3322]">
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
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-base text-[#421e12] transition-colors hover:bg-[#421e12]/10"
              >
                −
              </button>
              <span className="min-w-8 text-center text-sm tabular-nums text-[#421e12]">{qty}</span>
              <button
                type="button"
                aria-label="Збільшити кількість"
                onClick={() => setQty((q) => Math.min(20, q + 1))}
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-base text-[#421e12] transition-colors hover:bg-[#421e12]/10"
              >
                +
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onAddToCart(product, activeVariant, qty)}
            className="mt-4 w-full cursor-pointer rounded-full bg-[#4a2316] px-6 py-4 text-sm tracking-[0.16em] uppercase text-[#fff8f0] shadow-[0_8px_22px_rgba(66,30,18,0.18)] transition-all hover:bg-[#2d130a]"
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
    if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      return;
    }

    root.dataset.motion = 'ready';
    const supportsViewTimeline =
      typeof CSS !== 'undefined' &&
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)');

    const selector = supportsViewTimeline ? '.reveal-block' : '.reveal-block, .draw-line';
    const nodes = Array.from(root.querySelectorAll<HTMLElement>(selector));

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 },
    );

    nodes.forEach((node) => io.observe(node));

    // Fallback <=20px parallax when native CSS view-timeline is unavailable
    let cleanupParallax: (() => void) | undefined;
    if (!supportsViewTimeline) {
      const wraps = Array.from(root.querySelectorAll<HTMLElement>('.parallax-wrap'));
      const activeWraps = new Set<HTMLElement>();
      let rafId = 0;

      const mq = window.matchMedia('(prefers-reduced-motion: no-preference)');
      const updateParallax = () => {
        rafId = 0;
        if (!mq.matches) {
          wraps.forEach((wrap) => {
            const media = wrap.querySelector<HTMLElement>('.parallax-media');
            if (media) media.style.transform = '';
          });
          return;
        }
        const vh = window.innerHeight || 1;
        activeWraps.forEach((wrap) => {
          const media = wrap.querySelector<HTMLElement>('.parallax-media');
          if (!media) return;
          const rect = wrap.getBoundingClientRect();
          const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
          const offset = (progress * 2 - 1) * 10; // strictly -10px..+10px (20px range)
          media.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
        });
      };

      const onScroll = () => {
        if (!rafId && activeWraps.size > 0) {
          rafId = requestAnimationFrame(updateParallax);
        }
      };

      const parallaxIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const el = entry.target as HTMLElement;
            if (entry.isIntersecting) activeWraps.add(el);
            else activeWraps.delete(el);
          });
          onScroll();
        },
        { threshold: 0 },
      );

      wraps.forEach((w) => parallaxIo.observe(w));
      window.addEventListener('scroll', onScroll, { passive: true });
      updateParallax();

      cleanupParallax = () => {
        if (rafId) cancelAnimationFrame(rafId);
        parallaxIo.disconnect();
        window.removeEventListener('scroll', onScroll);
      };
    }

    return () => {
      io.disconnect();
      cleanupParallax?.();
      delete root.dataset.motion;
      nodes.forEach((node) => node.classList.remove('is-visible'));
    };
  }, []);

  return (
    <main
      ref={mainRef}
      className="editorial-grain relative z-20 border-t border-[#421e12]/20 bg-[#f8efe5] text-[#421e12]"
    >
      {/* Subtle top blend from hero warm peach into uncoated botanical paper */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#ecc8ab]/55 to-transparent"
      />

      {/* #oils — Botanical Journal Spread I */}
      <section
        id="oils"
        className="relative z-10 mx-auto max-w-6xl px-4 pt-24 pb-28 min-[400px]:px-5 sm:px-8 md:pt-32 md:pb-40 lg:px-12"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <p className="text-sm tracking-[0.12em] uppercase text-[#8c520c]">
            ЖИВА КРАФТОВА ОЛІЯ
          </p>
          <p className="text-sm tracking-[0.12em] uppercase text-[#5c3322]">
            С. ВОЛЯ-БАРАНЕЦЬКА
          </p>
        </div>
        <span aria-hidden="true" className="draw-line draw-line--gold" />

        {/* Display serif heading up to 96px */}
        <div className="reveal-block mt-10 md:mt-14">
          <h2 className="max-w-5xl text-[clamp(2.5rem,7.4vw,6rem)] leading-[0.95] tracking-[-0.015em] text-balance text-[#421e12]">
            Смак стиглого льону, збережений{' '}
            <em className="italic text-[#8c520c]">без компромісів</em>
          </h2>
        </div>

        {/* Asymmetric 1/3 + 2/3 editorial grid with right-bleeding media plate */}
        <div className="mt-12 grid grid-cols-1 gap-y-12 lg:mt-16 lg:grid-cols-12 lg:gap-x-10">
          {/* Left 1/3 column: shifted editorial lead & family colophon */}
          <div className="reveal-block lg:col-span-4 lg:pr-4">
            <p className="text-xl leading-[1.6] text-[#421e12]">
              Ми створюємо Llineom Oil для тих, хто цінує чистий склад і справжню свіжість. Жодних
              консервантів, освітлення чи дезодорації — лише добірне зерно, тиск і час.
            </p>
            <div className="mt-8 border-l-2 border-[#8c520c] pl-4">
              <p className="text-sm tracking-[0.12em] uppercase text-[#8c520c]">ПОХОДЖЕННЯ</p>
              <p className="mt-1.5 text-lg italic leading-snug text-[#5c3322]">
                Виготовлено родиною Тимців у селі Воля-Баранецька
              </p>
            </div>
          </div>

          {/* Right 2/3: asymmetric ledger + bleeding vertical video plate */}
          <div className="grid grid-cols-1 items-start gap-10 md:grid-cols-[minmax(0,1fr)_268px] lg:col-span-8 lg:grid-cols-[minmax(0,1fr)_288px] lg:gap-x-10">
            <ol className="order-2 md:order-1">
              {OIL_PILLARS.map((item) => (
                <li key={item.num} className="reveal-block pb-8 pt-6 first:pt-0">
                  <span aria-hidden="true" className="draw-line mb-6" />
                  <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-baseline gap-x-4">
                    <span
                      aria-hidden="true"
                      className="text-2xl leading-none text-[#8c520c] tabular-nums"
                    >
                      {item.num}
                    </span>
                    <div>
                      <span className="block text-sm tracking-[0.12em] uppercase text-[#8c520c]">
                        {item.eyebrow}
                      </span>
                      <h3 className="mt-2 text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.12] text-[#421e12]">
                        {item.title}
                      </h3>
                      <p className="mt-2.5 text-lg leading-[1.6] text-[#5c3322]">{item.body}</p>
                    </div>
                  </div>
                </li>
              ))}
              <span aria-hidden="true" className="draw-line" />
            </ol>

            {/* Video plate breaking out past the right grid margin on large viewports */}
            <div className="reveal-block order-1 mx-auto w-full max-w-[300px] md:order-2 md:mx-0 md:max-w-none lg:-mt-6 lg:-mr-8 xl:-mr-14">
              <PressVideo />
            </div>
          </div>
        </div>
      </section>

      {/* #production — Botanical Journal Spread II (4 asymmetric steps with giant contour numerals) */}
      <section
        id="production"
        className="relative z-10 border-y border-[#421e12]/22 bg-[#f2e1cf] py-20 text-[#421e12] md:py-28"
      >
        <div className="mx-auto max-w-6xl px-4 min-[400px]:px-5 sm:px-8 lg:px-12">
          <div className="reveal-block grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-sm tracking-[0.12em] uppercase text-[#8c520c]">
                ВИРОБНИЦТВО · 01—04
              </p>
              <p className="mt-3 text-lg leading-[1.6] text-[#5c3322]">
                Невелика крафтова олійня з контролем температури на кожному етапі. Пресуємо в день
                підтвердження замовлення.
              </p>
            </div>
            <div className="lg:col-span-8">
              <h2 className="text-[clamp(2.5rem,6.8vw,5.75rem)] leading-[0.95] tracking-[-0.015em] text-balance text-[#421e12]">
                Шлях від насіння до пляшки
              </h2>
            </div>
          </div>

          <ol className="mt-14 md:mt-20">
            {PRODUCTION_STEPS.map((item, idx) => {
              const isEven = idx % 2 === 1;
              const aspectByStep = [
                'aspect-[4/5]',
                'aspect-[1/1.08]',
                'aspect-[4/4.6]',
                'aspect-[3/4.1]',
              ][idx] ?? 'aspect-[4/5]';
              const verticalSpacing = [
                'py-12 md:py-16',
                'py-10 md:py-14',
                'py-12 md:py-18',
                'pt-14 pb-6 md:pt-20 md:pb-10',
              ][idx] ?? 'py-12 md:py-16';

              return (
                <li key={item.num} className="reveal-block">
                  <span aria-hidden="true" className="draw-line" />
                  <div
                    className={`grid grid-cols-1 items-center gap-y-8 lg:grid-cols-12 lg:gap-x-8 ${verticalSpacing}`}
                  >
                    {/* Giant hollow contour numeral + 1/3-width editorial copy */}
                    <div
                      className={
                        isEven
                          ? 'order-1 lg:order-2 lg:col-span-7 lg:col-start-6'
                          : idx === 2
                            ? 'order-1 lg:col-span-7 lg:col-start-2'
                            : 'order-1 lg:col-span-7'
                      }
                    >
                      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8">
                        <span
                          aria-hidden="true"
                          className="outline-numeral block text-[clamp(5.25rem,12.5vw,9.75rem)] leading-[0.82] tracking-[-0.03em] tabular-nums select-none"
                        >
                          {item.num}
                        </span>
                        <div className="max-w-md pt-1 sm:pt-3">
                          <p className="text-sm tracking-[0.12em] uppercase text-[#8c520c]">
                            {item.label}
                          </p>
                          <h3 className="mt-2 text-[clamp(2rem,3.6vw,3rem)] leading-[1.04] text-[#421e12]">
                            {item.title}
                          </h3>
                          <p className="mt-3.5 text-lg leading-[1.6] text-[#5c3322] md:text-xl">
                            {item.detail}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Asymmetric media plate extending past grid margin on desktop */}
                    <div
                      className={
                        isEven
                          ? 'order-2 mx-auto w-full max-w-[330px] lg:order-1 lg:col-span-4 lg:col-start-1 lg:mx-0 lg:max-w-none lg:-ml-6 xl:-ml-12'
                          : 'order-2 mx-auto w-full max-w-[330px] lg:col-span-4 lg:col-start-9 lg:mx-0 lg:max-w-none lg:-mr-6 xl:-mr-12'
                      }
                    >
                      <StepClip
                        clips={item.clips}
                        stepNum={item.num}
                        stepLabel={item.label}
                        aspectClass={aspectByStep}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* #catalog — Botanical Journal Spread III (Apothecary Product Labels for Oil & Flax Cake) */}
      <section
        id="catalog"
        className="relative z-10 mx-auto max-w-6xl px-4 py-24 min-[400px]:px-5 sm:px-8 md:py-36 lg:px-12"
      >
        <div className="reveal-block border-y-[3px] border-double border-[#421e12]/35 py-6 md:py-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-sm tracking-[0.12em] uppercase text-[#8c520c]">
                КАТАЛОГ МАЙСТЕРНІ
              </p>
              <h2 className="mt-2 text-[clamp(2.5rem,6.8vw,5.75rem)] leading-[0.95] tracking-[-0.015em] text-balance text-[#421e12]">
                Свіжий віджим цієї партії
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenOrder}
              className="self-start cursor-pointer border border-[#421e12]/55 bg-transparent px-6 py-3.5 text-sm tracking-[0.12em] uppercase text-[#421e12] transition-colors hover:border-[#8c520c] hover:bg-[#421e12] hover:text-[#fff8f0] md:self-end"
            >
              ВІДКРИТИ КОШИК
            </button>
          </div>
        </div>

        <div className="mt-14 space-y-8 md:mt-20">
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

      {/* Spread IV — Замовлення і доставка */}
      <section
        id="delivery"
        aria-labelledby="delivery-heading"
        className="relative z-10 border-t border-[#421e12]/22 bg-[#f8efe5] py-16 md:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 min-[400px]:px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-y-10 lg:grid-cols-12 lg:gap-x-10">
            {/* Left 1/3 column */}
            <div className="reveal-block lg:col-span-4">
              <p className="text-sm tracking-[0.12em] uppercase text-[#8c520c]">
                ЗАМОВЛЕННЯ І ДОСТАВКА
              </p>
              <h2
                id="delivery-heading"
                className="mt-3 text-[clamp(2.35rem,5.4vw,4.5rem)] leading-[0.97] tracking-[-0.015em] text-balance text-[#421e12]"
              >
                Замовити свіжу олію
              </h2>
              <p className="mt-5 text-lg leading-[1.6] text-[#5c3322]">
                Тиснемо невеликі партії щодня у Волі-Баранецькій та відправляємо Новою Поштою по
                всій Україні. Оберіть потрібний об’єм у каталозі — і ми підготуємо ваш віджим.
              </p>
            </div>

            {/* Right 2/3 dispatch ledger */}
            <div className="reveal-block lg:col-span-7 lg:col-start-6">
              <dl>
                <div className="pb-6">
                  <span aria-hidden="true" className="draw-line draw-line--gold mb-5" />
                  <dt className="text-sm tracking-[0.12em] uppercase text-[#8c520c]">
                    НОВА ПОШТА ПО УКРАЇНІ
                  </dt>
                  <dd className="mt-1.5 text-xl leading-[1.5] text-[#421e12]">
                    Відправляємо свіжовідтиснуту олію щодня з понеділка по суботу у термозахисному
                    пакуванні.
                  </dd>
                </div>

                <div className="pb-6">
                  <span aria-hidden="true" className="draw-line mb-5" />
                  <dt className="text-sm tracking-[0.12em] uppercase text-[#8c520c]">
                    БЕЗКОШТОВНА ДОСТАВКА
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2 text-xl leading-[1.5] text-[#421e12]">
                    <span>При замовленні від</span>
                    <span className="text-3xl text-[#8c520c] tabular-nums">1 500 ₴</span>
                  </dd>
                </div>

                <div className="pb-6">
                  <span aria-hidden="true" className="draw-line mb-5" />
                  <dt className="text-sm tracking-[0.12em] uppercase text-[#8c520c]">
                    УМОВИ ОПЛАТИ
                  </dt>
                  <dd className="mt-1.5 text-lg leading-[1.5] text-[#5c3322]">[додати]</dd>
                </div>
                <span aria-hidden="true" className="draw-line" />
              </dl>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOpenOrder}
                  className="cursor-pointer border border-[#421e12] bg-[#421e12] px-7 py-4 text-sm tracking-[0.12em] uppercase text-[#fff8f0] transition-colors hover:border-[#8c520c] hover:bg-[#2b1209] hover:text-[#f5cf8b]"
                >
                  ОФОРМИТИ ЗАМОВЛЕННЯ
                </button>
                <a
                  href="#catalog"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection('catalog');
                  }}
                  className="inline-flex cursor-pointer items-center justify-center border border-[#421e12]/55 px-6 py-4 text-sm tracking-[0.12em] uppercase text-[#421e12] transition-colors hover:border-[#8c520c] hover:text-[#8c520c]"
                >
                  ПЕРЕЙТИ ДО КАТАЛОГУ
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Spread V — Зберігання (Compact Asymmetric Apothecary Memorandum) */}
      <section
        id="storage"
        aria-labelledby="storage-heading"
        className="relative z-10 border-t border-[#421e12]/22 bg-[#efe0ce] pt-16 pb-10 md:pt-22 md:pb-14"
      >
        <div className="mx-auto max-w-6xl px-4 min-[400px]:px-5 sm:px-8 lg:px-12">
          <div className="reveal-block border-l-2 border-[#8c520c] pl-5 sm:pl-8 lg:ml-[8.333%]">
            <p className="text-sm tracking-[0.12em] uppercase text-[#8c520c]">ЗБЕРІГАННЯ</p>
            <div className="mt-3 grid grid-cols-1 items-start gap-8 lg:grid-cols-11">
              <div className="lg:col-span-4">
                <h2
                  id="storage-heading"
                  className="text-[clamp(2.25rem,5vw,4rem)] leading-[0.98] tracking-[-0.015em] text-balance text-[#421e12]"
                >
                  Як зберегти свіжість
                </h2>
                <p className="mt-4 text-lg leading-[1.6] text-[#5c3322]">
                  Тримайте пляшку в темному прохолодному місці. Не нагрівайте.
                </p>
              </div>

              <div className="border-t border-[#421e12]/30 pt-4 lg:col-span-4">
                <span
                  aria-hidden="true"
                  className="outline-numeral block text-[clamp(3.25rem,6.2vw,5rem)] leading-[0.9] tabular-nums select-none"
                >
                  +2…+6°
                </span>
                <p className="mt-3 text-sm tracking-[0.12em] uppercase text-[#8c520c]">
                  ПІСЛЯ ВІДКРИТТЯ
                </p>
                <p className="mt-1.5 text-lg leading-[1.55] text-[#421e12]">
                  Після відкриття зберігайте у холодильнику (+2 °C…+6 °C).
                </p>
              </div>

              <div className="border-t border-[#421e12]/30 pt-4 lg:col-span-3 lg:mt-10">
                <span
                  aria-hidden="true"
                  className="outline-numeral block text-[clamp(3.25rem,6.2vw,5rem)] leading-[0.9] tabular-nums select-none"
                >
                  3 МІС.
                </span>
                <p className="mt-3 text-sm tracking-[0.12em] uppercase text-[#8c520c]">
                  ТЕРМІН ВЖИВАННЯ
                </p>
                <p className="mt-1.5 text-lg leading-[1.55] text-[#421e12]">
                  Використайте протягом 3 місяців.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* #faq — native disclosure list, answers repeat only facts stated elsewhere on the page */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="relative z-10 border-t border-[#421e12]/22 bg-[#f8efe5] py-16 md:py-24"
      >
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-y-8 px-4 min-[400px]:px-5 sm:px-8 lg:grid-cols-12 lg:gap-x-10 lg:px-12">
          <h2
            id="faq-heading"
            className="reveal-block text-[clamp(2.25rem,5vw,4rem)] leading-[0.98] tracking-[-0.015em] text-balance text-[#421e12] lg:col-span-4"
          >
            Часті запитання
          </h2>
          <div className="reveal-block border-t border-[#421e12]/30 lg:col-span-7 lg:col-start-6">
            {FAQ_ITEMS.map((item) => (
              <details key={item.q} className="group border-b border-[#421e12]/30">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-4 text-xl leading-snug text-[#421e12] transition-colors hover:text-[#8c520c] [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="text-2xl leading-none text-[#8c520c] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-prose pb-5 text-lg leading-[1.6] text-[#5c3322]">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Smooth Dusk Gradient & Botanical Horizon Wave Transition into Dark Espresso Footer */}
      <div
        aria-hidden="true"
        className="editorial-grain relative z-10 h-40 w-full overflow-hidden bg-[linear-gradient(180deg,#efe0ce_0%,#dfbe9f_26%,#a9724e_56%,#542a18_82%,#230e07_100%)] sm:h-52 md:h-64"
      >
        <svg
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 z-10 block h-24 w-full sm:h-32 md:h-40"
        >
          <path
            d="M0,96 C320,142 620,38 980,74 C1190,95 1330,118 1440,88 L1440,160 L0,160 Z"
            fill="#230e07"
          />
          <path
            d="M0,96 C320,142 620,38 980,74 C1190,95 1330,118 1440,88"
            fill="none"
            stroke="rgba(220, 160, 68, 0.48)"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      {/* #contacts & Editorial Footer Colophon */}
      <footer
        id="contacts"
        className="editorial-grain relative z-10 bg-[#230e07] pt-10 pb-16 text-[#f8efe5] md:pt-14 md:pb-24"
      >
        <div className="relative z-10 mx-auto max-w-6xl px-4 min-[400px]:px-5 sm:px-8 lg:px-12">
          <span aria-hidden="true" className="draw-line draw-line--dark" />

          <div className="mt-10 grid grid-cols-1 gap-y-12 lg:mt-14 lg:grid-cols-12 lg:gap-x-10">
            {/* Left 1/3 editorial masthead */}
            <div className="reveal-block lg:col-span-4">
              <p className="text-sm tracking-[0.12em] uppercase text-[#dca044]">КОНТАКТИ</p>
              <h2 className="mt-2 text-[clamp(2.5rem,6vw,4.75rem)] leading-[0.96] tracking-[-0.015em] text-[#fff8f0]">
                Llineom Oil
              </h2>
              <p className="mt-4 text-lg leading-[1.6] text-[#dcc8b8]">
                Крафтова лляна олія гарячого віджиму та свіжа лляна макуха. Виготовлено родиною
                Тимців у селі Воля-Баранецька.
              </p>
              <button
                type="button"
                onClick={onOpenOrder}
                className="mt-7 cursor-pointer border border-[#dca044]/75 bg-transparent px-6 py-3.5 text-sm tracking-[0.12em] uppercase text-[#fff8f0] transition-colors hover:bg-[#dca044] hover:text-[#230e07]"
              >
                ВІДКРИТИ КОШИК
              </button>
            </div>

            {/* Right 2/3 contact ledger */}
            <div className="reveal-block lg:col-span-7 lg:col-start-6">
              <dl className="divide-y divide-[#f8efe5]/18 border-y border-[#f8efe5]/18">
                <div className="flex flex-col justify-between gap-1 py-4 sm:flex-row sm:items-baseline">
                  <dt className="text-sm tracking-[0.12em] uppercase text-[#dca044]">ТЕЛЕФОН</dt>
                  <dd className="text-xl text-[#fff8f0]">
                    <a
                      href="tel:+380670000000"
                      className="transition-colors hover:text-[#dca044] hover:underline"
                    >
                      +38 (067) 000-00-00
                    </a>
                  </dd>
                </div>

                <div className="flex flex-col justify-between gap-1 py-4 sm:flex-row sm:items-baseline">
                  <dt className="text-sm tracking-[0.12em] uppercase text-[#dca044]">
                    ЕЛЕКТРОННА ПОШТА
                  </dt>
                  <dd className="text-xl text-[#fff8f0]">
                    <a
                      href="mailto:hello@llineom.oil"
                      className="transition-colors hover:text-[#dca044] hover:underline"
                    >
                      hello@llineom.oil
                    </a>
                  </dd>
                </div>

                <div className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-baseline">
                  <dt className="text-sm tracking-[0.12em] uppercase text-[#dca044]">
                    СОЦМЕРЕЖІ ТА ЗВ’ЯЗОК
                  </dt>
                  <dd className="flex flex-wrap gap-6 text-sm tracking-[0.12em] uppercase text-[#fff8f0]">
                    <a
                      href="https://t.me"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 underline-offset-4 transition-colors hover:text-[#dca044] hover:underline"
                    >
                      <span>TELEGRAM</span>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 10 10"
                        className="h-2.5 w-2.5 stroke-current"
                        fill="none"
                        strokeWidth="1.2"
                      >
                        <path d="M2 8 L8 2 M3.5 2 H8 V6.5" />
                      </svg>
                    </a>
                    <a
                      href="https://instagram.com"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 underline-offset-4 transition-colors hover:text-[#dca044] hover:underline"
                    >
                      <span>INSTAGRAM</span>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 10 10"
                        className="h-2.5 w-2.5 stroke-current"
                        fill="none"
                        strokeWidth="1.2"
                      >
                        <path d="M2 8 L8 2 M3.5 2 H8 V6.5" />
                      </svg>
                    </a>
                  </dd>
                </div>

                <div className="flex flex-col justify-between gap-1 py-4 sm:flex-row sm:items-baseline">
                  <dt className="text-sm tracking-[0.12em] uppercase text-[#dca044]">
                    ГОДИНИ ЗВ’ЯЗКУ
                  </dt>
                  <dd className="text-lg text-[#dcc8b8]">[додати]</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Monumental etched journal masthead & bottom colophon */}
          <div className="mt-16 border-t-[3px] border-double border-[#f8efe5]/20 pt-8 md:mt-24">
            <p
              aria-hidden="true"
              className="outline-numeral--dark block text-center text-[clamp(2.6rem,11.5vw,8.5rem)] leading-[0.88] tracking-[0.04em] uppercase select-none"
            >
              LLINEOM OIL
            </p>

            <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-[#f8efe5]/15 pt-6 text-sm tracking-[0.12em] uppercase text-[#dcc8b8] md:flex-row md:items-center">
              <span>© {new Date().getFullYear()} LLINEOM OIL · КРАФТОВА ЛЛЯНА ОЛІЯ</span>

              <nav aria-label="Навігація у футері" className="flex flex-wrap gap-x-6 gap-y-2">
                <a
                  href="#oils"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection('oils');
                  }}
                  className="transition-colors hover:text-[#dca044]"
                >
                  ОЛІЇ
                </a>
                <a
                  href="#production"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection('production');
                  }}
                  className="transition-colors hover:text-[#dca044]"
                >
                  ВИРОБНИЦТВО
                </a>
                <a
                  href="#catalog"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection('catalog');
                  }}
                  className="transition-colors hover:text-[#dca044]"
                >
                  КАТАЛОГ
                </a>
              </nav>

              <span>ЗРОБЛЕНО В УКРАЇНІ</span>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
