import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const inputSchema = z.object({
  correct: z.number().int().min(0),
  total: z.number().int().positive(),
  techniques: z.array(z.string()).min(1),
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
export const pickLibraryChallengeServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ avoidIds: z.array(z.string()).max(200) }))
  .handler(async ({ data }) => {
    const { getExternalSupabase } = await import("@/integrations/external/client");
    const { data: rows, error } = await getExternalSupabase().from("problem_scenarios").select("id,title,scenario,steps");
    if (error || !rows) { console.error("problem library read failed", error?.message); return { challenge: null }; }
    const valid = (rows as { id: string; title: string; scenario: string; steps: unknown }[])
      .flatMap((r) => { const s = z.array(libraryStep).length(3).safeParse(r.steps); return s.success ? [{ id: r.id, title: r.title, scenario: r.scenario, steps: s.data }] : []; });
    const unseen = valid.filter((r) => !data.avoidIds.includes(r.id));
    const pool = unseen.length ? unseen : valid;
    return { challenge: pool[Math.floor(Math.random() * pool.length)] ?? null };
  });
