export type SchematicKind = "pipeline" | "funnel" | "issue-tree" | "causal-loop" | "trade-off";

export type ScenarioSchematic = {
  kind: SchematicKind;
  title: string;
  facts: string[];
};

export const schematicLabels: Record<SchematicKind, string> = {
  pipeline: "Process flow",
  funnel: "Journey & drop-off",
  "issue-tree": "Issue tree",
  "causal-loop": "Relationships to test",
  "trade-off": "Decision balance",
};

export function scenarioFacts(scenario: string): string[] {
  return scenario.split(/(?<=[.!?])\s+(?=[A-Z])|,\s+(?:but|yet)\s+/u).map((s) => s.trim()).filter(Boolean);
}

export function factMeasure(fact: string): string | null {
  return fact.match(/(?:[$€£]\s*)?\d+(?:[.,]\d+)*(?:\s*(?:%|M\b|million\b|minutes\b|hours\b|weeks\b|months\b|years\b))?/)?.[0] ?? null;
}

const frameworkKinds: Record<string, SchematicKind> = {
  "theory-of-constraints": "pipeline",
  "scenario-planning": "trade-off",
  "decision-matrix": "trade-off",
  "second-order": "causal-loop",
  "issue-tree": "issue-tree",
  "hypothesis-driven": "issue-tree",
};

/** Selects a visual grammar without interpreting the answer or adding case facts. */
export function schematicKind(scenario: string, frameworks: string[] = []): SchematicKind {
  for (const framework of frameworks) {
    const kind = frameworkKinds[framework];
    if (kind) return kind;
  }
  const text = scenario.toLowerCase();
  if (/\b(funnel|conversion|converts?|churn|retention|renewals?|drop-?off|sign-?ups?|onboarding|trials?|activation)\b/.test(text)) return "funnel";
  if (/\b(bottleneck|queue|waiting|wait time|delay(?:ed|s)?|capacity|throughput|handoff|lead time|production line|backlog)\b/.test(text)) return "pipeline";
  if (/\b(incentive|feedback loop|second-order|third-order|unintended|reinforcing|policy|subsid(?:y|ies)|cobra effect)\b/.test(text)) return "causal-loop";
  if (/\b(profit|revenue|sales|costs?|margin|budget|pricing|market entry|acquisition|merger)\b/.test(text)) return "issue-tree";
  return "trade-off";
}

export function buildScenarioSchematic(title: string, scenario: string, frameworks: string[] = []): ScenarioSchematic {
  return { kind: schematicKind(scenario, frameworks), title, facts: scenarioFacts(scenario).slice(0, 3) };
}
