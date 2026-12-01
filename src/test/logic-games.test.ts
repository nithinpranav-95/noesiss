import { describe, expect, it } from "vitest";
import { applyJug, solved, type JugAction } from "@/lib/jugs-game";
import { hostOpens, simulate, switchTarget } from "@/lib/monty-hall";

describe("water jugs", () => {
  it("pouring stops when the receiving jug is full", () => {
    expect(applyJug({ small: 0, big: 5 }, "pour-big-small")).toEqual({ small: 3, big: 2 });
  });
  it("six moves measure exactly 4 litres", () => {
    const moves: JugAction[] = ["fill-big", "pour-big-small", "empty-small", "pour-big-small", "fill-big", "pour-big-small"];
    const end = moves.reduce(applyJug, { small: 0, big: 0 });
    expect(solved(end)).toBe(true);
  });
});

describe("monty hall", () => {
  it("host never opens the pick or the car", () => {
    expect(hostOpens(0, 1)).toBe(2);
  });
  it("switching takes the remaining closed door", () => {
    expect(switchTarget(0, 2)).toBe(1);
  });
  it("switching wins about two thirds of the time", () => {
    const { stayWins, switchWins } = simulate(6000);
    expect(switchWins / 6000).toBeGreaterThan(0.6);
    expect(stayWins / 6000).toBeLessThan(0.4);
  });
});
