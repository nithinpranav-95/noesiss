import { processDimensions } from "@/lib/reasoning-loop";

export function ProcessFeedback({ answers }: { answers: { score: number; own?: boolean }[] }) {
  const dims = processDimensions(answers);
  return (
    <section aria-label="Process feedback" className="mx-auto mt-6 max-w-lg text-left">
      <p className="font-mono text-xs uppercase tracking-widest text-primary">How you reasoned</p>
      <ul className="mt-2 divide-y border-y">
        {dims.map((d) => (
          <li key={d.name} className="py-3">
            <div className="flex justify-between gap-4 text-sm"><span className="font-semibold">{d.name}</span><span className="shrink-0 font-mono text-primary">{d.score === null ? "not assessed" : `${d.score} / 5`}</span></div>
            {d.score !== null && <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${(d.score / 5) * 100}%` }} /></div>}
            <p className="mt-1 text-xs text-muted-foreground">{d.criterion}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
