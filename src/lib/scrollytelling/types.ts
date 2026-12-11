export const NSTATES = 8 as const;
export const LAST = 7 as const;
export const NSTATES_PORT = 9 as const;
export const LAST_PORT = 8 as const;

export type StateIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type KeyframeTuple = readonly [
  x: number,
  y: number,
  width: number,
  rotationDeg: number,
  opacity: number,
];

export type LayerKind = 'bg' | 'tx' | 'cv';
export type LayerAnchor = 'c' | 'tl';

export const INGREDIENTS = ['gold', 'dark', 'ground', 'flower', 'cake', 'omega'] as const;
export type IngredientName = (typeof INGREDIENTS)[number];

export const SIDES = ['l', 'm', 'r'] as const;
export type Side = (typeof SIDES)[number];

export type LayerId =
  | 'bgField'
  | 'bgProd'
  | 'scrim'
  | 'headline'
  | 'bigword'
  | 'mark'
  | 'ctaBlock'
  | 'field'
  | 'horizonBand'
  | `i_${IngredientName}`
  | `t_${IngredientName}`
  | 'drop'
  | 'funnel'
  | `p_${Side}`
  | `bot_${Side}`
  | `cap_${Side}`
  | `sh_${Side}`;

export interface LayerConfig {
  id: LayerId;
  kind: LayerKind;
  anchor: LayerAnchor;
  flip: boolean;
  nw: number;
  nh: number;
  stagger?: number;
  shadow?: boolean;
  scrim?: boolean;
}

export interface FrameMetrics {
  vw: number;
  vh: number;
  W: number;
  H: number;
  u: number;
  ox: number;
  oy: number;
  port: boolean;
  spread: number;
  BELOW: number;
  ABOVE: number;
}

export type StateTable = Record<LayerId, KeyframeTuple[]>;

export function clamp(v: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, v));
}
