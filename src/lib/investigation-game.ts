export const INVESTIGATION_TOKEN_BUDGET = 5;
export const MINIMUM_CLUES_FOR_DIAGNOSIS = 2;

export type ClueQuality = "signal" | "context" | "distraction";

export type InvestigationClue = {
  id: string;
  title: string;
  source: string;
  result: string;
  lesson: string;
  quality: ClueQuality;
};

export const investigationClues: InvestigationClue[] = [
  {
    id: "pos",
    title: "Transaction data",
    source: "Point-of-sale report",
    result: "Weekend transactions are down 30%; average order value is up 4%.",
    lesson: "This separates customer volume from spending. A price-only explanation does not fit both facts.",
    quality: "signal",
  },
  {
    id: "market",
    title: "Nearby market closure",
    source: "Local council notice",
    result: "The weekend market beside the café closed for renovation three weeks ago; estimated visitor numbers are down 35%.",
    lesson: "The timing matches the dip and suggests a specific, testable external cause.",
    quality: "signal",
  },
  {
    id: "weekday",
    title: "Weekday comparison",
    source: "Weekly sales summary",
    result: "Weekday transactions and average order value are unchanged.",
    lesson: "A stable comparison group makes a weekend-specific cause more likely than a menu-wide problem.",
    quality: "signal",
  },
  {
    id: "queue",
    title: "Queue observations",
    source: "Manager's timed sample",
    result: "Median weekend waiting time is four minutes, the same as last month.",
    lesson: "This helps rule out slower service, although one sample is not conclusive proof.",
    quality: "context",
  },
  {
    id: "staffing",
    title: "Rota and opening hours",
    source: "Staff schedule",
    result: "Weekend staffing and opening hours have not changed.",
    lesson: "This rules out one operational explanation; it does not identify the actual cause.",
    quality: "context",
  },
  {
    id: "reviews",
    title: "Latest online reviews",
    source: "Review platform",
    result: "Two reviews praise the coffee; one complains about seating.",
    lesson: "A few unsolicited reviews are not representative of all the customers who stopped visiting.",
    quality: "distraction",
  },
  {
    id: "ingredients",
    title: "Ingredient invoices",
    source: "Supplier statements",
    result: "Ingredient costs rose 2%, but menu prices did not change.",
    lesson: "This affects margin, not the weekend-only fall in customer numbers.",
    quality: "distraction",
  },
  {
    id: "competitor",
    title: "Competitor menu",
    source: "Nearby café menu",
    result: "A competitor launched a seasonal drink last month; its prices are similar.",
    lesson: "Interesting, but a new drink does not explain the precise timing by itself.",
    quality: "distraction",
  },
];

export const correctDiagnosis = "footfall";

export function remainingInvestigationTokens(revealedIds: readonly string[]) {
  return Math.max(0, INVESTIGATION_TOKEN_BUDGET - new Set(revealedIds).size);
}

export function canRevealInvestigationClue(revealedIds: readonly string[], clueId: string) {
  return investigationClues.some((clue) => clue.id === clueId)
    && !revealedIds.includes(clueId)
    && new Set(revealedIds).size < INVESTIGATION_TOKEN_BUDGET;
}

export function revealInvestigationClue(revealedIds: readonly string[], clueId: string): string[] {
  return canRevealInvestigationClue(revealedIds, clueId) ? [...revealedIds, clueId] : [...revealedIds];
}
