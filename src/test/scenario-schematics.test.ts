import { describe, expect, it } from "vitest";
import { buildScenarioSchematic, schematicKind } from "@/lib/scenario-schematics";

describe("scenario schematics", () => {
  it("selects each visual grammar from source content or verified framework metadata", () => {
    expect(schematicKind("Trial activation fell and churn increased.")).toBe("funnel");
    expect(schematicKind("A queue formed despite spare capacity.")).toBe("pipeline");
    expect(schematicKind("Revenue and margin changed.")).toBe("issue-tree");
    expect(schematicKind("The subsidy created an unintended incentive.")).toBe("causal-loop");
    expect(schematicKind("The team must choose between two investments.")).toBe("trade-off");
    expect(schematicKind("A vague scenario.", ["scenario-planning"])).toBe("trade-off");
  });

  it("uses only source facts and preserves their measurements", () => {
    const scenario = "Weekend revenue fell 20%. The owner proposes a 15% discount.";
    const model = buildScenarioSchematic("Weekend sales", scenario);
    expect(model.facts).toEqual(["Weekend revenue fell 20%.", "The owner proposes a 15% discount."]);
    for (const fact of model.facts) expect(scenario).toContain(fact);
  });

  it("still renders a useful model for a one-sentence generated scenario", () => {
    const model = buildScenarioSchematic("A choice", "A team must choose a reversible experiment.");
    expect(model.kind).toBe("trade-off");
    expect(model.facts).toHaveLength(1);
  });
});
