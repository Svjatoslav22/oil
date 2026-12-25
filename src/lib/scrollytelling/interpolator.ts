import {
  clamp,
  LAST,
  LAST_PORT,
  type FrameMetrics,
  type LayerConfig,
  type LayerId,
  type StateTable,
} from './types';

/** Must match the width/height of #bot_glow in globals.css. */
const GLOW_BASE = 400;

export function renderFrame(
  rawP: number,
  layers: Record<LayerId, LayerConfig>,
  states: StateTable,
  elements: Map<LayerId, HTMLElement>,
  metrics: FrameMetrics,
  cueInnerEl: HTMLElement | null,
  glowEl: HTMLElement | null = null,
): void {
  const lastState = metrics.port ? LAST_PORT : LAST;
  const P = clamp(rawP, 0, lastState);
  if (cueInnerEl) {
    const cueOpacity = clamp(1 - P * 4, 0, 1);
    cueInnerEl.style.opacity = String(cueOpacity);
    // The cue holds a button: hide it fully so it cannot be clicked or focused once faded.
    cueInnerEl.style.visibility = cueOpacity === 0 ? 'hidden' : '';
  }

  const i = Math.min(lastState - 1, Math.floor(P));
  const f = P - i;
  const pourIdx = metrics.port ? 3 : 2;
  const catchP = metrics.port ? 6 : 5;

  for (const key of Object.keys(layers) as LayerId[]) {
    const l = layers[key];
    const el = elements.get(key);
    const keyStates = states[key];
    if (!el || !keyStates) continue;

    const a = keyStates[i];
    const b = keyStates[i + 1];
    if (!a || !b) continue;

    let lf = i === pourIdx && l.stagger !== undefined ? clamp((f - l.stagger) / 0.7, 0, 1) : f;
    if (metrics.port) {
      if (key === 'funnel' && i === 2) {
        lf = clamp((f - 0.25) / 0.75, 0, 1);
      } else if (key === 'funnel' && i === 5) {
        lf = clamp(f / 0.45, 0, 1);
      } else if (key === 'bot_m' && i === 5) {
        lf = clamp((f - 0.35) / 0.65, 0, 1);
      }
    }
    let o = a[4] + (b[4] - a[4]) * lf;
    if (l.shadow) {
      o = i === lastState - 1 ? clamp((f - 0.6) / 0.4, 0, 1) : 0;
    }
    if (l.scrim) {
      o = clamp(1 - P * 2, 0, 1);
    }

    el.style.opacity = String(o);
    if (key === 'ctaBlock') {
      el.style.pointerEvents = o > 0.95 && rawP <= lastState + 0.15 ? 'auto' : 'none';
    }
    if (l.kind === 'bg') continue;

    const x = a[0] + (b[0] - a[0]) * lf;
    let y = a[1] + (b[1] - a[1]) * lf;
    let glow = 0;

    if (key === 'bot_m') {
      let dy = 0;
      let g = 0;
      if (P >= catchP - 0.15 && P < catchP) {
        const t = (P - (catchP - 0.15)) / 0.15;
        dy = 4 * Math.sin((t * Math.PI) / 2);
        g = t;
      } else if (P >= catchP && P <= catchP + 0.25) {
        if (P <= catchP + 0.2) {
          dy = 4 * Math.cos((((P - catchP) / 0.2) * Math.PI) / 2);
        }
        g = 1 - (P - catchP) / 0.25;
      }
      y += dy;
      // Composite-only glow: a separate layer animated via transform/opacity (no filter).
      glow = g > 0.005 ? g : 0;
    }

    const px = metrics.ox + x * metrics.u;
    const py = metrics.oy + y * metrics.u;

    if (l.kind === 'tx') {
      const tx = l.anchor === 'tl' ? px : px - l.nw / 2;
      const ty = l.anchor === 'tl' ? py : py - l.nh / 2;
      el.style.transform = `translate3d(${tx}px,${ty}px,0)`;
    } else {
      const w = a[2] + (b[2] - a[2]) * lf;
      const r = a[3] + (b[3] - a[3]) * lf;
      const s = (w * metrics.u) / l.nw;
      el.style.transform = `translate3d(${px - l.nw / 2}px,${py - l.nh / 2}px,0) rotate(${r}deg) scale(${l.flip ? -s : s},${s})`;
      if (key === 'bot_m' && glowEl) {
        const gs = (w * metrics.u * 2) / GLOW_BASE;
        glowEl.style.opacity = String(Math.min(1, glow * o));
        glowEl.style.transform = `translate3d(${px - GLOW_BASE / 2}px,${py - GLOW_BASE / 2}px,0) scale(${gs})`;
      }
    }
  }
}
