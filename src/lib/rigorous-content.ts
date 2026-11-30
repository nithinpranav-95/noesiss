import { z } from "zod";
import type { Challenge } from "./practice-session";

const choiceSetSchema = z.object({ options: z.array(z.string().min(1)).length(3), feedback: z.array(z.string().min(1)).length(3) });
export const authoredChoicesSchema = z.record(z.string(), z.array(choiceSetSchema).length(3));
export type ChoiceSet = z.infer<typeof choiceSetSchema>;

const permutations = [[0, 1, 2], [1, 0, 2], [2, 1, 0], [0, 2, 1], [1, 2, 0], [2, 0, 1]];

/** Authored sets are best / useful-but-incomplete / weak. Vary positions, not verified meaning. */
export function rigorousSteps(id: string, steps: Challenge["steps"], authored: ChoiceSet[] | undefined): Challenge["steps"] {
  if (!authored || authored.length !== steps.length) return steps;
  return steps.map((step, i) => {
    const set = authored[i];
    if (!set) return step;
    const hash = Array.from(`${id}:${i}`).reduce((value, char) => (Math.imul(value, 31) + char.charCodeAt(0)) >>> 0, 7);
    const order = permutations[hash % permutations.length] ?? [0, 1, 2];
    return { ...step, options: order.map((n) => set.options[n] ?? ""), answer: order.indexOf(0), optionScores: order.map((n) => [5, 3, 1][n] ?? 1), optionFeedback: order.map((n) => set.feedback[n] ?? step.explanation) };
  });
}