import { useState } from "react";
import { ChevronDown, ChevronUp, Compass, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScenarioSchematic } from "@/components/app/ScenarioSchematic";

export { factMeasure, scenarioFacts } from "@/lib/scenario-schematics";

export function ScenarioMap({ title, scenario, frameworks = [] }: { title: string; scenario: string; frameworks?: string[] }) {
  const [fullText, setFullText] = useState(false);
  return <section aria-label="Scenario visual brief" className="mb-8 border-y border-foreground/60 py-6">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2"><Compass className="h-5 w-5 text-primary" /><p className="font-mono text-xs uppercase tracking-widest text-primary">Visual case brief</p></div>
      <Button variant="ghost" size="sm" aria-expanded={fullText} onClick={() => setFullText((v) => !v)}><FileText />{fullText ? "Hide full text" : "View full text"}{fullText ? <ChevronUp /> : <ChevronDown />}</Button>
    </div>
    <h2 className="mb-6 text-3xl">{title}</h2>
    <ScenarioSchematic title={title} scenario={scenario} frameworks={frameworks} />
    <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Study the known facts, then decide what to define, test or compare. The diagram deliberately leaves the answer unresolved.</p>
    {fullText && <div className="mt-5 border-t pt-4"><p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Original scenario</p><p className="mt-2 leading-relaxed">{scenario}</p></div>}
  </section>;
}
