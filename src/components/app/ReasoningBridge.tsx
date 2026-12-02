import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { findFoundationGame, type FoundationGameId } from "@/lib/reasoning-loop";

export function ReasoningBridge({ gameId }: { gameId: FoundationGameId }) {
  const g = findFoundationGame(gameId);
  const b = g.bridge;
  const Part = ({ n, title, children }: { n: string; title: string; children: React.ReactNode }) => (
    <section className="grid gap-2 border-t py-5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{n} · {title}</p>
      <div className="min-w-0 space-y-2 text-[0.95rem] leading-relaxed">{children}</div>
    </section>
  );
  return (
    <article aria-label="Reasoning bridge" className="mt-6 rounded-lg border bg-card p-6 sm:p-8">
      <p className="font-mono text-xs uppercase tracking-widest text-primary">Reasoning bridge</p>
      <h2 className="mt-1 text-3xl font-semibold">{b.model.name}</h2>
      <p className="mt-1 mb-4 text-muted-foreground">The muscle you just trained: {g.muscle.toLowerCase()}.</p>
      <Part n="01" title="What happened"><p>{b.happened}</p></Part>
      <Part n="02" title="The model"><p className="font-display text-xl">{b.model.name}</p><p>{b.model.summary}</p></Part>
      <Part n="03" title="Why it works"><p>{b.power}</p></Part>
      <Part n="04" title="At work">
        <ul className="space-y-3">{b.mapping.map((m) => <li key={m.domain}><span className="font-semibold">{m.domain}. </span>{m.example}</li>)}</ul>
      </Part>
      <Part n="05" title="Try tomorrow"><p className="border-l-4 border-primary pl-4 font-display text-lg italic">{b.tomorrow}</p></Part>
      <div className="flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">Now apply it: <span className="font-medium text-foreground">{g.lab.title}</span> · {g.lab.technique}</p>
        <Button asChild><Link to="/practice" search={{ problem: g.lab.problemId }}>Apply this in a real scenario <ArrowRight /></Link></Button>
      </div>
    </article>
  );
}
