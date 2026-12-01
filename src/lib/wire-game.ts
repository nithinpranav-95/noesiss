export const WIRE_LENGTH = 100;
export const WIRE_MAX_PROBES = 7;
export type WireProbe = { position: number; intact: boolean };
export type WireState = { fault: number; probes: WireProbe[]; phase: "playing" | "won" | "lost" };
export type WireAction = { type: "probe"; position: number } | { type: "reset"; fault: number };

export function createWireState(fault: number): WireState { return { fault, probes: [], phase: "playing" }; }
export function wireReducer(state: WireState, action: WireAction): WireState {
  if (action.type === "reset") return createWireState(action.fault);
  if (state.phase !== "playing" || state.probes.some((probe) => probe.position === action.position)) return state;
  const probe = { position: action.position, intact: action.position < state.fault };
  const probes = [...state.probes, probe];
  return { ...state, probes, phase: action.position === state.fault ? "won" : probes.length >= WIRE_MAX_PROBES ? "lost" : "playing" };
}
export function remainingInterval(probes: WireProbe[]) {
  return probes.reduce((range, probe) => probe.intact ? { low: Math.max(range.low, probe.position + 1), high: range.high } : { low: range.low, high: Math.min(range.high, probe.position) }, { low: 0, high: WIRE_LENGTH });
}
