export const BALANCE_COIN_COUNT = 9;
export const BALANCE_WEIGHINGS = 2;

export type Pan = "left" | "right";
export type Placement = Record<number, Pan>;
export type WeighResult = "left-heavy" | "right-heavy" | "balanced";

/** One coin (the fake) is heavier; every real coin weighs the same. */
export function weigh(placement: Placement, fake: number): WeighResult {
  const coins = Object.entries(placement);
  const left = coins.filter(([, p]) => p === "left").map(([c]) => Number(c));
  const right = coins.filter(([, p]) => p === "right").map(([c]) => Number(c));
  const lw = left.length + (left.includes(fake) ? 1 : 0);
  const rw = right.length + (right.includes(fake) ? 1 : 0);
  if (lw === rw) return "balanced";
  return lw > rw ? "left-heavy" : "right-heavy";
}

export type Weighing = { left: number[]; right: number[]; result: WeighResult };

/** Coins still able to be the fake given every weighing so far. */
export function remainingSuspects(history: Weighing[], count = BALANCE_COIN_COUNT): number[] {
  const all = Array.from({ length: count }, (_, i) => i);
  return all.filter((c) =>
    history.every((w) => {
      const placement: Placement = {};
      w.left.forEach((x) => (placement[x] = "left"));
      w.right.forEach((x) => (placement[x] = "right"));
      return weigh(placement, c) === w.result;
    }),
  );
}

/** Proven: the accusation is right and the evidence leaves no other suspect. */
export function verdict(history: Weighing[], accused: number, fake: number) {
  const suspects = remainingSuspects(history);
  return { correct: accused === fake, proven: accused === fake && suspects.length === 1 };
}
