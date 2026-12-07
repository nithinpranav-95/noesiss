import { describe, expect, it } from "vitest";
import { dailySparkPrompt, ideaStatus } from "@/lib/ideas";

describe("idea vault rules", () => {
  it("files ideas by how far the stress test got", () => {
    expect(ideaStatus(0, false)).toBe("incubator");
    expect(ideaStatus(2, false)).toBe("under_fire");
    expect(ideaStatus(3, false)).toBe("hardened");
    expect(ideaStatus(1, true)).toBe("graveyard");
  });
  it("keeps one spark prompt per day", () => {
    expect(dailySparkPrompt(new Date(2026, 0, 5, 8))).toBe(dailySparkPrompt(new Date(2026, 0, 5, 22)));
    expect(dailySparkPrompt(new Date(2026, 0, 5))).not.toBe(dailySparkPrompt(new Date(2026, 0, 6)));
  });
});
