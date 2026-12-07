import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Flame, ArrowRight, Play } from "lucide-react";
import { useLearnerSessions } from "@/lib/use-progress";
import { computeStreaks, lastSevenDays } from "@/lib/progress-stats";
import { readPracticeSession, type PracticeSession } from "@/lib/practice-session";
import { Button } from "@/components/ui/button";
import { DailySpark } from "@/components/app/DailySpark";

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
  const { data } = useLearnerSessions();
  const sessions = data?.sessions ?? [];
  const today = new Date();
  const { current } = computeStreaks(sessions.map((s) => new Date(s.created_at)), today);
  const week = lastSevenDays(sessions, today);
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{today.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</p>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-secondary px-3 py-1 text-sm"><Flame className="h-4 w-4 text-primary" />{current}-day streak</span>
      </div>
      <section aria-label="Problem solving" className="border-y py-10 sm:py-14">
        <p className="font-mono text-xs uppercase tracking-widest text-primary">Problem solving</p>
        <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">Throw me a problem.</h1>
        <p className="mt-4 max-w-lg text-lg text-muted-foreground">A fresh challenge. Your own approach. A sharper way to think.</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button asChild size="lg"><Link to="/practice" search={{ fresh: true }}>Throw me a problem <ArrowRight className="h-4 w-4" /></Link></Button>
          {previous && <Button asChild variant="ghost"><Link to="/practice" search={{ mode: previous.mode }}><Play className="h-4 w-4" />Continue previous problem</Link></Button>}
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button asChild variant="outline"><Link to="/games">Reasoning games <ArrowRight className="h-4 w-4" /></Link></Button>
        <Button asChild variant="ghost"><Link to="/plan">This week's plan</Link></Button>
      </div>
      <DailySpark />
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
