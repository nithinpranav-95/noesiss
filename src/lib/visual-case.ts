export const VISUAL_CASE_ID = "pickup-counter";
export const VISUAL_CASE_SCENARIO = "A sandwich shop's takeout orders run 18 minutes late at lunch while the grill line runs at 60% capacity. Management wants to hire two more kitchen staff.";

// An authored visual belongs to one exact source snapshot, never to inferred keywords.
export function hasVisualCase(id: string, scenario: string): boolean {
  return id.replace(/^lib-\d+-/, "") === VISUAL_CASE_ID && scenario === VISUAL_CASE_SCENARIO;
}