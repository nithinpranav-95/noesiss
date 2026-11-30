import { beforeEach, describe, expect, it } from "vitest";
import { emptyOpenPractice, PRACTICE_SESSION_KEY, readPracticeSession, savePracticeSession, type PracticeSession } from "@/lib/practice-session";

const snapshot = (): PracticeSession => ({
  version: 1,
  challenges: [{ id: "generated-1", title: "The late deliveries", scenario: "Deliveries are late despite stable order volume.", steps: [{ stage: "Define", prompt: "What changed?", options: ["Measure delays", "Hire more drivers"], answer: 0, explanation: "Test the cause.", technique: "Issue tree" }] }],
  challengeIndex: 0, mode: "guided", stepIndex: 0, picked: 0, correct: 1, complete: false, feedback: null,
  open: { critique: emptyOpenPractice(), socratic: emptyOpenPractice() },
});

describe("continuing the previous problem", () => {
  beforeEach(() => localStorage.clear());
  it("preserves the exact generated problem and guided answer", () => {
    expect(savePracticeSession(snapshot())).toBe(true);
    const restored = readPracticeSession();
    expect(restored?.challenges[0]?.id).toBe("generated-1");
    expect(restored?.picked).toBe(0);
    expect(restored?.correct).toBe(1);
  });
  it("preserves the open critique draft and format", () => {
    const session = snapshot();
    session.mode = "critique";
    session.open.critique.approach = "I would measure delays by delivery stage before hiring.";
    savePracticeSession(session);
    expect(readPracticeSession()?.mode).toBe("critique");
    expect(readPracticeSession()?.open.critique.approach).toBe(session.open.critique.approach);
  });
  it("preserves Socratic feedback, twist and revision", () => {
    const session = snapshot();
    session.mode = "socratic";
    session.open.socratic = {
      approach: "Check handoffs.", revision: "Check dispatch timestamps first.",
      critique: { score: 4, strengths: ["Measured plan"], blindSpots: ["Missing dispatch data"], technique: "Issue tree", techniqueWalkthrough: ["Split the stages", "Measure each"], betterFirstMove: "Measure dispatch.", twist: "Dispatch takes twice as long. What now?" },
      review: { adaptabilityScore: 5, whatImproved: "Focused on dispatch", stillMissing: "Sample size", keyLesson: "Update using evidence" },
    };
    savePracticeSession(session);
    expect(readPracticeSession()?.open.socratic).toEqual(session.open.socratic);
  });
  it("has no previous problem before practice", () => expect(readPracticeSession()).toBeNull());
  it("rejects corrupt or out-of-range saved sessions", () => {
    localStorage.setItem(PRACTICE_SESSION_KEY, "not json");
    expect(readPracticeSession()).toBeNull();
    expect(savePracticeSession({ ...snapshot(), challengeIndex: 10 })).toBe(false);
  });
});
import { describe as d2, it as i2, expect as e2 } from "vitest";
import { readPracticeSession as rps, savePracticeSession as sps, emptyOpenPractice as eop } from "@/lib/practice-session";
d2("own-words answers", () => {
  i2("saves and restores a written answer with its review", () => {
    const own = { writing: true, text: "Measure weekend footfall first", review: { score: 4, strength: "a", blindSpot: "b", techniqueTip: "c" } };
    e2(sps({ version: 1, challenges: [{ id: "x", title: "t", scenario: "s", steps: [{ stage: "Define", prompt: "p", options: ["a", "b"], answer: 0, explanation: "e", technique: "t" }] }], challengeIndex: 0, mode: "guided", stepIndex: 0, picked: null, correct: 1, complete: false, feedback: null, open: { critique: eop(), socratic: eop() }, own })).toBe(true);
    e2(rps()?.own).toEqual(own);
  });
});
