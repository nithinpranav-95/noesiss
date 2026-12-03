import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Flame, ArrowRight, Play, CheckCircle2, Circle } from "lucide-react";
import { useLearnerSessions } from "@/lib/use-progress";
import { workoutProgress, computeStreaks, lastSevenDays } from "@/lib/progress-stats";
import { readPracticeSession, type PracticeSession } from "@/lib/practice-session";
import { Button } from "@/components/ui/button";
import { dailyWorkout } from "@/lib/reasoning-loop";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Home — Noesis" },
    { name: "description", content: "Build practical problem-solving skills with daily challenges, techniques and reasoning games." },
    { property: "og:title", content: "Home — Noesis" },
    { property: "og:description", content: "Build practical problem-solving skills with daily challenges, techniques and reasoning games." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Home,
});

function Home() {
  const [previous, setPrevious] = useState<PracticeSession | null>(null);
  useEffect(() => { setPrevious(readPracticeSession()); }, []);
  const workout = dailyWorkout();
  const { data } = useLearnerSessions();
  const sessions = data?.sessions ?? [];
  const today = new Date();
  const { steps, done } = workoutProgress(sessions, workout, today);
  const { current } = computeStreaks(sessions.map((s) => new Date(s.created_at)), today);
  const week = lastSevenDays(sessions, today);
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{today.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</p>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-secondary px-3 py-1 text-sm"><Flame className="h-4 w-4 text-primary" />{current}-day streak</span>
      </div>
      <section aria-label="Today's workout" className="rounded-xl border bg-card p-6 sm:p-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Today's workout · {workout.bridge.model.name}</p>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{done}/3 done</p>
        </div>
        <h1 className="max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">{workout.muscle}. Train it, then use it.</h1>
        <ol className="mt-8 grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-3">
          {[["1 · Play", workout.title, "A physical puzzle, about 5 minutes"], ["2 · Extract", "Reasoning bridge", "Name the model and where it applies"], ["3 · Apply", workout.lab.title, `A lab using ${workout.lab.technique}`]].map(([k, t, d], i) => (
            <li key={k} className="bg-card p-4">
              <p className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-muted-foreground">{steps[i] ? <CheckCircle2 className="h-3.5 w-3.5 text-primary" aria-label="Completed" /> : <Circle className="h-3.5 w-3.5" aria-hidden />}{k}</p>
              <p className="mt-1 font-display text-lg font-semibold">{t}</p><p className="text-sm text-muted-foreground">{d}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button asChild size="lg"><Link to="/practice" search={{ fresh: true }}>Throw me a problem <ArrowRight className="h-4 w-4" /></Link></Button>
          {done === 3 ? (
            <p className="font-display text-lg">Workout complete. See you tomorrow.</p>
          ) : !steps[0] ? (
            <Link to={workout.to} className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">Begin today's workout · ~12 min</Link>
          ) : (
            <Link to="/practice" search={{ problem: workout.lab.problemId }} className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">Continue to the lab</Link>
          )}
          {!steps[0] && <Link to="/practice" search={{ problem: workout.lab.problemId }} className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">Skip to the lab</Link>}
        </div>
      </section>
      <section aria-label="Other practice" className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
        <p className="mr-auto text-sm text-muted-foreground">Rather solve something else?</p>
        {previous && <Button asChild variant="outline"><Link to="/practice" search={{ mode: previous.mode }}><Play className="h-4 w-4" />Continue previous problem</Link></Button>}
        <Button asChild variant="ghost"><Link to="/plan">This week's plan</Link></Button>
      </section>
      <section aria-label="Your week" className="rounded-xl border bg-card p-6">
        <div className="flex items-end justify-between gap-3">
          <div><p className="font-mono text-xs uppercase tracking-widest text-primary">Your week</p><h2 className="mt-1 text-2xl font-semibold">{week.filter((d) => d.active).length} of 7 days practised</h2></div>
          <Link to="/progress" className="shrink-0 text-sm text-primary underline underline-offset-4">Full progress</Link>
        </div>
        <ol className="mt-5 grid grid-cols-7 gap-2">
          {week.map((d, i) => (
            <li key={i} className="flex flex-col items-center gap-1.5">
              <span className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm ${d.active ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{d.date.getDate()}</span>
              <span className="font-mono text-[10px] uppercase text-muted-foreground">{d.date.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
            </li>
          ))}
        </ol>
      </section>
      <p className="text-sm text-muted-foreground">New here? <Link to="/onboarding" className="text-primary underline">Start onboarding</Link></p>
    </div>
  );
}
