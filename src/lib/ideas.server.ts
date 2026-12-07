import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { ideaStatus, type CrucibleEntry } from "./ideas";

const cols = "id,title,body,source,status,crucible,updated_at";
type Row = { id: string; title: string; body: string; source: string; status: string; crucible: Json; updated_at: string };
export type Idea = { id: string; title: string; body: string; source: string; status: string; updated_at: string; crucible: CrucibleEntry[] };
const toIdea = (r: Row): Idea => ({ id: r.id, title: r.title, body: r.body, source: r.source, status: r.status, updated_at: r.updated_at, crucible: (Array.isArray(r.crucible) ? r.crucible : []) as unknown as CrucibleEntry[] });

export async function listIdeas(learnerId: string) {
  const { data, error } = await supabaseAdmin.from("ideas").select(cols).eq("learner_id", learnerId).order("updated_at", { ascending: false }).limit(200);
  if (error) { console.error("list ideas failed", error.message); return { ideas: [] as Idea[], error: "Couldn't load your ideas right now." }; }
  return { ideas: (data ?? []).map(toIdea), error: null };
}

export async function createIdea(input: { learnerId: string; title: string; body: string; source: string }) {
  const { data, error } = await supabaseAdmin.from("ideas").insert({ learner_id: input.learnerId, title: input.title, body: input.body, source: input.source }).select(cols).single();
  if (error || !data) { console.error("create idea failed", error?.message); return { idea: null as Idea | null }; }
  return { idea: toIdea(data) };
}

export async function updateCrucible(input: { learnerId: string; id: string; crucible: CrucibleEntry[]; killed: boolean }) {
  const { data, error } = await supabaseAdmin.from("ideas")
    .update({ crucible: input.crucible as unknown as NonNullable<Json>, status: ideaStatus(input.crucible.length, input.killed), updated_at: new Date().toISOString() })
    .eq("id", input.id).eq("learner_id", input.learnerId).select(cols).single();
  if (error || !data) { console.error("update idea failed", error?.message); return { idea: null as Idea | null }; }
  return { idea: toIdea(data) };
}
