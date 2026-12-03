export type SessionRecord = { created_at: string; score: number; techniques: string[]; pathway: string; item_title: string; activity_type: string };

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayNumber = (key: string) => { const [y, m, d] = key.split("-").map(Number); return Math.round(Date.UTC(y!, m! - 1, d!) / 86400000); };

/** Current streak counts consecutive active days ending today or yesterday; longest is the best run ever. */
export function computeStreaks(dates: Date[], today = new Date()): { current: number; longest: number } {
  const days = [...new Set(dates.map(dayKey))].map(dayNumber).sort((a, b) => a - b);
  if (!days.length) return { current: 0, longest: 0 };
  let longest = 1, run = 1;
  for (let i = 1; i < days.length; i++) { run = days[i]! - days[i - 1]! === 1 ? run + 1 : 1; longest = Math.max(longest, run); }
  const last = days[days.length - 1]!;
  const gap = dayNumber(dayKey(today)) - last;
  let current = 0;
  if (gap <= 1) { current = 1; for (let i = days.length - 1; i > 0 && days[i]! - days[i - 1]! === 1; i--) current++; }
  return { current, longest };
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const round1 = (n: number) => Math.round(n * 10) / 10;

export function computeDashboard(sessions: SessionRecord[], today = new Date()) {
  const sorted = [...sessions].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const scores = sorted.map((s) => s.score);
  const streaks = computeStreaks(sorted.map((s) => new Date(s.created_at)), today);
  const half = Math.floor(scores.length / 2);
  const improvement = scores.length >= 2 ? round1(avg(scores.slice(half)) - avg(scores.slice(0, half))) : null;
  const byTechnique = new Map<string, number[]>();
  for (const s of sorted) for (const t of new Set(s.techniques)) byTechnique.set(t, [...(byTechnique.get(t) ?? []), s.score]);
  const techniques = [...byTechnique].map(([name, xs]) => ({ name, times: xs.length, average: round1(avg(xs)) })).sort((a, b) => b.times - a.times || a.name.localeCompare(b.name));
  const weakSpots = techniques.filter((t) => t.average < 3).sort((a, b) => a.average - b.average).slice(0, 5);
  const trend = sorted.slice(-12).map((s, i) => ({ n: i + 1, score: s.score }));
  return { total: sorted.length, ...streaks, averageScore: scores.length ? round1(avg(scores)) : null, improvement, techniques, weakSpots, trend, recent: sorted.slice(-5).reverse() };
}

const sameDay = (iso: string, today: Date) => dayKey(new Date(iso)) === dayKey(today);

/** Today's workout: playing the game completes Play and Extract (the bridge follows it); the paired lab completes Apply. */
export function workoutProgress(sessions: (SessionRecord & { item_id?: string | null })[], workout: { id: string; lab: { problemId: string } }, today = new Date()) {
  const todays = sessions.filter((s) => sameDay(s.created_at, today));
  const played = todays.some((s) => s.activity_type === "game" && s.item_id === workout.id);
  const applied = todays.some((s) => s.activity_type === "problem_lab" && s.item_id === workout.lab.problemId);
  const steps = [played, played, applied];
  return { steps, done: steps.filter(Boolean).length };
}

/** Last seven days, oldest first, flagged when any session was saved that day. */
export function lastSevenDays(sessions: SessionRecord[], today = new Date()) {
  const active = new Set(sessions.map((s) => dayKey(new Date(s.created_at))));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i));
    return { date: d, active: active.has(dayKey(d)) };
  });
}
