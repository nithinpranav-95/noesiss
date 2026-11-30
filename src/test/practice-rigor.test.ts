import { describe, expect, it } from "vitest";
import { optionScore, practiceScore, requiresWrittenAnswer } from "@/lib/practice-rigor";
import { emptyOpenPractice, readPracticeSession, savePracticeSession, type Challenge } from "@/lib/practice-session";

const challenge: Challenge = { id: "test", title: "Test", scenario: "A decision", steps: [{ stage: "Define", prompt: "Which framing?", options: ["Partial", "Best", "Weak"], answer: 1, technique: "Framing", explanation: "Compare alternatives", optionScores: [3, 5, 1] }] };
describe("rigorous practice", () => {
  it("awards best 5, partial 3 and weak 1", () => {
    const step = challenge.steps[0];
    if (!step) throw new Error("Missing step");
    expect(optionScore(step, 1)).toBe(5); expect(optionScore(step, 0)).toBe(3); expect(optionScore(step, 2)).toBe(1); expect(optionScore(step, 3)).toBe(0);
  });
  it("averages real grades once rather than doubling the final correct choice", () => {
    expect(practiceScore([5, 3, 1])).toBe(3); expect(practiceScore([5, 5, 5])).toBe(5); expect(practiceScore([2, 4, 3])).toBe(3); expect(practiceScore([])).toBe(0);
  });
  it("requires own words for intermediate and advanced problems, not beginner drills", () => {
    const meta = { pathway: "daily_drill" as const, estimatedMinutes: 8, frameworks: [], problemType: "Drill", tags: [] };
    expect(requiresWrittenAnswer({ ...challenge, meta: { ...meta, difficulty: "advanced" } })).toBe(true);
    expect(requiresWrittenAnswer({ ...challenge, meta: { ...meta, difficulty: "intermediate" } })).toBe(true);
    expect(requiresWrittenAnswer({ ...challenge, meta: { ...meta, difficulty: "beginner" } })).toBe(false);
  });
  it("restores grades and submitted answers after a reload", () => {
    const answer = { stage: "Define", technique: "Framing", answer: "Partial", sound: true, score: 3 };
    expect(savePracticeSession({ version: 1, challenges: [challenge], challengeIndex: 0, mode: "guided", stepIndex: 0, picked: 0, correct: 1, complete: false, feedback: null, open: { critique: emptyOpenPractice(), socratic: emptyOpenPractice() }, completedAnswers: [answer] })).toBe(true);
    expect(readPracticeSession()?.completedAnswers).toEqual([answer]);
    expect(readPracticeSession()?.challenges[0]?.steps[0]?.optionScores).toEqual([3, 5, 1]);
  });
});