import { describe, expect, it } from "vitest";
import { hasVisualCase, VISUAL_CASE_SCENARIO } from "@/lib/visual-case";

describe("single authored visual case", () => {
  it("supports the exact library case and its resumed identifier", () => {
    expect(hasVisualCase("pickup-counter", VISUAL_CASE_SCENARIO)).toBe(true);
    expect(hasVisualCase("lib-123-pickup-counter", VISUAL_CASE_SCENARIO)).toBe(true);
  });
  it("does not apply authored evidence to other or changed scenarios", () => {
    expect(hasVisualCase("another-problem", VISUAL_CASE_SCENARIO)).toBe(false);
    expect(hasVisualCase("pickup-counter", "The grill is at full capacity.")).toBe(false);
  });
});