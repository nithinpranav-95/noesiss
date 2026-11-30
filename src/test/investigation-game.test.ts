import { describe, expect, it } from "vitest";
import {
  INVESTIGATION_TOKEN_BUDGET,
  canRevealInvestigationClue,
  investigationClues,
  remainingInvestigationTokens,
  revealInvestigationClue,
} from "@/lib/investigation-game";

describe("investigation token budget", () => {
  it("starts every investigation with exactly five tokens", () => {
    expect(INVESTIGATION_TOKEN_BUDGET).toBe(5);
    expect(remainingInvestigationTokens([])).toBe(5);
  });

  it("charges exactly one token when a new clue is revealed", () => {
    const revealed = revealInvestigationClue([], "pos");
    expect(revealed).toEqual(["pos"]);
    expect(remainingInvestigationTokens(revealed)).toBe(4);
  });

  it("does not charge again for a clue that is already revealed", () => {
    const revealed = revealInvestigationClue(["pos"], "pos");
    expect(revealed).toEqual(["pos"]);
    expect(remainingInvestigationTokens(revealed)).toBe(4);
  });

  it("refuses a sixth clue after all five tokens are spent", () => {
    const firstFive = investigationClues.slice(0, 5).map((clue) => clue.id);
    const sixthClue = investigationClues[5]?.id;
    expect(sixthClue).toBeDefined();
    if (!sixthClue) return;
    expect(remainingInvestigationTokens(firstFive)).toBe(0);
    expect(canRevealInvestigationClue(firstFive, sixthClue)).toBe(false);
    expect(revealInvestigationClue(firstFive, sixthClue)).toEqual(firstFive);
  });
});
