import { describe, expect, it } from "vitest";
import { remainingSuspects, verdict, weigh } from "@/lib/balance-game";

describe("balance scale puzzle", () => {
  it("tips toward the pan holding the heavier fake coin", () => {
    expect(weigh({ 0: "left", 1: "right" }, 0)).toBe("left-heavy");
    expect(weigh({ 0: "left", 1: "right" }, 1)).toBe("right-heavy");
    expect(weigh({ 0: "left", 1: "right" }, 5)).toBe("balanced");
  });
  it("splitting into thirds narrows nine coins to one in two weighings", () => {
    const h1 = { left: [0, 1, 2], right: [3, 4, 5], result: "balanced" as const };
    expect(remainingSuspects([h1])).toEqual([6, 7, 8]);
    const h2 = { left: [6], right: [7], result: "balanced" as const };
    expect(remainingSuspects([h1, h2])).toEqual([8]);
    expect(verdict([h1, h2], 8, 8)).toEqual({ correct: true, proven: true });
  });
  it("a lucky guess is correct but not proven", () => {
    expect(verdict([], 4, 4)).toEqual({ correct: true, proven: false });
  });
});
