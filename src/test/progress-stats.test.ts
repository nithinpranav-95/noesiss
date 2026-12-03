import { describe, expect, it } from "vitest";
import { computeDashboard, computeStreaks } from "@/lib/progress-stats";
import { problemMeta, recommendNext } from "@/lib/pathways";

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);

describe("streaks", () => {
  it("counts consecutive days ending today and keeps the longest run", () => {
    const r = computeStreaks([day(2026, 1, 1), day(2026, 1, 2), day(2026, 1, 3), day(2026, 1, 10), day(2026, 1, 11)], day(2026, 1, 11));
    expect(r).toEqual({ current: 2, longest: 3 });
  });
  it("resets the current streak after a missed day", () => {
    expect(computeStreaks([day(2026, 1, 1)], day(2026, 1, 3)).current).toBe(0);
  });
});

describe("dashboard", () => {
  it("averages scores, measures improvement and flags techniques under 3 as weak", () => {
    const s = (d: string, score: number, techniques: string[]) => ({ created_at: d, score, techniques, pathway: "daily_drill", item_title: "x", activity_type: "problem_lab" });
    const r = computeDashboard([s("2026-01-01T10:00:00Z", 2, ["Issue tree"]), s("2026-01-02T10:00:00Z", 4, ["Five Whys"])]);
    expect(r.total).toBe(2);
    expect(r.averageScore).toBe(3);
    expect(r.improvement).toBe(2);
    expect(r.weakSpots.map((w) => w.name)).toEqual(["Issue tree"]);
  });
});

describe("pathways", () => {
  it("maps consulting cases, advanced frameworks and other problems to pathways", () => {
    expect(problemMeta({ id: "a", title: "", category: "consulting", difficulty: "advanced", recommended_framework_id: "hypothesis-driven" }).pathway).toBe("consulting");
    expect(problemMeta({ id: "b", title: "", category: "design", difficulty: "advanced", recommended_framework_id: "triz" }).pathway).toBe("systems");
    expect(problemMeta({ id: "c", title: "", category: "team", difficulty: "beginner", recommended_framework_id: "five-whys" }).pathway).toBe("daily_drill");
  });
  it("recommends an unseen problem in the same pathway, preferring weak frameworks", () => {
    const mk = (id: string, pathway: "consulting" | "daily_drill", fw: string) => ({ id, meta: { pathway, difficulty: "beginner", estimatedMinutes: 5, frameworks: [fw], problemType: "", tags: [] } });
    const lib = [mk("seen", "daily_drill", "cer"), mk("other", "daily_drill", "inversion"), mk("weak", "daily_drill", "cer"), mk("case", "consulting", "cer")];
    expect(recommendNext(lib, { pathway: "daily_drill", seenIds: ["seen"], weakFrameworks: ["cer"] })?.id).toBe("weak");
  });
});

import { workoutProgress, lastSevenDays } from "@/lib/progress-stats";
describe("today's workout progress", () => {
  const today = new Date(2026, 11, 3, 12);
  const w = { id: "jugs", lab: { problemId: "cash-runway" } };
  const row = (activity_type: string, item_id: string, d = today) => ({ created_at: d.toISOString(), score: 4, techniques: [], pathway: "daily_drill", item_title: "", activity_type, item_id });
  it("game completes play and extract, lab completes apply", () => {
    expect(workoutProgress([row("game", "jugs")], w, today).done).toBe(2);
    expect(workoutProgress([row("game", "jugs"), row("problem_lab", "cash-runway")], w, today).done).toBe(3);
  });
  it("ignores other days and other items", () => {
    expect(workoutProgress([row("game", "jugs", new Date(2026, 11, 2, 12)), row("game", "balance")], w, today).done).toBe(0);
  });
  it("seven-day strip flags active days", () => {
    const days = lastSevenDays([row("game", "jugs")], today);
    expect(days).toHaveLength(7);
    expect(days[6]!.active).toBe(true);
    expect(days[0]!.active).toBe(false);
  });
});
