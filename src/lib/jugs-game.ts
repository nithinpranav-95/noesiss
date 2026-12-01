export const SMALL = 3;
export const BIG = 5;
export const TARGET = 4;
export type Jugs = { small: number; big: number };
export type JugAction = "fill-small" | "fill-big" | "empty-small" | "empty-big" | "pour-small-big" | "pour-big-small";

export function applyJug(s: Jugs, a: JugAction): Jugs {
  switch (a) {
    case "fill-small": return { ...s, small: SMALL };
    case "fill-big": return { ...s, big: BIG };
    case "empty-small": return { ...s, small: 0 };
    case "empty-big": return { ...s, big: 0 };
    case "pour-small-big": { const m = Math.min(s.small, BIG - s.big); return { small: s.small - m, big: s.big + m }; }
    case "pour-big-small": { const m = Math.min(s.big, SMALL - s.small); return { small: s.small + m, big: s.big - m }; }
  }
}

export const solved = (s: Jugs) => s.big === TARGET;
/** Fewest moves possible from empty jugs. */
export const OPTIMAL_MOVES = 6;
