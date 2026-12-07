import { z } from "zod";
import { generateResponse } from "@lovable.dev/ai-gateway";
import { practiceScore, REASONING_RUBRIC, type GradedAnswer } from "./practice-rigor";

export const ProblemLabLlmFeedbackSchema = z.object({
  score: z.number().min(1).max(5),
  strengths: z.array(z.string()).min(1).max(3),
  focusNext: z.string().min(1),
  nextPractice: z.string().min(1),
});
export type ProblemLabLlmFeedback = z.infer<typeof ProblemLabLlmFeedbackSchema>;

export const GeneratedChallengeSchema = z.object({
  title: z.string().min(1),
  scenario: z.string().min(1),
  steps: z.array(z.object({
    stage: z.enum(["Define", "Diagnose", "Decide"]),
    prompt: z.string().min(1),
    technique: z.string().min(1),
    options: z.array(z.string().min(1)).length(3),
    answer: z.number().int().min(0).max(2),
    explanation: z.string().min(1),
    optionScores: z.array(z.number().min(1).max(5)).length(3),
    optionFeedback: z.array(z.string().min(1)).length(3),
  }).refine((s) => s.optionScores[s.answer] === 5 && [...s.optionScores].sort().join(",") === "1,3,5")).length(3),
});
export type GeneratedChallenge = z.infer<typeof GeneratedChallengeSchema>;

type JsonSchema = Record<string, unknown>;
const str = { type: "string" };
const feedbackJsonSchema: JsonSchema = {
  type: "object", additionalProperties: false, required: ["score", "strengths", "focusNext", "nextPractice"],
  properties: { score: { type: "number" }, strengths: { type: "array", items: str }, focusNext: str, nextPractice: str },
};
const challengeJsonSchema: JsonSchema = {
  type: "object", additionalProperties: false, required: ["title", "scenario", "steps"],
  properties: {
    title: str, scenario: str,
    steps: { type: "array", items: {
      type: "object", additionalProperties: false,
      required: ["stage", "prompt", "technique", "options", "answer", "explanation", "optionScores", "optionFeedback"],
      properties: { stage: { type: "string", enum: ["Define", "Diagnose", "Decide"] }, prompt: str, technique: str, options: { type: "array", items: str }, answer: { type: "integer" }, explanation: str, optionScores: { type: "array", items: { type: "number" } }, optionFeedback: { type: "array", items: str } },
    } },
  },
};

/** Provider chain: Lovable AI first, then OpenAI (OPENAI_API_KEY), then null so callers use a local fallback. */
async function generateJson<T>(opts: { name: string; system: string; input: string; schema: JsonSchema; parse: (v: unknown) => T }): Promise<T | null> {
  try {
    const response = await generateResponse({
      model: "openai/gpt-6-astra",
      instructions: opts.system,
      input: [{ role: "user", content: `${opts.input}\nRespond with JSON.` }],
      text: { format: { type: "json_schema", name: opts.name, schema: opts.schema, strict: true } },
    });
    return opts.parse(JSON.parse(extractResponseText(response)));
  } catch (error) {
    console.error(`Lovable AI ${opts.name} failed, trying OpenAI`, error);
  }
  const key = process.env["OPENAI_API_KEY"];
  if (key) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: process.env["OPENAI_MODEL"] ?? "gpt-4o-mini",
          response_format: { type: "json_schema", json_schema: { name: opts.name, schema: opts.schema, strict: true } },
          messages: [{ role: "system", content: opts.system }, { role: "user", content: opts.input }],
        }),
      });
      if (!res.ok) throw new Error(`OpenAI request failed with ${res.status}`);
      const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      return opts.parse(JSON.parse(body.choices?.[0]?.message?.content ?? ""));
    } catch (error) {
      console.error(`OpenAI ${opts.name} failed, using local fallback`, error);
    }
  }
  return null;
}

function extractResponseText(response: unknown): string {
  const r = response as { output_text?: string; output?: { content?: { type?: string; text?: string }[] }[] };
  if (typeof r.output_text === "string" && r.output_text) return r.output_text;
  return (r.output ?? []).flatMap((o) => o.content ?? []).filter((c) => c.type === "output_text").map((c) => c.text ?? "").join("");
}

export async function generateProblemLabLlmFeedback(input: { correct: number; total: number; techniques: string[]; gradedAnswers?: GradedAnswer[] | undefined }): Promise<ProblemLabLlmFeedback> {
  const result = await generateJson({
    name: "problem_lab_feedback",
    system: `You are a rigorous practical problem-solving coach. Evaluate the submitted answers and their preassigned grades. Do not change those grades or infer mastery from selecting options. Give 1-3 concrete strengths and focus on the weakest actual answer. ${REASONING_RUBRIC}`,
    input: `The learner made ${input.correct} of ${input.total} sound decisions. Techniques practised: ${input.techniques.join(", ")}.\nSubmitted answers and grades: ${JSON.stringify(input.gradedAnswers ?? [])}`,
    schema: feedbackJsonSchema,
    parse: (v) => ProblemLabLlmFeedbackSchema.parse(v),
  });
  const feedback = result ?? fallbackFeedback(input);
  return { ...feedback, score: input.gradedAnswers?.length ? practiceScore(input.gradedAnswers.map((a) => a.score)) : feedback.score };
}

export async function generateProblemLabChallenge(input: { avoidTitles: string[] }): Promise<GeneratedChallenge | null> {
  return generateJson({
    name: "problem_lab_challenge",
    system: "You write challenging realistic problem-solving exercises. Include competing explanations and a meaningful constraint in a 2-3 sentence scenario. Exactly 3 steps: Define, Diagnose, Decide. Each step has a question, named technique, 3 professional choices of similar length (12-22 words, no length cue), the best index (vary position), an explanation, optionScores and optionFeedback arrays aligned to options. Best earns 5, a useful but incomplete approach 3, a plausible weak approach 1; each score occurs once. Distractors should involve proxy metrics, confounded evidence, premature scaling or a tempting trade-off, never cartoon incompetence. optionFeedback explains specifically what each choice addresses and misses. No debate topics. Never use wrong-choice wording that admits its flaw.",
    input: `Create one new challenge. Avoid these existing titles: ${input.avoidTitles.join("; ") || "none"}.`,
    schema: challengeJsonSchema,
    parse: (v) => GeneratedChallengeSchema.parse(v),
  });
}

function fallbackFeedback(input: { correct: number; total: number; techniques: string[]; gradedAnswers?: GradedAnswer[] | undefined }): ProblemLabLlmFeedback {
  const score = input.gradedAnswers?.length ? practiceScore(input.gradedAnswers.map((a) => a.score)) : Math.max(1, Math.round((input.correct / Math.max(input.total, 1)) * 5 * 10) / 10);
  return {
    score,
    strengths: input.correct > 0 ? [`You made ${input.correct} evidence-based choice${input.correct === 1 ? "" : "s"}.`, `You practised ${input.techniques.join(", ")}.`] : ["You completed the exercise and exposed where the reasoning needs more practice."],
    focusNext: score >= 4 ? "Make your assumptions explicit before choosing a solution." : "Define the problem in observable terms before proposing a solution.",
    nextPractice: score >= 4 ? "Try the Issue Tree lesson and test your branches with evidence." : "Repeat this challenge, then write down what would change your mind.",
  };
}

export const ApproachCritiqueSchema = z.object({
  score: z.number().min(1).max(5),
  strengths: z.array(z.string()).min(1).max(3),
  blindSpots: z.array(z.string()).min(1).max(3),
  technique: z.string().min(1),
  techniqueWalkthrough: z.array(z.string()).min(2).max(5),
  betterFirstMove: z.string().min(1),
  twist: z.string().min(1),
});
export type ApproachCritique = z.infer<typeof ApproachCritiqueSchema>;
const critiqueJsonSchema: JsonSchema = {
  type: "object", additionalProperties: false,
  required: ["score", "strengths", "blindSpots", "technique", "techniqueWalkthrough", "betterFirstMove", "twist"],
  properties: { score: { type: "number" }, strengths: { type: "array", items: str }, blindSpots: { type: "array", items: str }, technique: str, techniqueWalkthrough: { type: "array", items: str }, betterFirstMove: str, twist: str },
};

export const TwistReviewSchema = z.object({
  adaptabilityScore: z.number().min(1).max(5),
  whatImproved: z.string().min(1),
  stillMissing: z.string().min(1),
  keyLesson: z.string().min(1),
});
export type TwistReview = z.infer<typeof TwistReviewSchema>;
const twistJsonSchema: JsonSchema = {
  type: "object", additionalProperties: false, required: ["adaptabilityScore", "whatImproved", "stillMissing", "keyLesson"],
  properties: { adaptabilityScore: { type: "number" }, whatImproved: str, stillMissing: str, keyLesson: str },
};

export async function critiqueApproach(input: { scenario: string; approach: string }): Promise<ApproachCritique | null> {
  return generateJson({
    name: "approach_critique",
    system: `You are a demanding but kind problem-solving coach. ${REASONING_RUBRIC} strengths: 1-3 specific things done well. blindSpots: 1-3 concrete gaps. technique: the single most useful named framework including advanced systems frameworks when relevant. techniqueWalkthrough: 2-5 short steps applying it to THIS scenario. betterFirstMove: one concrete sentence. twist: one clearly hypothetical new fact that challenges their reasoning, ending with a question. Never write debate content.`,
    input: `Scenario: ${input.scenario}\n\nLearner's approach:\n${input.approach}`,
    schema: critiqueJsonSchema,
    parse: (v) => ApproachCritiqueSchema.parse(v),
  });
}

export async function reviewTwistResponse(input: { scenario: string; approach: string; twist: string; revision: string }): Promise<TwistReview | null> {
  return generateJson({
    name: "twist_review",
    system: `You are a demanding problem-solving coach. ${REASONING_RUBRIC} Judge whether the revised plan actually responds to the twist, abandons contradicted assumptions and specifies a new test. Repeating the first plan is not adaptation. adaptabilityScore 1-5. whatImproved, stillMissing, keyLesson: one or two concrete sentences each.`,
    input: `Scenario: ${input.scenario}\n\nFirst approach:\n${input.approach}\n\nTwist: ${input.twist}\n\nRevised approach:\n${input.revision}`,
    schema: twistJsonSchema,
    parse: (v) => TwistReviewSchema.parse(v),
  });
}

export const StepReviewSchema = z.object({
  score: z.number().min(1).max(5),
  strength: z.string().min(1),
  blindSpot: z.string().min(1),
  techniqueTip: z.string().min(1),
});
export type StepReview = z.infer<typeof StepReviewSchema>;
const stepReviewJsonSchema: JsonSchema = {
  type: "object", additionalProperties: false, required: ["score", "strength", "blindSpot", "techniqueTip"],
  properties: { score: { type: "number" }, strength: str, blindSpot: str, techniqueTip: str },
};

export async function reviewStepAnswer(input: { scenario: string; stage: string; prompt: string; technique: string; answer: string }): Promise<StepReview | null> {
  return generateJson({
    name: "step_review",
    system: `You are a kind but rigorous problem-solving coach. ${REASONING_RUBRIC} Judge the actual answer against this stage's question and technique; assess the stage only, not later steps. 3+ means sound reasoning. strength: one specific thing done well. blindSpot: one concrete gap. techniqueTip: one sentence applying the framework to this scenario.`,
    input: `Scenario: ${input.scenario}\nStage: ${input.stage}\nQuestion: ${input.prompt}\nTechnique: ${input.technique}\n\nLearner's answer:\n${input.answer}`,
    schema: stepReviewJsonSchema,
    parse: (v) => StepReviewSchema.parse(v),
  });
}

const textOnlySchema: JsonSchema = { type: "object", additionalProperties: false, required: ["text"], properties: { text: str } };
const textOnly = (v: unknown) => z.object({ text: z.string().min(1) }).parse(v).text;

/** Playful sparring: validate one angle, then add one lateral constraint. Never rewrites the idea. */
export async function sparkReply(input: { prompt: string; idea: string }): Promise<string | null> {
  return generateJson({
    name: "spark_reply",
    system: "You are a playful, sharp-witted creative sparring partner in a daily 5-minute creative thinking app for everyday people. Never rewrite, fix or generate new ideas for the user. First, in one short sentence, name the most original, funny or unexpected angle in their answer, specifically. Then add one surprising what-if constraint or twist question that forces one more leap of lateral thinking. Under 50 words total. Warm, curious, slightly mischievous, zero corporate jargon, no bullet points.",
    input: `Daily prompt: ${input.prompt}\nUser's raw idea: ${input.idea}`,
    schema: textOnlySchema,
    parse: textOnly,
  });
}

/** Stress-test interrogator: asks one sharp question for a stage, never supplies answers. */
export async function crucibleQuestion(input: { idea: string; stage: string; history: { question: string; answer: string }[] }): Promise<string | null> {
  return generateJson({
    name: "crucible_question",
    system: "You stress-test a person's real idea. Ask exactly one sharp, specific question for the named stage, grounded in the details of their idea and earlier answers. Never propose solutions, never write copy, never praise. One or two sentences.",
    input: `Stage: ${input.stage}\nIdea: ${input.idea}\nEarlier: ${input.history.map((h) => `Q: ${h.question} A: ${h.answer}`).join(" | ") || "none"}`,
    schema: textOnlySchema,
    parse: textOnly,
  });
}
