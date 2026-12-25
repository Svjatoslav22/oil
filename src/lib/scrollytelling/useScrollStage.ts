'use client';

import { useCallback, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { SPRITES, SPRITE_METRICS, type SpriteKey } from '@/data/sprites.manifest';
import { buildStates, computeFrameMetrics, createInitialLayers } from './keyframes';
import { renderFrame } from './interpolator';
import {
  clamp,
  INGREDIENTS,
  LAST,
  LAST_PORT,
  SIDES,
  type FrameMetrics,
  type LayerConfig,
  type LayerId,
  type StateTable,
} from './types';

function bez(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  return (t: number) => {
    if (t <= 0 || t >= 1) return clamp(t, 0, 1);
    let lo = 0;
    let hi = 1;
    let s = t;
    for (let n = 0; n < 30; n++) {
      const cx = 3 * x1 * s * (1 - s) * (1 - s) + 3 * x2 * s * s * (1 - s) + s * s * s;
      if (cx < t) lo = s;
      else hi = s;
      s = (lo + hi) / 2;
    }
    return 3 * y1 * s * (1 - s) * (1 - s) + 3 * y2 * s * s * (1 - s) + s * s * s;
  };
}

const ease = bez(0, 0, 0.58, 1);

const LAYER_TO_SPRITE: Partial<Record<LayerId, SpriteKey>> = {
  field: 'field',
  drop: 'drop',
  funnel: 'funnel',
  p_l: 'plinth_tall',
  p_m: 'plinth_short',
  p_r: 'plinth_tall',
  bot_l: 'bottle',
  bot_m: 'bottle',
  bot_r: 'bottle',
  cap_l: 'cap',
  cap_m: 'cap',
  cap_r: 'cap',
};

INGREDIENTS.forEach((n) => {
  LAYER_TO_SPRITE[`i_${n}`] = `i_${n}`;
});

export interface ScrollStageController {
  trackRef: React.RefObject<HTMLDivElement | null>;
  stageRef: React.RefObject<HTMLDivElement | null>;
  cueInnerRef: React.RefObject<HTMLDivElement | null>;
  ctaSubRef: React.RefObject<HTMLSpanElement | null>;
  ctaLinkRef: React.RefObject<HTMLAnchorElement | null>;
  glowRef: React.RefObject<HTMLDivElement | null>;
  registerLayer: (id: LayerId) => (el: HTMLElement | null) => void;
  goTo: (targetState: number) => void;
  scrollToSection: (sectionId: string) => void;
}

export function useScrollStage(): ScrollStageController {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cueInnerRef = useRef<HTMLDivElement | null>(null);
  const ctaSubRef = useRef<HTMLSpanElement | null>(null);
  const ctaLinkRef = useRef<HTMLAnchorElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);

  const elementsRef = useRef<Map<LayerId, HTMLElement>>(new Map());
  const layersRef = useRef<Record<LayerId, LayerConfig>>(createInitialLayers());
  const metricsRef = useRef<FrameMetrics | null>(null);
  const statesRef = useRef<StateTable | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const stepRef = useRef<number>(450);
  const lastStateRef = useRef<number>(LAST);
  const lastWRef = useRef<number>(0);
  const lastPRef = useRef<number>(-1);
  const programmaticRef = useRef<boolean>(false);
  const progTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevYRef = useRef<number>(0);
  const dirRef = useRef<number>(1);
  const reduceRef = useRef<boolean>(false);

  const registerLayer = useCallback((id: LayerId) => {
    return (el: HTMLElement | null) => {
      if (el) {
        elementsRef.current.set(id, el);
      } else {
        elementsRef.current.delete(id);
      }
    };
  }, []);

  const curP = useCallback(() => {
    return window.scrollY / stepRef.current;
  }, []);

  const goTo = useCallback(
    (target: number) => {
      const t = clamp(Math.round(target), 0, lastStateRef.current);
      const P = curP();
      const dist = Math.abs(t - P);
      if (dist < 0.002) return;

      const step = stepRef.current;
      if (reduceRef.current) {
        window.scrollTo({ top: t * step, behavior: 'instant' as ScrollBehavior });
        return;
      }

      const dur = Math.max(0.22, dist * 0.65);
      programmaticRef.current = true;
      if (progTimerRef.current) clearTimeout(progTimerRef.current);
      progTimerRef.current = setTimeout(() => {
        programmaticRef.current = false;
      }, dur * 1000 + 150);

      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(t * step, {
          duration: dur,
          easing: ease,
          force: true,
          onComplete: () => {
            programmaticRef.current = false;
          },
        });
      } else {
        const y0 = window.scrollY;
        const y1 = t * step;
        const t0 = performance.now();
        const tick = (now: number) => {
          const k = clamp((now - t0) / (dur * 1000), 0, 1);
          window.scrollTo(0, y0 + (y1 - y0) * ease(k));
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    },
    [curP],
  );

  const scrollToSection = useCallback((sectionId: string) => {
    const targetEl = document.getElementById(sectionId);
    if (!targetEl) return;

    programmaticRef.current = true;
    if (progTimerRef.current) clearTimeout(progTimerRef.current);
    progTimerRef.current = setTimeout(() => {
      programmaticRef.current = false;
    }, 1200);

    const lenis = lenisRef.current;
    if (lenis && !reduceRef.current) {
      const navEl = document.getElementById('nav');
      const offset = -((navEl ? navEl.getBoundingClientRect().bottom : 72) + 8);
      lenis.scrollTo(targetEl, {
        offset,
        duration: 1.0,
        easing: ease,
        force: true,
        onComplete: () => {
          programmaticRef.current = false;
        },
      });
    } else {
      targetEl.scrollIntoView({ behavior: reduceRef.current ? 'auto' : 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isPortraitViewport = () => window.innerWidth / window.innerHeight < 0.9;
    const computeStep = () => {
      const port = isPortraitViewport();
      return port
        ? Math.max(200, Math.round(window.innerHeight * 0.45))
        : Math.max(140, Math.round(window.innerHeight * 0.3));
    };

    history.scrollRestoration = 'manual';
    reduceRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    lastStateRef.current = isPortraitViewport() ? LAST_PORT : LAST;
    stepRef.current = computeStep();
    lastWRef.current = window.innerWidth;
    let lastH = window.innerHeight;
    let isTouching = false;
    let isTouchDevice = false;

    const setTrack = () => {
      if (trackRef.current) {
        trackRef.current.style.height = `${lastStateRef.current * stepRef.current + window.innerHeight}px`;
      }
    };

    const build = () => {
      const m = computeFrameMetrics(window.innerWidth, window.innerHeight);
      metricsRef.current = m;
      const D = !m.port;
      const pick = <T,>(d: T, p: T): T => (D ? d : p);
      const u = m.u;

      const fsHead = pick(210, 96);
      const fsBig = pick(280, 96);
      const fsMark = pick(96, 56);
      const fsLbl = Math.max(13, pick(20, 13) * u);

      const els = elementsRef.current;
      const headlineEl = els.get('headline');
      const bigwordEl = els.get('bigword');
      const markEl = els.get('mark');
      if (headlineEl) headlineEl.style.fontSize = `${fsHead * u}px`;
      if (bigwordEl) bigwordEl.style.fontSize = `${fsBig * u}px`;
      if (markEl) markEl.style.fontSize = `${fsMark * u}px`;
      if (ctaSubRef.current) {
        ctaSubRef.current.style.fontSize = `${Math.max(pick(16, 14), pick(16, 12) * u)}px`;
      }
      if (ctaLinkRef.current) {
        ctaLinkRef.current.style.fontSize = `${Math.max(13, 15 * u)}px`;
      }
      INGREDIENTS.forEach((n) => {
        const lblEl = els.get(`t_${n}`);
        if (lblEl) lblEl.style.fontSize = `${fsLbl}px`;
      });

      const layers = layersRef.current;
      for (const key of Object.keys(layers) as LayerId[]) {
        const l = layers[key];
        const el = els.get(key);
        const spriteKey = LAYER_TO_SPRITE[key];
        if (spriteKey) {
          l.nw = SPRITES[spriteKey].nw;
          l.nh = SPRITES[spriteKey].nh;
        } else if (l.kind === 'tx' && el) {
          l.nw = el.offsetWidth;
          l.nh = el.offsetHeight;
        } else if (l.kind === 'cv' && el && !l.shadow) {
          l.nw = el.offsetWidth;
          l.nh = el.offsetHeight;
        }
      }

      const navEl = document.getElementById('nav');
      const navBottomPx = navEl ? navEl.getBoundingClientRect().bottom : 72;

      const states = buildStates(m, layers, SPRITE_METRICS, navBottomPx);
      statesRef.current = states;

      SIDES.forEach((s) => {
        const shId = `sh_${s}` as const;
        const shEl = els.get(shId);
        if (shEl) {
          shEl.style.width = `${layers[shId].nw}px`;
          shEl.style.height = `${layers[shId].nh}px`;
        }
      });

      lastPRef.current = -1;
    };

    const coarseMq = window.matchMedia('(pointer: coarse)');
    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Assigned once the rAF loop exists; wakes it after it went to sleep off-stage.
    let wake: () => void = () => {};
    let started = false;

    const settle = () => {
      // Touch-first devices keep free, unsnapped scrolling.
      if (coarseMq.matches) return;
      // On portrait/mobile, keep animation strictly bound to scroll without auto-snapping jumps
      if (metricsRef.current?.port) return;
      if (programmaticRef.current || isTouching) return;
      const P = curP();
      if (P >= lastStateRef.current) return;
      const base = Math.floor(P);
      const frac = P - base;
      const target = dirRef.current >= 0 ? (frac > 0.12 ? base + 1 : base) : frac < 0.88 ? base : base + 1;
      goTo(target);
    };

    const onScroll = () => {
      wake();
      const y = window.scrollY;
      if (y !== prevYRef.current) {
        dirRef.current = y > prevYRef.current ? 1 : -1;
        prevYRef.current = y;
      }
      if (programmaticRef.current || isTouching) return;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(settle, isTouchDevice ? 220 : 140);
    };

    const onTouchStart = () => {
      wake();
      isTouchDevice = true;
      isTouching = true;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };

    const onTouchEnd = () => {
      isTouching = false;
      if (programmaticRef.current) return;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(settle, 220);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      wake();
      if (document.querySelector('[role="dialog"]')) return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(targetTag)) return;

      const P = curP();
      const lastState = lastStateRef.current;
      if (P > lastState + 0.05) return;

      let t: number | null = null;
      const down = () => Math.min(lastState, Math.floor(P + 0.01) + 1);
      const up = () => Math.max(0, Math.ceil(P - 0.01) - 1);

      switch (e.key) {
        case 'ArrowDown':
        case 'PageDown':
          t = down();
          break;
        case ' ':
          t = e.shiftKey ? up() : down();
          break;
        case 'ArrowUp':
        case 'PageUp':
          t = up();
          break;
        case 'Home':
          t = 0;
          break;
        case 'End':
          t = lastState;
          break;
      }

      if (t !== null) {
        e.preventDefault();
        programmaticRef.current = false;
        goTo(t);
      }
    };

    const onWake = () => wake();

    const onResize = () => {
      wake();
      // Ignore mobile browser URL bar show/hide height fluctuations to prevent scroll jitter
      if (window.innerWidth === lastWRef.current && Math.abs(window.innerHeight - lastH) < 180) {
        return;
      }
      const P = curP();
      lastWRef.current = window.innerWidth;
      lastH = window.innerHeight;
      lastStateRef.current = isPortraitViewport() ? LAST_PORT : LAST;
      stepRef.current = computeStep();
      setTrack();
      if (P <= lastStateRef.current) {
        window.scrollTo(0, P * stepRef.current);
      }
      build();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    window.addEventListener('wheel', onWake, { passive: true });

    const createLenis = () =>
      new Lenis({
        lerp: 0.1,
        smoothWheel: true,
        syncTouch: false,
      });

    const onReduceChange = () => {
      reduceRef.current = reduceMq.matches;
      if (reduceMq.matches) {
        lenisRef.current?.destroy();
        lenisRef.current = null;
      } else if (started && !lenisRef.current) {
        lenisRef.current = createLenis();
      }
      lastPRef.current = -1;
      wake();
    };
    reduceMq.addEventListener('change', onReduceChange);

    setTrack();
    window.scrollTo(0, 0);

    const reveal = () => {
      document.documentElement.classList.add('loaded');
    };

    const failTimer = setTimeout(reveal, 2500);
    let rafId = 0;
    let cancelled = false;

    const init = async () => {
      try {
        if (document.fonts) {
          const timedOut = await Promise.race([
            document.fonts.ready.then(() => false),
            new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 1800)),
          ]);
          if (timedOut) {
            // Fonts are late: re-measure .tx layers once they finish loading.
            void document.fonts.ready.then(() => {
              if (!cancelled) {
                build();
                wake();
              }
            });
          }
        }
      } catch {
        // Ignore font load errors
      }
      if (cancelled) return;

      build();
      stageRef.current?.classList.add('rdy');

      if (!reduceRef.current) {
        lenisRef.current = createLenis();
      }
      started = true;

      if (statesRef.current && metricsRef.current) {
        const initP = reduceRef.current ? Math.round(curP()) : curP();
        renderFrame(
          initP,
          layersRef.current,
          statesRef.current,
          elementsRef.current,
          metricsRef.current,
          cueInnerRef.current,
          glowRef.current,
        );
      }

      clearTimeout(failTimer);
      reveal();

      let smoothP = curP();
      let prevT = performance.now();

      let running = true;
      const raf = (t: number) => {
        if (cancelled) return;
        rafId = 0;
        lenisRef.current?.raf(t);
        const dt = Math.min(0.05, Math.max(0.001, (t - prevT) / 1000));
        prevT = t;

        const targetP = curP();
        let renderP: number;
        if (reduceRef.current) {
          renderP = Math.round(targetP);
          smoothP = renderP;
        } else {
          const alpha = 1 - Math.exp(-dt * 18);
          smoothP += (targetP - smoothP) * alpha;
          if (Math.abs(targetP - smoothP) < 0.0004) {
            smoothP = targetP;
          }
          renderP = smoothP;
        }

        if (Math.abs(renderP - lastPRef.current) > 0.0001 && statesRef.current && metricsRef.current) {
          lastPRef.current = renderP;
          renderFrame(
            renderP,
            layersRef.current,
            statesRef.current,
            elementsRef.current,
            metricsRef.current,
            cueInnerRef.current,
            glowRef.current,
          );
        }

        // Past the scroll track the stage is static: sleep until scroll/input wakes the loop.
        const offStage =
          window.scrollY > lastStateRef.current * stepRef.current + window.innerHeight;
        if (offStage && !lenisRef.current?.isScrolling && smoothP === targetP) {
          running = false;
          return;
        }
        rafId = requestAnimationFrame(raf);
      };
      wake = () => {
        if (cancelled || running) return;
        running = true;
        prevT = performance.now();
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    };

    void init();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      clearTimeout(failTimer);
      if (progTimerRef.current) clearTimeout(progTimerRef.current);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('wheel', onWake);
      reduceMq.removeEventListener('change', onReduceChange);
      lenisRef.current?.destroy();
      lenisRef.current = null;
    };
  }, [curP, goTo]);

  return {
    trackRef,
    stageRef,
    cueInnerRef,
    ctaSubRef,
    ctaLinkRef,
    glowRef,
    registerLayer,
    goTo,
    scrollToSection,
  };
}
