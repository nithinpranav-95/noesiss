import type { SessionRecord } from "./progress-stats";

export type FoundationGameId = "balance" | "jugs" | "monty-hall";

export type Bridge = {
  happened: string;
  model: { name: string; summary: string };
  power: string;
  mapping: { domain: string; example: string }[];
  tomorrow: string;
};

export type FoundationGame = {
  id: FoundationGameId;
  to: "/games/balance" | "/games/jugs" | "/games/monty-hall";
  title: string;
  muscle: string;
  /** Technique names saved with the game session; also the mastery keys. */
  techniques: string[];
  lab: { problemId: string; title: string; technique: string };
  bridge: Bridge;
};

export const foundationGames: FoundationGame[] = [
  {
    id: "balance", to: "/games/balance", title: "Counterfeit coin", muscle: "Efficient diagnosis",
    techniques: ["Ternary search", "Hypothesis-driven problem solving"],
    lab: { problemId: "support-load", title: "The rising support load", technique: "Issue tree" },
    bridge: {
      happened: "You had nine suspects and two tests. The instinct is to weigh one coin against another and hope. The efficient move was to design each weighing so that every possible outcome — left, right or level — eliminated the same share of suspects. You were not looking for the coin; you were designing tests.",
      model: { name: "Ternary search & information gain", summary: "A test with k outcomes can at best divide the possibilities into k equal groups. A balance has three outcomes, so n weighings can separate 3ⁿ cases: 9 → 3 → 1." },
      power: "It converts a search into a budget. Before running any check you can ask how many possibilities each outcome would leave, and refuse tests whose outcomes you could already predict. Tests with a near-certain answer feel productive and teach you almost nothing.",
      mapping: [
        { domain: "Engineering", example: "Bisecting a broken release with git bisect, or splitting a failing pipeline at stage boundaries rather than reading logs from the top." },
        { domain: "Clinical", example: "Ordering the test whose result most changes the differential, not the one that confirms the leading guess." },
        { domain: "Executive", example: "Diagnosing a revenue drop by first splitting it into price, volume and mix — a check where each branch would point somewhere different." },
      ],
      tomorrow: "Before your next investigation, write down every check you plan to run and, next to each, what you would do differently for each possible result. Drop any check where the answer would not change your next step.",
    },
  },
  {
    id: "jugs", to: "/games/jugs", title: "Water jugs", muscle: "Working backwards",
    techniques: ["Inversion", "State-space search"],
    lab: { problemId: "cash-runway", title: "Protecting cash runway", technique: "Inversion" },
    bridge: {
      happened: "Pouring forward produces a maze of states that mostly lead nowhere. The puzzle opens when you stop asking 'what can I do next?' and ask 'what state must exist one step before the goal?' Four litres in the big jug is five minus one — so the real problem is isolating one litre.",
      model: { name: "Inversion & state-space search", summary: "Every configuration is a state and every move an edge. Searching backwards from the goal often reaches a known state in far fewer steps than searching forwards from the start." },
      power: "Forward planning multiplies options; backward planning prunes them. Defining the penultimate state turns a vague ambition into a precise, checkable sub-goal, and exposes the one constraint that actually binds.",
      mapping: [
        { domain: "Product", example: "Writing the launch-day press release first, then listing what must be true the week before, the month before." },
        { domain: "Engineering", example: "Designing a migration from the target schema back to today, so every intermediate state is deployable." },
        { domain: "Executive", example: "Pre-mortems: assume the initiative failed in a year and trace which state it would have had to pass through." },
      ],
      tomorrow: "Pick one goal on your list. Write the state that must exist the day before it is done, then the state before that. Start work on the earliest one you cannot yet tick.",
    },
  },
  {
    id: "monty-hall", to: "/games/monty-hall", title: "Three doors", muscle: "Updating on evidence",
    techniques: ["Bayesian updating", "Claim–Evidence–Reasoning"],
    lab: { problemId: "discount-growth", title: "Do discounts drive growth?", technique: "Claim–Evidence–Reasoning" },
    bridge: {
      happened: "Your first pick had a one-in-three chance and nothing the host did could change that. But the host's choice was not random: he knew where the car was and was forbidden to reveal it. That constraint pushed the remaining two-thirds onto the single door he left closed. Intuition said 50/50 because it ignored how the evidence was generated.",
      model: { name: "Bayesian updating", summary: "Posterior odds = prior odds × likelihood ratio. What matters is not only what you observed, but how likely that observation was under each hypothesis." },
      power: "It separates evidence from its source. The same fact can be strong, weak or worthless depending on the process that produced it. Asking 'how likely would I see this if I were wrong?' protects you from anchoring on first guesses and from evidence that was filtered before it reached you.",
      mapping: [
        { domain: "Clinical", example: "A positive result for a rare condition: with a low base rate, most positives can still be false, so the prior must enter the judgement." },
        { domain: "Product", example: "A feature request repeated by the five loudest customers is filtered evidence; weigh it by how those voices were selected." },
        { domain: "Executive", example: "When an informed party narrows the options — a regulator, a board member — treat what they did not rule out as information." },
      ],
      tomorrow: "Next time evidence changes your mind, write two numbers: how likely you would see it if you were right, and if you were wrong. If they are close, the evidence should barely move you.",
    },
  },
];

export const findFoundationGame = (id: FoundationGameId) => foundationGames.find((g) => g.id === id)!;

/** Daily workout rotates through the three foundation games by calendar day. */
export function dailyWorkout(today = new Date()): FoundationGame {
  const day = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86_400_000);
  return foundationGames[day % foundationGames.length]!;
}

export type ProcessDimension = { name: string; score: number | null; criterion: string };

export const PROCESS_CRITERIA = [
  { name: "Structure", criterion: "The problem is framed before it is solved: scope, success measure and a MECE breakdown." },
  { name: "Diagnosis depth", criterion: "Causes are tested with evidence that could prove you wrong, not just named." },
  { name: "Model selection", criterion: "The chosen technique and decision fit the problem's type, constraints and trade-offs." },
  { name: "Clarity of thinking", criterion: "Your own words state the claim, the evidence and why it follows — without filler." },
] as const;

/** Maps Define/Diagnose/Decide stage grades to process dimensions; Clarity comes from written answers only. */
export function processDimensions(answers: { score: number; own?: boolean }[]): ProcessDimension[] {
  const at = (i: number) => answers[i]?.score ?? null;
  const written = answers.filter((a) => a.own).map((a) => a.score);
  const clarity = written.length ? Math.round((written.reduce((s, x) => s + x, 0) / written.length) * 10) / 10 : null;
  const scores = [at(0), at(1), at(2), clarity];
  return PROCESS_CRITERIA.map((c, i) => ({ ...c, score: scores[i] ?? null }));
}

export type MasteryStage = "Not started" | "Experienced" | "Applied" | "Practised" | "Mastered";
export type MasteryRow = { name: string; games: number; labs: number; labAverage: number | null; stage: MasteryStage; level: number };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/** Mastery needs both: a game builds intuition, labs prove transfer. */
export function computeMastery(sessions: SessionRecord[], models: string[]): MasteryRow[] {
  return models.map((name) => {
    const mine = sessions.filter((s) => s.techniques.some((t) => norm(t) === norm(name)));
    const games = mine.filter((s) => s.activity_type === "game").length;
    const labScores = mine.filter((s) => s.activity_type !== "game").map((s) => s.score);
    const labs = labScores.length;
    const labAverage = labs ? Math.round((labScores.reduce((a, b) => a + b, 0) / labs) * 10) / 10 : null;
    let stage: MasteryStage = "Not started";
    if (games || labs) stage = labs ? "Applied" : "Experienced";
    if (labs >= 3 && (labAverage ?? 0) >= 3.5) stage = "Practised";
    if (stage === "Practised" && games > 0 && labs >= 5 && (labAverage ?? 0) >= 4) stage = "Mastered";
    const level = { "Not started": 0, Experienced: 1, Applied: 2, Practised: 4, Mastered: 5 }[stage];
    return { name, games, labs, labAverage, stage, level };
  });
}

/** One library problem per framework, so a technique card can open a matching lab. */
export const labForFramework: Record<string, string> = {
  "five-whys": "subscription-renewal", "issue-tree": "support-load", "first-principles": "sales-demo", "decision-matrix": "logistics-partner",
  inversion: "cash-runway", cer: "discount-growth", iceberg: "warehouse-stockouts", cynefin: "viral-outrage", "second-order": "free-delivery",
  "theory-of-constraints": "onboarding-logjam", "hypothesis-driven": "saas-churn-spike", "scenario-planning": "autonomous-delivery", triz: "hot-coffee-cup",
};

export const gamesForTechnique = (name: string) => foundationGames.filter((g) => g.techniques.some((t) => norm(t) === norm(name)));

/** Models tracked on Progress: the game-native models plus the technique library. */
export const masteryModels = (frameworkNames: string[]) => [...new Set(["Ternary search", "Bayesian updating", ...frameworkNames])];
