import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listIdeasServer } from "@/lib/ideas.functions";
import { statusLabels, type IdeaStatus } from "@/lib/ideas";
import { getLearnerId } from "@/lib/learner";

const order: IdeaStatus[] = ["incubator", "under_fire", "hardened", "graveyard"];

export function useIdeas() {
  const [learnerId, setLearnerId] = useState<string | null>(null);
  useEffect(() => setLearnerId(getLearnerId()), []);
  const list = useServerFn(listIdeasServer);
  return useQuery({ queryKey: ["ideas", learnerId], queryFn: () => list({ data: { learnerId: learnerId! } }), enabled: !!learnerId });
}

export function IdeaVault() {
  const { data, isLoading } = useIdeas();
  const [filter, setFilter] = useState<IdeaStatus | "all">("all");
  const ideas = (data?.ideas ?? []).filter((i) => filter === "all" || i.status === filter);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0"><h2 className="text-2xl font-semibold">My Idea Vault</h2><p className="text-sm text-muted-foreground">Sparks you saved and real ideas you've put through the Crucible.</p></div>
        <Button asChild><Link to="/crucible" search={{}}><Plus className="h-4 w-4" />Stress-test an idea</Link></Button>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter ideas">
        {(["all", ...order] as const).map((s) => (
          <Button key={s} size="sm" variant={filter === s ? "default" : "outline"} aria-pressed={filter === s} onClick={() => setFilter(s)}>
            {s === "all" ? "All" : statusLabels[s]} <span className="font-mono text-xs opacity-70">{(data?.ideas ?? []).filter((i) => s === "all" || i.status === s).length}</span>
          </Button>
        ))}
      </div>
      {isLoading ? <p role="status" className="text-muted-foreground">Loading ideas…</p> : data?.error ? <p className="text-muted-foreground">{data.error}</p> : ideas.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">No ideas here yet. Save a daily spark from Home, or stress-test something real.</CardContent></Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {ideas.map((i) => (
            <li key={i.id}><Card className="h-full"><CardContent className="space-y-2 p-5">
              <p className="font-mono text-[11px] uppercase tracking-widest text-primary">{statusLabels[i.status as IdeaStatus] ?? i.status} · {i.source === "spark" ? "Daily spark" : "Own idea"}</p>
              <p className="font-medium">{i.title}</p>
              <p className="text-xs text-muted-foreground">{i.crucible.length}/3 stages · {new Date(i.updated_at).toLocaleDateString()}</p>
              <Link to="/crucible" search={{ idea: i.id }} className="text-sm text-primary underline underline-offset-4">{i.status === "hardened" || i.status === "graveyard" ? "Read the brief" : "Continue stress test"}</Link>
            </CardContent></Card></li>
          ))}
        </ul>
      )}
    </div>
  );
}
