import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { crucibleStages } from "./ideas";

const learnerId = z.string().uuid();
const entry = z.object({ stage: z.string().max(60), question: z.string().max(600), answer: z.string().min(1).max(4000) });

export const listIdeasServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ learnerId }))
  .handler(async ({ data }) => (await import("./ideas.server")).listIdeas(data.learnerId));

export const createIdeaServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ learnerId, title: z.string().trim().min(1).max(160), body: z.string().max(4000), source: z.enum(["spark", "manual"]) }))
  .handler(async ({ data }) => (await import("./ideas.server")).createIdea(data));

export const updateCrucibleServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ learnerId, id: z.string().uuid(), crucible: z.array(entry).max(3), killed: z.boolean() }))
  .handler(async ({ data }) => (await import("./ideas.server")).updateCrucible(data));

export const sparkReplyServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ prompt: z.string().max(400), idea: z.string().trim().min(1).max(2000) }))
  .handler(async ({ data }) => {
    const { sparkReply } = await import("./llm.server");
    return { text: (await sparkReply(data)) ?? "That's a twist I didn't see coming. Now raise the stakes: what if you had to pull it off in total silence?" };
  });

export const crucibleQuestionServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ idea: z.string().max(4000), stageIndex: z.number().int().min(0).max(2), history: z.array(z.object({ question: z.string().max(600), answer: z.string().max(4000) })).max(3) }))
  .handler(async ({ data }) => {
    const stage = crucibleStages[data.stageIndex] ?? crucibleStages[0];
    const { crucibleQuestion } = await import("./llm.server");
    return { text: (await crucibleQuestion({ idea: data.idea, stage: stage.title, history: data.history })) ?? stage.fallback };
  });
