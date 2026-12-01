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

export type BalancePhase = "placing" | "deduction" | "complete";
export type BalanceGameState = {
  fake: number;
  placement: Placement;
  history: Weighing[];
  accused: number | null;
  phase: BalancePhase;
  animation: "idle" | "weighing";
};

export type BalanceGameAction =
  | { type: "cycle-coin"; coin: number }
  | { type: "place-coin"; coin: number; side: Pan | "table" }
  | { type: "weigh" }
  | { type: "finish-animation" }
  | { type: "accuse"; coin: number }
  | { type: "reset"; fake: number };

export function createBalanceGameState(fake: number): BalanceGameState {
  return { fake, placement: {}, history: [], accused: null, phase: "placing", animation: "idle" };
}

export function balanceGameReducer(state: BalanceGameState, action: BalanceGameAction): BalanceGameState {
  if (action.type === "reset") return createBalanceGameState(action.fake);
  if (action.type === "finish-animation") return { ...state, animation: "idle" };
  if (action.type === "cycle-coin" && state.phase === "placing" && state.animation === "idle") {
    const next = { ...state.placement };
    if (!next[action.coin]) next[action.coin] = "left";
    else if (next[action.coin] === "left") next[action.coin] = "right";
    else delete next[action.coin];
    return { ...state, placement: next };
  }
  if (action.type === "place-coin" && state.phase === "placing" && state.animation === "idle") {
    const next = { ...state.placement };
    if (action.side === "table") delete next[action.coin];
    else next[action.coin] = action.side;
    return { ...state, placement: next };
  }
  if (action.type === "weigh" && state.phase === "placing" && state.animation === "idle") {
    const left = Object.entries(state.placement).filter(([, side]) => side === "left").map(([coin]) => Number(coin));
    const right = Object.entries(state.placement).filter(([, side]) => side === "right").map(([coin]) => Number(coin));
    if (!left.length && !right.length) return state;
    const history = [...state.history, { left, right, result: weigh(state.placement, state.fake) }];
    return { ...state, placement: {}, history, phase: history.length >= BALANCE_WEIGHINGS ? "deduction" : "placing", animation: "weighing" };
  }
  if (action.type === "accuse" && state.phase === "deduction") return { ...state, accused: action.coin, phase: "complete" };
  return state;
}
