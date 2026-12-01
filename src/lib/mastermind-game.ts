export const MASTERMIND_COLORS = ["red", "blue", "green", "yellow", "purple", "orange"] as const;
export const MASTERMIND_SLOTS = 4;
export const MASTERMIND_MAX_GUESSES = 8;
export type MastermindColor = (typeof MASTERMIND_COLORS)[number];
export type MastermindFeedback = { black: number; white: number };
export type MastermindGuess = { code: MastermindColor[]; feedback: MastermindFeedback };
export type MastermindState = { secret: MastermindColor[]; current: MastermindColor[]; guesses: MastermindGuess[]; phase: "playing" | "confirming" | "won" | "lost" };
export type MastermindAction =
  | { type: "pick"; color: MastermindColor }
  | { type: "undo" }
  | { type: "confirm-loss" }
  | { type: "submit" }
  | { type: "reset"; secret: MastermindColor[] };

export function scoreGuess(secret: MastermindColor[], guess: MastermindColor[]): MastermindFeedback {
  let black = 0;
  const secretRest: MastermindColor[] = [];
  const guessRest: MastermindColor[] = [];
  for (let i = 0; i < MASTERMIND_SLOTS; i += 1) {
    if (secret[i] === guess[i]) black += 1;
    else { secretRest.push(secret[i]!); guessRest.push(guess[i]!); }
  }
  const white = guessRest.reduce((count, color) => {
    const index = secretRest.indexOf(color);
    if (index < 0) return count;
    secretRest.splice(index, 1);
    return count + 1;
  }, 0);
  return { black, white };
}

export function allCodes(): MastermindColor[][] {
  const codes: MastermindColor[][] = [];
  const build = (code: MastermindColor[]) => {
    if (code.length === MASTERMIND_SLOTS) { codes.push(code); return; }
    for (const color of MASTERMIND_COLORS) build([...code, color]);
  };
  build([]);
  return codes;
}

export function remainingCodes(guesses: MastermindGuess[]): number {
  return allCodes().filter((candidate) => guesses.every((guess) => {
    const result = scoreGuess(candidate, guess.code);
    return result.black === guess.feedback.black && result.white === guess.feedback.white;
  })).length;
}

export function createMastermindState(secret: MastermindColor[]): MastermindState {
  return { secret, current: [], guesses: [], phase: "playing" };
}

export function mastermindReducer(state: MastermindState, action: MastermindAction): MastermindState {
  if (action.type === "reset") return createMastermindState(action.secret);
  if (action.type === "confirm-loss" && state.phase === "confirming") return { ...state, phase: "lost" };
  if (state.phase !== "playing") return state;
  if (action.type === "pick" && state.current.length < MASTERMIND_SLOTS) return { ...state, current: [...state.current, action.color] };
  if (action.type === "undo") return { ...state, current: state.current.slice(0, -1) };
  if (action.type === "submit" && state.current.length === MASTERMIND_SLOTS) {
    const feedback = scoreGuess(state.secret, state.current);
    const guesses = [...state.guesses, { code: state.current, feedback }];
    return { ...state, current: [], guesses, phase: feedback.black === MASTERMIND_SLOTS ? "won" : guesses.length >= MASTERMIND_MAX_GUESSES ? "confirming" : "playing" };
  }
  return state;
}
