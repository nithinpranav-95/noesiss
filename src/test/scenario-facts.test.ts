import { describe, expect, it } from "vitest";
import { factMeasure, scenarioFacts } from "@/components/app/ScenarioMap";

describe("visual evidence extraction", () => {
  it("preserves decimal measurements instead of turning 1.2% into 2%", () => {
    const facts = scenarioFacts("A product converts 1.2% of users. The team wants a paywall.");
    expect(facts).toHaveLength(2);
    expect(factMeasure(facts[0] ?? "")).toBe("1.2%");
  });
  it("keeps financial and duration values from the source", () => {
    expect(factMeasure("An investment costs $200M over ten years.")).toBe("$200M");
    expect(factMeasure("Orders run 18 minutes late.")).toBe("18 minutes");
    expect(factMeasure("The cause is unknown.")).toBeNull();
  });
  it("separates an attributed claim from contrasting evidence", () => {
    const facts = scenarioFacts("Sales blames discounts, but interviews show usage stopped months earlier.");
    expect(facts).toHaveLength(2);
    expect(facts[0]).toBe("Sales blames discounts");
    expect(facts[1]).toBe("interviews show usage stopped months earlier.");
  });
});