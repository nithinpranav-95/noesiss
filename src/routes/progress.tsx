import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Flame } from "lucide-react";
import { PageHeader } from "@/components/app/AppNav";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { meta } from "@/components/app/GameShell";
import { getProgressServer } from "@/lib/progress.functions";
import { getLearnerId } from "@/lib/learner";
import { computeDashboard } from "@/lib/progress-stats";
import { pathwayLabel } from "@/lib/pathways";
import { computeMastery, masteryModels } from "@/lib/reasoning-loop";
import { frameworks } from "@/lib/mock-data";
import { IdeaVault } from "@/components/app/IdeaVault";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/progress")({ head: () => meta("Progress", "Problem-solving skill trends, streaks, techniques practised and weak spots."), component: ProgressPage });

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 flex items-center gap-2 font-display text-4xl">{icon}{value}</p></CardContent></Card>;
}

function ProgressPage() {
  const [learnerId, setLearnerId] = useState<string | null>(null);
  useEffect(() => setLearnerId(getLearnerId()), []);
  const getProgress = useServerFn(getProgressServer);
  const { data, isLoading } = useQuery({ queryKey: ["progress", learnerId], queryFn: () => getProgress({ data: { learnerId: learnerId! } }), enabled: !!learnerId });
  const d = computeDashboard(data?.sessions ?? []);
  const mastery = computeMastery(data?.sessions ?? [], masteryModels(frameworks.filter((f) => f.category !== "communication").map((f) => f.name)));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Progress" title="Your problem-solving dashboard" description="Every completed Problem Lab challenge and investigation game on this device is saved here." />
      <Tabs defaultValue="progress"><TabsList><TabsTrigger value="progress">Cognitive progress</TabsTrigger><TabsTrigger value="vault">Idea Vault</TabsTrigger></TabsList>
      <TabsContent value="progress" className="space-y-6">
      {(!learnerId || isLoading) ? <p role="status" className="text-muted-foreground">Loading your progress…</p> : data?.error ? <p className="text-muted-foreground">{data.error}</p> : d.total === 0 ? (
        <Card><CardContent className="p-8 text-center">
          <h2 className="text-2xl font-semibold">No sessions yet</h2>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">Finish one problem and your streak, scores, techniques and weak spots will start appearing here.</p>
          <Button asChild className="mt-5"><Link to="/practice" search={{ fresh: true }}>Throw me a problem</Link></Button>
        </CardContent></Card>
      ) : (<>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Completed sessions" value={String(d.total)} />
          <Stat label="Current streak" value={`${d.current} ${d.current === 1 ? "day" : "days"}`} icon={<Flame className="h-7 w-7 text-primary" />} />
          <Stat label="Longest streak" value={`${d.longest} ${d.longest === 1 ? "day" : "days"}`} />
          <Stat label="Average score" value={d.averageScore === null ? "—" : `${d.averageScore} / 5`} />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2"><CardContent className="p-6">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-semibold">Skill improvement</h2>
              <p className="text-sm text-muted-foreground">{d.improvement === null ? "Complete two sessions to see a trend." : `${d.improvement >= 0 ? "+" : ""}${d.improvement} vs. your earlier sessions`}</p>
            </div>
            <div className="h-64"><ResponsiveContainer width="100%" height="100%"><LineChart data={d.trend}>
              <CartesianGrid stroke="var(--border)" /><XAxis dataKey="n" stroke="var(--muted-foreground)" /><YAxis domain={[0, 5]} stroke="var(--muted-foreground)" /><Tooltip />
              <Line name="Score" dataKey="score" stroke="var(--primary)" strokeWidth={2} />
            </LineChart></ResponsiveContainer></div>
            <p className="mt-2 text-xs text-muted-foreground">Your last {d.trend.length} sessions, oldest to newest.</p>
          </CardContent></Card>
          <Card><CardContent className="space-y-3 p-6">
            <h2 className="text-xl font-semibold">Weak spots</h2>
            {d.weakSpots.length === 0 ? <p className="text-sm text-muted-foreground">No technique is averaging below 3 / 5. Keep stretching with harder problems.</p> : d.weakSpots.map((w) => (
              <div key={w.name} className="rounded-lg bg-secondary p-3"><div className="flex items-center justify-between gap-2"><span className="text-sm font-medium">{w.name}</span><Badge variant="outline">{w.average} / 5</Badge></div>
              <p className="mt-1 text-xs text-muted-foreground">Practised {w.times}×. Pick a problem using this technique next.</p></div>
            ))}
          </CardContent></Card>
          <Card className="lg:col-span-3"><CardContent className="p-6">
            <div className="mb-4"><h2 className="text-xl font-semibold">Framework mastery</h2><p className="mt-1 text-sm text-muted-foreground">Games build the intuition; labs prove you can transfer it. Mastery needs both: a game plus five labs averaging 4 / 5.</p></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[34rem] text-sm">
              <thead><tr className="border-b text-left font-mono text-xs uppercase tracking-widest text-muted-foreground"><th className="py-2 font-normal">Model</th><th className="font-normal">Games</th><th className="font-normal">Labs</th><th className="font-normal">Lab avg</th><th className="font-normal">Stage</th></tr></thead>
              <tbody className="divide-y">{mastery.map((m) => (
                <tr key={m.name} className={m.level === 0 ? "text-muted-foreground" : ""}><td className="py-2 pr-3 font-medium">{m.name}</td><td>{m.games}</td><td>{m.labs}</td><td className="font-mono">{m.labAverage ?? "—"}</td>
                <td><div className="flex items-center gap-2"><div className="flex gap-0.5" aria-hidden>{Array.from({ length: 5 }, (_, i) => <span key={i} className={i < m.level ? "h-1.5 w-4 rounded-full bg-primary" : "h-1.5 w-4 rounded-full bg-muted"} />)}</div><span>{m.stage}</span></div></td></tr>
              ))}</tbody>
            </table></div>
          </CardContent></Card>
          <Card className="lg:col-span-2"><CardContent className="space-y-3 p-6">
            <h2 className="text-xl font-semibold">Framework practice</h2>
            {d.techniques.map((t) => (
              <div key={t.name}><div className="flex justify-between gap-3 text-sm"><span>{t.name}</span><span className="shrink-0 font-mono text-muted-foreground">{t.times}× · {t.average} / 5</span></div>
              <div className="mt-1 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${(t.average / 5) * 100}%` }} /></div></div>
            ))}
          </CardContent></Card>
          <Card><CardContent className="space-y-3 p-6">
            <h2 className="text-xl font-semibold">Recent sessions</h2>
            {d.recent.map((s) => (
              <div key={s.created_at} className="text-sm"><p className="font-medium">{s.item_title}</p><p className="text-xs text-muted-foreground">{pathwayLabel(s.pathway)} · {s.score} / 5 · {new Date(s.created_at).toLocaleDateString()}</p></div>
            ))}
          </CardContent></Card>
        </div>
      </>)}
      </TabsContent>
      <TabsContent value="vault"><IdeaVault /></TabsContent></Tabs>
    </div>
  );
}
