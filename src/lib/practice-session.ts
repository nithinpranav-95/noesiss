import { z } from "zod";

const stepSchema = z.object({
  stage: z.string(), prompt: z.string(), options: z.array(z.string()).min(1),
  answer: z.number().int().nonnegative(), explanation: z.string(), technique: z.string(),
  optionScores: z.array(z.number().min(1).max(5)).optional(),
  optionFeedback: z.array(z.string()).optional(),
}).refine((step) => step.answer < step.options.length && (!step.optionScores || step.optionScores.length === step.options.length) && (!step.optionFeedback || step.optionFeedback.length === step.options.length));
const metaSchema = z.object({ pathway: z.enum(["consulting", "systems", "daily_drill"]), difficulty: z.string(), estimatedMinutes: z.number(), frameworks: z.array(z.string()), problemType: z.string(), tags: z.array(z.string()) });
const challengeSchema = z.object({ id: z.string(), title: z.string(), scenario: z.string(), steps: z.array(stepSchema).min(1), meta: metaSchema.optional() });
const feedbackSchema = z.object({ score: z.number(), strengths: z.array(z.string()), focusNext: z.string(), nextPractice: z.string() });
const critiqueSchema = z.object({
  score: z.number(), strengths: z.array(z.string()), blindSpots: z.array(z.string()),
  technique: z.string(), techniqueWalkthrough: z.array(z.string()), betterFirstMove: z.string(), twist: z.string(),
});
const reviewSchema = z.object({ adaptabilityScore: z.number(), whatImproved: z.string(), stillMissing: z.string(), keyLesson: z.string() });
const stepReviewSchema = z.object({ score: z.number(), strength: z.string(), blindSpot: z.string(), techniqueTip: z.string() });
const ownSchema = z.object({ writing: z.boolean(), text: z.string(), review: stepReviewSchema.nullable() });
const openSchema = z.object({ approach: z.string(), revision: z.string(), critique: critiqueSchema.nullable(), review: reviewSchema.nullable() });
const sessionSchema = z.object({
  version: z.literal(1), challenges: z.array(challengeSchema).min(1), challengeIndex: z.number().int().nonnegative(),
  mode: z.enum(["guided", "critique", "socratic"]), stepIndex: z.number().int().nonnegative(),
  picked: z.number().int().nonnegative().nullable(), correct: z.number().int().nonnegative(),
  complete: z.boolean(), feedback: feedbackSchema.nullable(),
  open: z.object({ critique: openSchema, socratic: openSchema }),
  own: ownSchema.optional(),
  completedAnswers: z.array(z.object({ stage: z.string(), technique: z.string().nullable(), answer: z.string(), sound: z.boolean(), score: z.number().min(0).max(5) })).max(20).optional(),
}).refine((session) => {
  const step = session.challenges[session.challengeIndex]?.steps[session.stepIndex];
  return !!step && (session.picked === null || session.picked < step.options.length);
});

export type PracticeSession = z.infer<typeof sessionSchema>;
export type OpenPracticeState = z.infer<typeof openSchema>;
export type PracticeMode = PracticeSession["mode"];
export type Challenge = z.infer<typeof challengeSchema>;
export type OwnAnswer = z.infer<typeof ownSchema>;
export const emptyOwnAnswer = (): OwnAnswer => ({ writing: false, text: "", review: null });
export const emptyOpenPractice = (): OpenPracticeState => ({ approach: "", revision: "", critique: null, review: null });
export const PRACTICE_SESSION_KEY = "noesis.practice-session.v1";

export function readPracticeSession(): PracticeSession | null {
  try {
    const raw = localStorage.getItem(PRACTICE_SESSION_KEY);
    if (!raw) return null;
    const parsed = sessionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}

export function savePracticeSession(session: PracticeSession): boolean {
  try {
    const parsed = sessionSchema.safeParse(session);
    if (!parsed.success) return false;
    localStorage.setItem(PRACTICE_SESSION_KEY, JSON.stringify(parsed.data));
    return true;
  } catch { return false; }
}