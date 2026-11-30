import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const learnerId = z.string().uuid();
const saveSchema = z.object({
  learnerId,
  activityType: z.enum(["problem_lab", "game"]),
  itemId: z.string().min(1).max(200),
  itemTitle: z.string().max(300),
  pathway: z.string().max(40),
  mode: z.string().max(40).nullable(),
  answers: z.array(z.object({ stage: z.string().max(100), technique: z.string().max(200).nullable(), answer: z.string().max(6000), sound: z.boolean(), score: z.number().min(0).max(5).optional() })).max(20),
  score: z.number().min(0).max(5),
  techniques: z.array(z.string().max(200)).max(20),
  durationSeconds: z.number().int().min(0).max(86400),
  feedback: z.unknown(),
  breakdown: z.object({ clarity: z.number().min(0).max(5), logic: z.number().min(0).max(5), evidence: z.number().min(0).max(5), adaptability: z.number().min(0).max(5) }).partial().optional(),
});

export const saveSessionServer = createServerFn({ method: "POST" })
  .inputValidator(saveSchema)
  .handler(async ({ data }) => {
    const { saveSession } = await import("./progress.server");
    return saveSession(data);
  });

export const getProgressServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ learnerId }))
  .handler(async ({ data }) => {
    const { listSessions } = await import("./progress.server");
    return listSessions(data.learnerId);
  });
