'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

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
    id: 'matting',
    num: '03',
    title: 'Матування',
    detail: 'Насипаємо мелене насіння льону в дерев’яну скриню перед сушінням.',
    image: '/media/clips/matting.webp',
    video: '/media/clips/matting.mp4',
    alt: 'Матування — засипання помелу льону в дерев’яну скриню',
    tall: true,
  },
  {
    id: 'heat',
    num: '04',
    title: 'Піч і сушіння',
    detail: 'Розпалюємо піч дровами й сушимо помел приблизно при 30 °C.',
    image: '/media/clips/heat.webp',
    video: '/media/clips/heat.mp4',
    alt: 'Розпалювання дров’яної печі',
    tall: false,
  },
  {
    id: 'press',
    num: '05',
    title: 'Прес',
    detail: 'Під пресом олія стікає тонким струменем.',
    image: '/media/clips/press.webp',
    video: '/media/clips/press.mp4',
    alt: 'Олія стікає з преса',
    tall: true,
  },
  {
    id: 'bottle',
    num: '06',
    title: 'Розлив',
    detail: 'Наливаємо свіжу олію в пляшки.',
    image: '/media/clips/bottle.webp',
    video: '/media/clips/bottle.mp4',
    alt: 'Наливання олії в пляшку',
    tall: false,
  },
  {
    id: 'product-1',
    num: '07',
    title: 'Готова олія',
    detail: 'Пляшка з нашою печаткою.',
    image: '/media/clips/product-1.webp',
    alt: 'Пляшка лляної олії серед сухих коробочок льону та маку',
    tall: true,
  },
  {
    id: 'product-2',
    num: '07',
    title: 'Готова олія',
    detail: 'Льон, колоски й олія з цього врожаю.',
    image: '/media/clips/product-2.webp',
    video: '/media/clips/pouringOil.mp4',
    alt: 'Пляшки лляної олії серед льону та колосків',
    tall: false,
  },
];

function Media({ frame }: { frame: Frame }) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!frame.video) {
      if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) setLoaded(true);
      return;
    }
    // Video clips show their poster: drop the shimmer as soon as the poster is decoded.
    const poster = new Image();
    poster.onload = () => setLoaded(true);
    poster.onerror = () => setLoaded(true);
    poster.src = frame.image;
    return () => {
      poster.onload = null;
      poster.onerror = null;
    };
  }, [frame.video, frame.image]);

  const shimmer = loaded ? '' : 'skeleton-shimmer--dark';

  if (!frame.video) {
    return (
      <div className={`relative h-full w-full ${shimmer}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={frame.image}
          alt={frame.alt}
          width={660}
          height={880}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`relative z-10 h-full w-full object-cover transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full ${shimmer}`}>
      <video
        src={frame.video}
        poster={frame.image}
        width={540}
        height={960}
        muted
        loop
        playsInline
        preload="none"
        aria-label={frame.alt}
        disablePictureInPicture
        onLoadedData={() => setLoaded(true)}
        className="relative z-10 h-full w-full object-cover"
      />
    </div>
  );
}
/** Three copies keep the loop seamless even on very wide screens. */
const COPIES = [0, 1, 2];

export function ProductionRibbon() {
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [reduce, setReduce] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const visibleRef = useRef(new Set<HTMLVideoElement>());
  const pausedRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      setReduce(mq.matches);
      if (mq.matches) setPaused(true);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  const sync = useCallback(() => {
    rootRef.current?.querySelectorAll('video').forEach((video) => {
      if (visibleRef.current.has(video) && !pausedRef.current) video.play().catch(() => {});
      else video.pause();
    });
  }, []);

  // One observer for every clip in the ribbon.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const visible = visibleRef.current;
    visible.clear();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const video = entry.target as HTMLVideoElement;
          if (entry.isIntersecting) visible.add(video);
          else visible.delete(video);
        }
        sync();
      },
      { threshold: 0.3 },
    );
    root.querySelectorAll('video').forEach((video) => io.observe(video));
    return () => {
      io.disconnect();
      visible.clear();
    };
  }, [reduce, sync]);

  useEffect(() => {
    pausedRef.current = paused;
    sync();
  }, [paused, sync]);

  const copies = reduce ? [0] : COPIES;

  const release = () => setHeld(false);

  return (
    <section
      ref={rootRef}
      id="production"
      aria-labelledby="production-heading"
      className="relative z-10 scroll-mt-24 overflow-hidden bg-[#2b120a] py-16 text-[#fff8f0] md:py-24"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <div>
          <p className="text-sm tracking-[0.01em] text-[#dca044]">Виробництво · 01—06</p>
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
          className="min-h-11 cursor-pointer rounded-[10px] border border-[#fff8f0]/35 px-5 text-sm tracking-[0.01em] transition-colors hover:border-[#dca044] hover:text-[#dca044]"
        >
          {paused ? 'Запустити' : 'Пауза'}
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
          {copies.map((copy) => (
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
                    className={`overflow-hidden rounded-[16px] bg-[#421e12] ${
                      frame.tall ? 'h-[clamp(300px,50vh,500px)]' : 'h-[clamp(260px,43vh,430px)]'
                    }`}
                  >
                    <Media frame={frame} />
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
