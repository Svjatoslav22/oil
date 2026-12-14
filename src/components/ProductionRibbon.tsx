'use client';

import { useEffect, useRef, useState } from 'react';

type Frame = {
  id: string;
  num: string;
  title: string;
  detail: string;
  image: string;
  video?: string;
  alt: string;
  /** Uneven heights give the ribbon its rhythm. */
  tall: boolean;
};

const FRAMES: Frame[] = [
  {
    id: 'seeds',
    num: '01',
    title: 'Вибір льону',
    detail: 'Перебираємо насіння золотого й темного льону.',
    image: '/media/clips/seeds.webp',
    video: '/media/clips/seeds.mp4',
    alt: 'Насіння льону',
    tall: true,
  },
  {
    id: 'mill',
    num: '02',
    title: 'Помел',
    detail: 'Насіння проходить через млин і стає дрібним помелом.',
    image: '/media/clips/mill.webp',
    video: '/media/clips/mill.mp4',
    alt: 'Помел насіння льону в млині',
    tall: false,
  },
  {
    id: 'heat',
    num: '03',
    title: 'Піч і сушіння',
    detail: 'Розпалюємо піч дровами й сушимо помел приблизно при 30 °C.',
    image: '/media/clips/heat.webp',
    video: '/media/clips/heat.mp4',
    alt: 'Розпалювання дров’яної печі',
    tall: true,
  },
  {
    id: 'press',
    num: '04',
    title: 'Прес',
    detail: 'Під пресом олія стікає тонким струменем.',
    image: '/media/clips/press.webp',
    video: '/media/clips/press.mp4',
    alt: 'Олія стікає з преса',
    tall: false,
  },
  {
    id: 'bottle',
    num: '05',
    title: 'Розлив',
    detail: 'Наливаємо свіжу олію в пляшки.',
    image: '/media/clips/bottle.webp',
    video: '/media/clips/bottle.mp4',
    alt: 'Наливання олії в пляшку',
    tall: true,
  },
  {
    id: 'product-1',
    num: '06',
    title: 'Готова олія',
    detail: 'Пляшка з нашою печаткою.',
    image: '/media/clips/product-1.webp',
    alt: 'Пляшка лляної олії серед сухих коробочок льону та маку',
    tall: false,
  },
  {
    id: 'product-2',
    num: '06',
    title: 'Готова олія',
    detail: 'Льон, колоски й олія з цього врожаю.',
    image: '/media/clips/product-2.webp',
    alt: 'Пляшки лляної олії серед льону та колосків',
    tall: true,
  },
];

function Media({ frame, paused }: { frame: Frame; paused: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.3,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (visible && !paused) video.play().catch(() => {});
    else video.pause();
  }, [visible, paused]);

  if (!frame.video) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={frame.image} alt={frame.alt} loading="lazy" className="h-full w-full object-cover" />
    );
  }

  return (
    <video
      ref={ref}
      src={frame.video}
      poster={frame.image}
      muted
      loop
      playsInline
      preload="none"
      aria-label={frame.alt}
      disablePictureInPicture
      className="h-full w-full object-cover"
    />
  );
}

/** Three copies keep the loop seamless even on very wide screens. */
const COPIES = [0, 1, 2];

export function ProductionRibbon() {
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
  }, []);

  const release = () => setHeld(false);

  return (
    <section
      id="production"
      aria-labelledby="production-heading"
      className="relative z-10 overflow-hidden bg-[#2b120a] py-16 text-[#fff8f0] md:py-24"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <div>
          <p className="text-sm tracking-[0.12em] uppercase text-[#dca044]">ВИРОБНИЦТВО · 01—06</p>
          <h2
            id="production-heading"
            className="mt-2 text-[clamp(2rem,4.4vw,3.5rem)] leading-[1] text-balance"
          >
            Шлях від насіння до пляшки
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="min-h-11 cursor-pointer rounded-full border border-[#fff8f0]/35 px-5 text-sm tracking-[0.12em] uppercase transition-colors hover:border-[#dca044] hover:text-[#dca044]"
        >
          {paused ? 'ЗАПУСТИТИ' : 'ПАУЗА'}
        </button>
      </div>

      {/* Moves on its own; stops under the mouse, while a finger is held on it, or by the button. */}
      <div
        className="ribbon mt-8"
        data-paused={paused || held}
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse') setHeld(true);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={release}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="ribbon-track">
          {COPIES.map((copy) => (
            <ol
              key={copy}
              aria-hidden={copy > 0 || undefined}
              className={`flex items-start ${copy > 0 ? 'ribbon-clone' : ''}`}
            >
              {FRAMES.map((frame) => (
                <li
                  key={frame.id}
                  className="mr-4 w-[min(72vw,300px)] shrink-0 sm:mr-6 md:w-[clamp(210px,30vh,330px)]"
                >
                  <div
                    className={`overflow-hidden rounded-[22px] bg-[#421e12] ${
                      frame.tall ? 'h-[clamp(300px,50vh,500px)]' : 'h-[clamp(260px,43vh,430px)]'
                    }`}
                  >
                    <Media frame={frame} paused={paused} />
                  </div>
                  <p className="mt-3 flex items-baseline gap-3">
                    <span className="text-base text-[#dca044] tabular-nums">{frame.num}</span>
                    <span className="text-2xl leading-tight">{frame.title}</span>
                  </p>
                  <p className="mt-1 text-base leading-snug text-[#dcc8b8]">{frame.detail}</p>
                </li>
              ))}
            </ol>
          ))}
        </div>
      </div>
    </section>
  );
}
