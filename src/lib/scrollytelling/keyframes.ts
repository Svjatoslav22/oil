import type { SpriteMetrics } from '@/data/sprites.manifest';
import {
  clamp,
  INGREDIENTS,
  NSTATES,
  NSTATES_PORT,
  SIDES,
  type FrameMetrics,
  type IngredientName,
  type KeyframeTuple,
  type LayerConfig,
  type LayerId,
  type StateTable,
} from './types';

export function computeFrameMetrics(vw: number, vh: number): FrameMetrics {
  const port = vw / vh < 0.9;
  const W = port ? 390 : 1440;
  const H = port ? 844 : 900;
  const u = Math.min(vw / W, vh / H);
  const ox = (vw - W * u) / 2;
  const oy = (vh - H * u) / 2;
  const spread = port ? clamp((vw / u) / 390 * 0.92, 1, 1.55) : 1;
  const BELOW = (vh - oy) / u;
  const ABOVE = -oy / u;

  return { vw, vh, W, H, u, ox, oy, port, spread, BELOW, ABOVE };
}

export function createInitialLayers(): Record<LayerId, LayerConfig> {
  const map = {} as Record<LayerId, LayerConfig>;
  const reg = (
    id: LayerId,
    kind: LayerConfig['kind'],
    anchor: LayerAnchor = 'c',
    flip = false,
  ): LayerConfig => {
    const cfg: LayerConfig = { id, kind, anchor, flip, nw: 1, nh: 1 };
    map[id] = cfg;
    return cfg;
  };

  reg('bgField', 'bg');
  reg('bgProd', 'bg');
  reg('scrim', 'bg').scrim = true;

  reg('headline', 'tx', 'tl');
  reg('bigword', 'tx');
  reg('mark', 'tx');
  reg('ctaBlock', 'tx');

  reg('field', 'cv');
  reg('horizonBand', 'tx', 'tl');

  INGREDIENTS.forEach((n, idx) => {
    reg(`i_${n}`, 'cv').stagger = idx * 0.06;
    reg(`t_${n}`, 'tx');
  });

  reg('drop', 'cv');
  reg('funnel', 'cv');

  reg('p_l', 'cv');
  reg('p_m', 'cv');
  reg('p_r', 'cv', 'c', true);

  SIDES.forEach((s) => {
    reg(`bot_${s}`, 'cv');
    reg(`cap_${s}`, 'cv');
    reg(`sh_${s}`, 'cv').shadow = true;
  });

  return map;
}

type LayerAnchor = LayerConfig['anchor'];

export function buildStates(
  metrics: FrameMetrics,
  layers: Record<LayerId, LayerConfig>,
  spriteMetrics: SpriteMetrics,
  navBottomPx: number,
): StateTable {
  const { vw, vh, W, u, ox, oy, port, spread, BELOW, ABOVE } = metrics;
  const D = !port;
  const pick = <T,>(d: T, p: T): T => (D ? d : p);
  const sx = (x: number) => W / 2 + (x - W / 2) * spread;
  const asp = (id: LayerId) => layers[id].nh / layers[id].nw;
  const nStates = port ? NSTATES_PORT : NSTATES;
  const all = (fn: (i: number) => KeyframeTuple): KeyframeTuple[] =>
    Array.from({ length: nStates }, (_, i) => fn(i));
  // Portrait inserts a dedicated hold state on the ingredient grid (state 2),
  // shifting funnel / drop / bottle / showcase states by +1 compared to desktop.
  const shift = port ? 1 : 0;
  // Extra vertical buffer on portrait so elements parked below the viewport
  // never peek into view when iOS Safari's address bar collapses during scroll.
  const safariBelowPad = port ? 240 : 0;

  const S = {} as StateTable;

  // Field
  const hill = pick(470, 415);
  const fieldAsp = asp('field');
  const Wpx = Math.max(vw, vh / fieldAsp);
  const fw = Wpx / u;
  const fh = fw * fieldAsp;
  const Hpx = Wpx * fieldAsp;
  const ft = (vh / 2 - Hpx / 2 - oy) / u;
  const down = BELOW - ft + 40 + safariBelowPad;
  const dn = (i: number) => (i >= 1 ? down : 0);

  S.field = all((i) => [W / 2, ft + fh / 2 + dn(i), fw, 0, 1]);
  S.horizonBand = all((i) => [-ox / u, hill - (vh * 0.13) / u + dn(i), 0, 0, i === 0 ? 1 : 0]);

  // Headline
  const hx = pick(92, 22);
  // Keep the headline below the fixed header on short laptop viewports.
  const hy = Math.max(pick(96, 165), (navBottomPx + 8 - oy) / u);
  S.headline = all((i) => [hx, hy + dn(i), 0, 0, 0.96]);

  // Backgrounds
  S.bgField = all((i) => [0, 0, 0, 0, i >= 2 + shift ? 1 : 0]);
  S.scrim = all(() => [0, 0, 0, 0, 0]);
  S.bgProd = all((i) => [0, 0, 0, 0, i >= 5 + shift ? 1 : 0]);

  // Funnel geometry
  const funW = pick(483, 330);
  const funH = funW * asp('funnel');
  const top2 = pick(660, 640);
  const top3 = pick(89, 150);
  const sh4 = pick(-560, -330);
  const sh5 = pick(-810, -610);
  const offTop = ABOVE - funH - 60;
  const funPark = BELOW + 60 + safariBelowPad;
  const funTops = port
    ? [funPark, funPark, funPark, top2, top3, top3 + sh4, offTop, offTop, offTop]
    : [BELOW + 60, BELOW + 60, top2, top3, top3 + sh4, offTop, offTop, offTop];
  S.funnel = all((i) => {
    const visible = port ? i >= 3 && i <= 5 : i < 6;
    return [W / 2, funTops[i] + funH / 2, funW, 0, visible ? 1 : 0];
  });
  const shifts = port
    ? [0, 0, 0, 0, 0, sh4, sh5, sh5, sh5]
    : [0, 0, 0, 0, sh4, sh5, sh5, sh5];

  // Ingredients
  type IngHeroTuple = readonly [number, number, number, number];
  type IngGridTuple = readonly [number, number, number];
  const heroD: Record<IngredientName, IngHeroTuple> = {
    gold: [300, 560, 155, -8],
    dark: [1035, 520, 150, 6],
    flower: [585, 628, 145, -4],
    ground: [1215, 612, 155, 10],
    cake: [860, 575, 160, -6],
    omega: [430, 720, 118, 0],
  };
  const heroP: Record<IngredientName, IngHeroTuple> = {
    gold: [70, 450, 92, -8],
    dark: [300, 430, 88, 6],
    flower: [180, 520, 86, -4],
    ground: [330, 560, 92, 10],
    cake: [120, 610, 94, -6],
    omega: [250, 640, 72, 0],
  };
  const hero = D ? heroD : heroP;

  const gridD: Record<IngredientName, IngGridTuple> = {
    gold: [292, 355, 220],
    dark: [720, 355, 225],
    ground: [1150, 355, 235],
    flower: [292, 712, 190],
    cake: [720, 712, 225],
    omega: [1150, 712, 175],
  };
  // Portrait 2x3 grid: 3 aligned rows, uniform label-to-image gap, bounded cell height
  const portColX = [104, 286] as const;
  const portRowLabelY = [142, 372, 602] as const;
  const portLabelToImgGap = 24; // distance from label center to image top edge
  const portMaxW = 136;
  const portMaxH = 116;

  const portOrder: IngredientName[] = ['gold', 'dark', 'ground', 'flower', 'cake', 'omega'];
  const gridP = {} as Record<IngredientName, IngGridTuple>;
  const labelYP = {} as Record<IngredientName, number>;
  portOrder.forEach((n, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const a = asp(`i_${n}`);
    const w = Math.min(portMaxW, portMaxH / a);
    const h = w * a;
    const ly = portRowLabelY[row];
    const imgTop = ly + portLabelToImgGap;
    gridP[n] = [portColX[col], imgTop + h / 2, w];
    labelYP[n] = ly;
  });
  const grid = D ? gridD : gridP;

  const cc = pick([720, 175] as const, [195, 190] as const);
  const k = pick(1, 0.6);
  const clus: Record<IngredientName, IngHeroTuple> = {
    gold: [-75, -15, 115, -12],
    dark: [65, -25, 105, 10],
    ground: [-5, 30, 125, 4],
    flower: [-30, -40, 100, -8],
    cake: [45, 25, 110, 8],
    omega: [-60, 40, 85, 0],
  };
  const fun: Record<IngredientName, IngHeroTuple> = {
    gold: [-85, 0.1, 120, -6],
    dark: [90, 0.11, 110, 8],
    ground: [0, 0.17, 164, 3],
    flower: [-60, 0.25, 96, -10],
    cake: [65, 0.26, 110, 7],
    omega: [0, 0.31, 96, 0],
  };
  const dxf = funW / 483;

  INGREDIENTS.forEach((n) => {
    const h = hero[n];
    const g = grid[n];
    const c = clus[n];
    const f = fun[n];

    S[`i_${n}`] = all((i) => {
      if (i === 0) return [h[0], h[1] + pick(65, 50), h[2], h[3], 1];
      if (i === 1 || (port && i === 2)) return [g[0], g[1], g[2], 0, 1];
      if (i === 2 + shift) return [cc[0] + c[0] * k, cc[1] + c[1] * k, c[2] * k, c[3], 1];
      return [W / 2 + f[0] * dxf, top3 + f[1] * funH + shifts[i], c[2] * k * 0.55, f[3], 0];
    });

    const gx = g[0];
    const ly = port ? labelYP[n] : g[1] - (g[2] * asp(`i_${n}`)) / 2 - 26;
    S[`t_${n}`] = all((i) => {
      if (i === 0) return [gx, ly + 24, 0, 0, 0];
      if (i === 1 || (port && i === 2)) return [gx, ly, 0, 0, 1];
      return [gx, ly - 14, 0, 0, 0];
    });
  });

  // Big word
  S.bigword = all((i) => [W / 2, i < 3 + shift ? BELOW + 260 + safariBelowPad : pick(600, 548) + shifts[i], 0, 0, i < 4 + shift ? 1 : 0]);

  // Drop
  const dw = pick(36, 24);
  const dh = dw * asp('drop');
  const spoutTop = top3 + funH - 4;
  const bw5 = pick(310, 195);
  const top5 = pick(440, 450);
  S.drop = all((i) => {
    if (i <= 3 + shift) return [W / 2, spoutTop + dh / 2, dw, 0, 0];
    if (i === 4 + shift) return [W / 2, spoutTop + sh4 + dh / 2, dw, 0, 1];
    return [W / 2, top5 + 0.15 * dh + dh / 2, dw * 0.8, 0, 0];
  });

  // Bottles / caps / plinths
  const pxs = pick([355, 720, 1085] as const, [76, 195, 314] as const).map(sx);
  const pTop = pick([705, 795, 705] as const, [675, 740, 675] as const);
  const pW = pick([340, 410, 340] as const, [145, 180, 145] as const);
  const bW = pick([145, 168, 145] as const, [68, 78, 68] as const);
  const low = pick(420, 300);
  const E = BELOW + 500 + safariBelowPad;
  const offs = port ? [E, E, E, E, E, E, E, low, 0] : [E, E, E, E, E, E, low, 0];
  const pAsp = SIDES.map((s) => asp(`p_${s}`));
  const ovl = pick(22, 10);

  const { neckC, neckW, bodyC, padTall, padShort } = spriteMetrics;

  SIDES.forEach((s, j) => {
    const pid = `p_${s}` as const;
    const bid = `bot_${s}` as const;
    const cid = `cap_${s}` as const;
    const shid = `sh_${s}` as const;

    const ph = pW[j] * pAsp[j];
    S[pid] = all((i) => [pxs[j], pTop[j] + ph / 2 + offs[i], pW[j], 0, 1]);

    const stoneTop = pTop[j] + (s === 'm' ? padShort : padTall) * ph;
    const bh7 = bW[j] * asp(bid);
    const bt7 = stoneTop + ovl - bh7;
    const cw7 = bW[j] * neckW * 1.12;
    const ch7 = cw7 * asp(cid);
    const ct7 = bt7 - bh7 * 0.008;
    const bx7 = pxs[j] + (0.5 - neckC) * bW[j];

    const shw = 0.78 * bW[j];
    const shh = pick(18, 10);
    layers[shid].nw = shw * u;
    layers[shid].nh = shh * u;
    const scx = bx7 - bW[j] / 2 + bodyC * bW[j];
    const scy = bt7 + bh7 - shh * 0.3;
    S[shid] = all((i) => [scx, scy + (s === 'm' ? 0 : offs[i]), shw, 0, 0]);

    if (s !== 'm') {
      S[bid] = all((i) => [bx7, bt7 + bh7 / 2 + offs[i], bW[j], 0, 1]);
      S[cid] = all((i) => [pxs[j], ct7 + ch7 / 2 + offs[i], cw7, 0, 1]);
    } else {
      const bh5 = bw5 * asp(bid);
      const cw5 = bw5 * neckW * 1.12;
      const ch5 = cw5 * asp(cid);
      const nx = W / 2 + (0.5 - neckC) * bw5;
      S[bid] = all((i) => {
        if (i <= 4 + shift) return [nx, BELOW + 40 + safariBelowPad + bh5 / 2, bw5, 0, port ? 0 : 1];
        if (i <= 6 + shift) return [nx, top5 + bh5 / 2, bw5, 0, 1];
        return [bx7, bt7 + bh7 / 2, bW[j], 0, 1];
      });
      S[cid] = all((i) => {
        if (i <= 5 + shift) return [W / 2, ABOVE - ch5 * 2 - 80, cw5, -18, i >= 5 + shift ? 1 : 0];
        if (i === 6 + shift) return [W / 2, top5 - bh5 * 0.008 + ch5 / 2, cw5, 0, 1];
        return [pxs[j], ct7 + ch7 / 2, cw7, 0, 1];
      });
    }
  });

  // Wordmark & CTA Block
  const fsMark = pick(96, 56);
  const my = Math.max(pick(145, 185), (navBottomPx + 8 - oy) / u + fsMark * 0.62);
  const cty = my + fsMark * 0.55 + 14 + layers.ctaBlock.nh / u / 2;

  const finalState = nStates - 1;
  S.ctaBlock = all((i) => [W / 2, cty, 0, 0, i === finalState ? 1 : 0]);
  S.mark = all((i) => [W / 2, my, 0, 0, i === finalState ? 1 : 0]);

  return S;
}
