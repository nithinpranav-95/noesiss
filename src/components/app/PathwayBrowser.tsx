import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Clock } from "lucide-react";
import { listLibraryServer } from "@/lib/problem-lab.functions";
import { pathways, type Pathway } from "@/lib/pathways";
import { frameworks } from "@/lib/mock-data";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const frameworkName = (id: string) => frameworks.find((f) => f.id === id)?.name ?? id;
const difficulties = ["all", "beginner", "intermediate", "advanced"] as const;

export function PathwayBrowser({ pathway, currentId, onPathway, onPick }: { pathway: Pathway | undefined; currentId?: string; onPathway: (p: Pathway | undefined) => void; onPick: (id: string) => void }) {
  const list = useServerFn(listLibraryServer);
  const { data, isLoading } = useQuery({ queryKey: ["problem-library"], queryFn: () => list(), staleTime: 5 * 60_000 });
  const [difficulty, setDifficulty] = useState<(typeof difficulties)[number]>("all");
  const [framework, setFramework] = useState("all");
  const inPath = useMemo(() => (data?.problems ?? []).filter((p) => !pathway || p.meta.pathway === pathway), [data, pathway]);
  const frameworkIds = [...new Set(inPath.flatMap((p) => p.meta.frameworks))];
  const shown = inPath.filter((p) => (difficulty === "all" || p.meta.difficulty === difficulty) && (framework === "all" || p.meta.frameworks.includes(framework)));

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="Pathway" className="grid gap-2 sm:grid-cols-3">
        {pathways.map((p) => (
          <button key={p.id} role="radio" aria-checked={pathway === p.id} onClick={() => onPathway(pathway === p.id ? undefined : p.id)}
            className={cn("rounded-lg border-2 p-3 text-left transition-colors", pathway === p.id ? "border-primary bg-primary/5" : "bg-card hover:border-primary/50")}>
            <p className="font-medium">{p.label}</p><p className="text-xs text-muted-foreground">{p.description}</p>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 text-sm">
        <label className="flex items-center gap-2">Difficulty
          <select className="rounded-md border bg-card px-2 py-1" value={difficulty} onChange={(e) => setDifficulty(e.target.value as (typeof difficulties)[number])}>
            {difficulties.map((d) => <option key={d} value={d}>{d === "all" ? "Any" : d}</option>)}
          </select></label>
        <label className="flex items-center gap-2">Framework
          <select className="rounded-md border bg-card px-2 py-1" value={framework} onChange={(e) => setFramework(e.target.value)}>
            <option value="all">Any</option>{frameworkIds.map((f) => <option key={f} value={f}>{frameworkName(f)}</option>)}
          </select></label>
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground">Loading problems…</p> : data?.error ? <p className="text-sm text-muted-foreground">{data.error}</p> : !shown.length ? <p className="text-sm text-muted-foreground">No problems match these filters.</p> : (
        <ul className="grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {shown.map((p) => (
            <li key={p.id}><button onClick={() => onPick(p.id)} className={cn("w-full rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary", currentId === p.id && "border-primary")}>
              <p className="font-medium leading-snug">{p.title}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <Badge variant="outline">{p.meta.problemType}</Badge><Badge variant="outline">{p.meta.difficulty}</Badge>
                <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{p.meta.estimatedMinutes} min</span>
                {p.meta.frameworks.map((f) => <span key={f}>· {frameworkName(f)}</span>)}
              </div>
            </button></li>
          ))}
        </ul>
      )}
    </div>
  );
}
