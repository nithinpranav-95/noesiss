import { describe, expect, it } from "vitest";
import { authoredChoicesSchema, rigorousSteps, type ChoiceSet } from "@/lib/rigorous-content";
import { optionScore } from "@/lib/practice-rigor";
import type { Challenge } from "@/lib/practice-session";
import content from "@/lib/content/rigorous-options.json";

const steps: Challenge["steps"] = [0, 1, 2].map((i) => ({ stage: String(i), prompt: "Question", options: ["Old A", "Old B", "Old C"], answer: 1, explanation: "Verified evidence", technique: "Framing" }));
const sets: ChoiceSet[] = [0, 1, 2].map(() => ({ options: ["Best", "Partial", "Weak"], feedback: ["Evidence", "Gap", "Trap"] }));
describe("authored choice grading", () => {
  it("provides fifty complete scenarios with one best, partial and weak grade at each of 150 stages", () => {
    const data = authoredChoicesSchema.parse(content);
    expect(Object.keys(data)).toHaveLength(50);
    let count = 0;
    for (const [id, authored] of Object.entries(data)) {
      const graded = rigorousSteps(id, steps, authored);
      for (const step of graded) {
        expect(step.optionScores?.[step.answer]).toBe(5);
        expect([...(step.optionScores ?? [])].sort()).toEqual([1, 3, 5]);
        count++;
      }
    }
    expect(count).toBe(150);
  });
  it("preserves the strongest answer through varied positions and assigns 5, 3, 1", () => {
    const positions = new Set<number>();
    for (let i = 0; i < 50; i++) {
      const result = rigorousSteps(`case-${i}`, steps, sets);
      for (const step of result) {
        positions.add(step.answer);
        expect(step.options[step.answer]).toBe(sets[0]?.options[0]);
        expect(optionScore(step, step.answer)).toBe(5);
        expect([...(step.optionScores ?? [])].sort()).toEqual([1, 3, 5]);
      }
    }
    expect(positions.size).toBe(3);
  });
  it("keeps choice order stable when reopening a problem", () => {
    expect(rigorousSteps("pickup-counter", steps, sets)).toEqual(rigorousSteps("pickup-counter", steps, sets));
  });
  it("leaves new or unmatched library records intact", () => {
    expect(rigorousSteps("new-case", steps, undefined)).toBe(steps);
  });
  it("rejects incomplete authored sets before they can replace verified answers", () => {
    expect(authoredChoicesSchema.safeParse({ example: [{ options: ["A", "B"], feedback: ["x"] }] }).success).toBe(false);
  });
});