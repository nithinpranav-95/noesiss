import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const inputSchema = z.object({
  correct: z.number().int().min(0),
  total: z.number().int().positive(),
  techniques: z.array(z.string()).min(1),
  gradedAnswers: z.array(z.object({ stage: z.string().max(100), technique: z.string().max(200).nullable(), answer: z.string().max(6000), sound: z.boolean(), score: z.number().min(0).max(5) })).max(20).optional(),
});

export const getProblemLabLlmFeedbackServer = createServerFn({ method: "POST" })
  .inputValidator(inputSchema)
  .handler(async ({ data }) => {
    const { generateProblemLabLlmFeedback } = await import("./llm.server");
    return generateProblemLabLlmFeedback(data);
  });
export const generateProblemLabChallengeServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ avoidTitles: z.array(z.string()).max(50) }))
  .handler(async ({ data }) => {
    const { generateProblemLabChallenge } = await import("./llm.server");
    const challenge = await generateProblemLabChallenge(data);
    return challenge ? { challenge, error: null } : { challenge: null, error: "Couldn't create a new challenge right now." };
  });

const text = z.string().trim().min(1).max(4000);
export const critiqueApproachServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ scenario: text, approach: z.string().trim().min(10, "Write a little more about your approach.").max(4000) }))
  .handler(async ({ data }) => {
    const { critiqueApproach } = await import("./llm.server");
    const critique = await critiqueApproach(data);
    return critique ? { critique, error: null } : { critique: null, error: "Couldn't review your approach right now. Please try again." };
  });
export const reviewTwistServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ scenario: text, approach: text, twist: text, revision: z.string().trim().min(10).max(4000) }))
  .handler(async ({ data }) => {
    const { reviewTwistResponse } = await import("./llm.server");
    const review = await reviewTwistResponse(data);
    return review ? { review, error: null } : { review: null, error: "Couldn't review your revision right now. Please try again." };
  });

export const reviewStepAnswerServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ scenario: text, stage: text, prompt: text, technique: text, answer: z.string().trim().min(10, "Write a little more.").max(4000) }))
  .handler(async ({ data }) => {
    const { reviewStepAnswer } = await import("./llm.server");
    const review = await reviewStepAnswer(data);
    return review ? { review, error: null } : { review: null, error: "Couldn't review your answer right now. Please try again." };
  });

const libraryStep = z.object({ stage: z.string(), prompt: z.string(), technique: z.string(), options: z.array(z.string()).length(3), answer: z.number().int().min(0).max(2), explanation: z.string() });
async function readLibrary() {
  const { getExternalSupabase } = await import("@/integrations/external/client");
  const { problemMeta } = await import("./pathways");
  const { rigorousSteps, authoredChoicesSchema } = await import("./rigorous-content");
  const { default: content } = await import("./content/rigorous-options.json");
  const authored = authoredChoicesSchema.parse(content);
  const { data: rows, error } = await getExternalSupabase().from("problem_scenarios").select("id,title,scenario,steps,category,difficulty,recommended_framework_id");
  if (error || !rows) { console.error("problem library read failed", error?.message); return null; }
  return (rows as { id: string; title: string; scenario: string; steps: unknown; category: string | null; difficulty: string | null; recommended_framework_id: string | null }[])
    .flatMap((r) => { const s = z.array(libraryStep).length(3).safeParse(r.steps); return s.success ? [{ id: r.id, title: r.title, scenario: r.scenario, steps: rigorousSteps(r.id, s.data, authored[r.id]), meta: problemMeta(r) }] : []; });
}

const pathwayInput = z.enum(["consulting", "systems", "daily_drill"]).optional();
export const pickLibraryChallengeServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ avoidIds: z.array(z.string()).max(200), pathway: pathwayInput, weakFrameworks: z.array(z.string().max(100)).max(20).optional(), id: z.string().max(200).optional() }))
  .handler(async ({ data }) => {
    const library = await readLibrary();
    if (!library) return { challenge: null };
    if (data.id) return { challenge: library.find((p) => p.id === data.id) ?? null };
    const { recommendNext } = await import("./pathways");
    return { challenge: recommendNext(library, { pathway: data.pathway, seenIds: data.avoidIds, weakFrameworks: data.weakFrameworks }) };
  });

export const listLibraryServer = createServerFn({ method: "GET" })
  .handler(async () => {
    const library = await readLibrary();
    if (!library) return { problems: [], error: "The problem library is unavailable right now." };
    return { problems: library.map(({ id, title, meta }) => ({ id, title, meta })), error: null };
  });
