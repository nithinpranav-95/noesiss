import { describe, expect, it } from "vitest";
import { computeMastery, processDimensions, dailyWorkout, foundationGames } from "@/lib/reasoning-loop";
import type { SessionRecord } from "@/lib/progress-stats";

const s = (activity_type: string, score: number, techniques: string[]): SessionRecord => ({ created_at: "2026-01-01T00:00:00Z", score, techniques, pathway: "daily_drill", item_title: "x", activity_type });

describe("framework mastery", () => {
  it("a game alone is Experienced, a lab makes it Applied", () => {
    expect(computeMastery([s("game", 5, ["Inversion"])], ["Inversion"])[0]!.stage).toBe("Experienced");
    expect(computeMastery([s("problem_lab", 2, ["Inversion"])], ["Inversion"])[0]!.stage).toBe("Applied");
  });
  it("Mastered needs a game plus five labs averaging 4+", () => {
    const labs = Array.from({ length: 5 }, () => s("problem_lab", 4, ["Inversion"]));
    expect(computeMastery(labs, ["Inversion"])[0]!.stage).toBe("Practised");
    expect(computeMastery([...labs, s("game", 5, ["Inversion"])], ["Inversion"])[0]!.stage).toBe("Mastered");
  });
});

describe("process dimensions", () => {
  it("maps stages to structure, diagnosis, model selection and clarity from written answers only", () => {
    const d = processDimensions([{ score: 5 }, { score: 3, own: true }, { score: 1 }]);
    expect(d.map((x) => x.score)).toEqual([5, 3, 1, 3]);
    expect(processDimensions([{ score: 5 }])[3]!.score).toBeNull();
  });
});

it("daily workout rotates through every core game", () => {
  const ids = new Set([0, 1, 2].map((n) => dailyWorkout(new Date(2026, 0, 1 + n)).id));
  expect(ids.size).toBe(foundationGames.length);
});
