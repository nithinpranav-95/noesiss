export const sparkPrompts = [
  "You have €10 and a paperclip. How do you make a stranger smile on the train?",
  "Combine two boring household chores into an Olympic sport.",
  "Your fridge can send one text a day. What does it say, and to whom?",
  "Redesign a queue so people wish it were longer.",
  "A town bans all signs for a week. How do people find the bakery?",
  "Make a Monday meeting that people sneak into on purpose.",
  "Your umbrella has a second job when it isn't raining. What is it?",
] as const;

/** Same prompt for everyone on a given calendar day. */
export function dailySparkPrompt(date: Date): string {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return sparkPrompts[day % sparkPrompts.length] ?? sparkPrompts[0];
}

export const crucibleStages = [
  { key: "assumption", title: "The fatal assumption", fallback: "What single belief, if it turned out false, would make this whole idea collapse — and how could you check it this week?" },
  { key: "premortem", title: "The pre-mortem", fallback: "It's a year from now and this failed quietly. What is the most boring, likely reason it died?" },
  { key: "pivot", title: "The antifragile pivot", fallback: "Which part of the idea would get stronger if the thing you fear most actually happened?" },
] as const;

export type IdeaStatus = "incubator" | "under_fire" | "hardened" | "graveyard";
export type CrucibleEntry = { stage: string; question: string; answer: string };
export const statusLabels: Record<IdeaStatus, string> = { incubator: "Incubator", under_fire: "Under fire", hardened: "Hardened", graveyard: "Graveyard" };

/** Untested ideas incubate, partly tested ideas are under fire, all three stages harden them; killing wins. */
export function ideaStatus(answered: number, killed: boolean): IdeaStatus {
  if (killed) return "graveyard";
  if (answered >= crucibleStages.length) return "hardened";
  return answered > 0 ? "under_fire" : "incubator";
}
