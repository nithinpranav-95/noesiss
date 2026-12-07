import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { computeStreaks } from "./progress-stats";

export type SaveSessionInput = {
  learnerId: string; activityType: string; itemId: string; itemTitle: string; pathway: string; mode: string | null;
  answers: { stage: string; technique: string | null; answer: string; sound: boolean }[];
  score: number; techniques: string[]; durationSeconds: number; feedback: unknown;
  breakdown?: { clarity?: number | undefined; logic?: number | undefined; evidence?: number | undefined; adaptability?: number | undefined } | undefined;
};

export async function saveSession(input: SaveSessionInput) {
  const db = supabaseAdmin;
  const { data: session, error } = await db.from("practice_sessions").insert({
    learner_id: input.learnerId, activity_type: input.activityType, item_id: input.itemId, item_title: input.itemTitle,
    pathway: input.pathway, mode: input.mode, answers: input.answers as unknown as NonNullable<Json>, score: input.score,
    techniques: input.techniques, duration_seconds: input.durationSeconds, feedback: (input.feedback ?? null) as NonNullable<Json>,
  }).select("id").single();
  if (error || !session) { console.error("save session failed", error?.message); return { ok: false as const }; }

  if (input.answers.length) {
    await db.from("problem_attempts").insert(input.answers.map((a, i) => ({ session_id: session.id, learner_id: input.learnerId, step_index: i, stage: a.stage, technique: a.technique, answer: a.answer, sound: a.sound })));
  }
  await db.from("problem_scores").insert({ session_id: session.id, learner_id: input.learnerId, overall: input.score, clarity: input.breakdown?.clarity ?? null, logic: input.breakdown?.logic ?? null, evidence: input.breakdown?.evidence ?? null, adaptability: input.breakdown?.adaptability ?? null });

  const { data: all } = await db.from("practice_sessions").select("created_at").eq("learner_id", input.learnerId).limit(1000);
  const streak = computeStreaks((all ?? []).map((r) => new Date(r.created_at)));
  await db.from("user_streaks").upsert({ learner_id: input.learnerId, current_streak: streak.current, longest_streak: streak.longest, last_active_date: new Date().toISOString().slice(0, 10), updated_at: new Date().toISOString() });

  for (const technique of new Set(input.techniques)) {
    const { data: row } = await db.from("user_progress").select("times_practised,average_score").eq("learner_id", input.learnerId).eq("technique", technique).maybeSingle();
    const times = (row?.times_practised ?? 0) + 1;
    const average = ((Number(row?.average_score ?? 0) * (times - 1)) + input.score) / times;
    await db.from("user_progress").upsert({ learner_id: input.learnerId, technique, times_practised: times, average_score: Math.round(average * 100) / 100, last_practised_at: new Date().toISOString() }, { onConflict: "learner_id,technique" });
  }
  return { ok: true as const, id: session.id };
}

export async function listSessions(learnerId: string) {
  const { data, error } = await supabaseAdmin.from("practice_sessions")
    .select("created_at,score,techniques,pathway,item_id,item_title,activity_type").eq("learner_id", learnerId).order("created_at", { ascending: true }).limit(1000);
  if (error) { console.error("list sessions failed", error.message); return { sessions: [], error: "Couldn't load your progress right now." }; }
  return { sessions: (data ?? []).map((r) => ({ ...r, score: Number(r.score) })), error: null };
}
