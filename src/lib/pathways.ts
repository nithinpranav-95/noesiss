export type Pathway = "consulting" | "systems" | "daily_drill";

export const pathways: { id: Pathway; label: string; description: string }[] = [
  { id: "daily_drill", label: "Daily drill", description: "Quick foundational problems for a 5–10 minute habit." },
  { id: "consulting", label: "Consulting cases", description: "Case-interview style profitability, market entry, M&A and pricing problems." },
  { id: "systems", label: "Systems thinking", description: "Advanced problems on feedback loops, constraints, uncertainty and trade-offs." },
];

export const isPathway = (v: unknown): v is Pathway => v === "consulting" || v === "systems" || v === "daily_drill";
export const pathwayLabel = (p: string) => pathways.find((x) => x.id === p)?.label ?? "Practice";

const SYSTEMS_FRAMEWORKS = new Set(["iceberg", "cynefin", "second-order", "theory-of-constraints", "hypothesis-driven", "scenario-planning", "triz"]);

export type ProblemMeta = {
  pathway: Pathway;
  difficulty: string;
  estimatedMinutes: number;
  frameworks: string[];
  problemType: string;
  tags: string[];
};

export type LibraryRow = { id: string; title: string; category: string | null; difficulty: string | null; recommended_framework_id: string | null };

/** Derives pathway and browsing metadata for a library problem from its stored fields. */
export function problemMeta(row: LibraryRow): ProblemMeta {
  const framework = row.recommended_framework_id ?? "";
  const pathway: Pathway = row.category === "consulting" ? "consulting" : SYSTEMS_FRAMEWORKS.has(framework) ? "systems" : "daily_drill";
  const difficulty = row.difficulty ?? "intermediate";
  const base = difficulty === "beginner" ? 5 : difficulty === "advanced" ? 12 : 8;
  return {
    pathway,
    difficulty,
    estimatedMinutes: pathway === "consulting" ? base + 5 : base,
    frameworks: framework ? [framework] : [],
    problemType: pathway === "consulting" ? "Case interview" : pathway === "systems" ? "Systems analysis" : "Quick drill",
    tags: [row.category, difficulty, framework].filter((t): t is string => !!t),
  };
}

/** Picks the next problem: same pathway, unseen first, preferring frameworks the learner is weak at. */
export function recommendNext<T extends { id: string; meta: ProblemMeta }>(library: T[], opts: { pathway?: Pathway | undefined; seenIds: string[]; weakFrameworks?: string[] | undefined; excludeId?: string | undefined; random?: () => number }): T | null {
  const random = opts.random ?? Math.random;
  const inPath = library.filter((p) => (!opts.pathway || p.meta.pathway === opts.pathway) && p.id !== opts.excludeId);
  const unseen = inPath.filter((p) => !opts.seenIds.includes(p.id));
  const pool = unseen.length ? unseen : inPath;
  const weak = pool.filter((p) => p.meta.frameworks.some((f) => opts.weakFrameworks?.includes(f)));
  const final = weak.length ? weak : pool;
  return final[Math.floor(random() * final.length)] ?? null;
}
