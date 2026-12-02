import { useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { saveSessionServer } from "./progress.functions";
import { getLearnerId } from "./learner";
import { findFoundationGame, type FoundationGameId } from "./reasoning-loop";

/** Saves one completed foundation-game round to Progress; call save() once per finished round. */
export function useGameSave(id: FoundationGameId) {
  const save = useServerFn(saveSessionServer);
  const started = useRef(Date.now());
  return (score: number, feedback: Record<string, unknown>) => {
    const g = findFoundationGame(id);
    void save({ data: { learnerId: getLearnerId(), activityType: "game", itemId: id, itemTitle: g.title, pathway: "daily_drill", mode: null, answers: [], score, techniques: g.techniques, durationSeconds: Math.min(86400, Math.round((Date.now() - started.current) / 1000)), feedback } }).catch(() => undefined);
    started.current = Date.now();
  };
}
