import { useState } from "react";
import { ArrowDown, ArrowRight, Building2, ChevronDown, ChevronUp, Coffee, Compass, FileText, Gauge, GraduationCap, HeartPulse, Monitor, Package, Plane, Search, Scale, Ship, TrendingDown, TrendingUp, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

export function scenarioFacts(scenario: string): string[] {
  return scenario.split(/(?<=[.!?])\s+(?=[A-Z])|,\s+(?:but|yet)\s+/u).map((s) => s.trim()).filter(Boolean);
}

export function factMeasure(fact: string): string | null {
  return fact.match(/(?:[$€£]\s*)?\d+(?:[.,]\d+)*(?:\s*(?:%|M\b|million\b|minutes\b|hours\b|weeks\b|months\b|years\b))?/)?.[0] ?? null;
}

function Fact({ text, index }: { text: string; index: number }) {
  const measure = factMeasure(text);
  const Trend = /\b(fell|fallen|drop(?:ped)?|lost|declin(?:ed|e)|down)\b/i.test(text) ? TrendingDown : /\b(grew|growth|rose|increas(?:ed|e)|jump(?:ed)?|doubled)\b/i.test(text) ? TrendingUp : Gauge;
  return <li className="flex items-start gap-4">{measure ? <div className="flex min-w-20 shrink-0 flex-col items-start gap-1 border-r border-foreground/20 pr-4 text-primary"><Trend className="h-5 w-5" /><span className="font-display text-3xl leading-tight">{measure}</span></div> : <span className="mt-1 font-mono text-xs text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>}<p className="text-base leading-relaxed"><HighlightedFact text={text} /></p></li>;
}

function HighlightedFact({ text }: { text: string }) {
  return <>{text.split(/((?:[$€£]\s*)?\d+(?:[.,]\d+)*(?:\s*(?:%|M\b|million\b|minutes\b|hours\b|weeks\b|months\b|years\b))?)/g).map((part, i) => /\d/.test(part) ? <strong key={i} className="font-semibold text-primary">{part}</strong> : <span key={i}>{part}</span>)}</>;
}

export function ScenarioMap({ title, scenario }: { title: string; scenario: string }) {
  const [fullText, setFullText] = useState(false);
  const facts = scenarioFacts(scenario);
  const proposed = facts.filter((f) => /\b(wants?|proposes?|plans?|consider(?:s|ing)?|suggests?|debates?|thinks?|blames?|claims?|must decide)\b/i.test(f));
  const observations = facts.filter((f) => !proposed.includes(f));
  const observationsToShow = observations.length ? observations : facts;
  const proposalToShow = observations.length ? proposed : [];
  const Subject = /café|coffee|bakery|sandwich/i.test(scenario) ? Coffee : /airline|flight/i.test(scenario) ? Plane : /\bport\b|ships/i.test(scenario) ? Ship : /clinic|hospital|\bER\b|doctor/i.test(scenario) ? HeartPulse : /university|tutor|student/i.test(scenario) ? GraduationCap : /software|\bapp\b|server|deploy/i.test(scenario) ? Monitor : /warehouse|delivery|logistics|packag/i.test(scenario) ? Package : /team|staff|candidates|employee/i.test(scenario) ? Users : Building2;
  return <section aria-label="Scenario fact map" className="mb-8 border-y border-foreground/60 py-6">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2"><Compass className="h-5 w-5 text-primary" /><p className="font-mono text-xs uppercase tracking-widest text-primary">Case brief</p></div>
      <Button variant="ghost" size="sm" aria-expanded={fullText} onClick={() => setFullText((v) => !v)}><FileText />{fullText ? "Hide full text" : "View full text"}{fullText ? <ChevronUp /> : <ChevronDown />}</Button>
    </div>
    <h2 className="mb-6 text-3xl">{title}</h2>
    <figure className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]" aria-label="Observed facts and the decision under consideration">
      <div className="border-l-2 border-foreground bg-secondary/50 p-5">
        <p className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted-foreground"><Subject className="h-6 w-6" />Observed situation</p>
        <ul className="space-y-4">{observationsToShow.map((fact, i) => <Fact key={i} text={fact} index={i} />)}</ul>
      </div>
      <div aria-hidden="true" className="flex items-center justify-center text-muted-foreground"><ArrowRight className="hidden h-6 w-6 md:block" /><ArrowDown className="h-5 w-5 md:hidden" /></div>
      <div className="border-l-2 border-primary bg-accent/40 p-5">
        <p className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-primary"><Scale className="h-6 w-6" />{proposalToShow.length ? "Claim / proposed response" : "Decision to investigate"}</p>
        {proposalToShow.length ? proposalToShow.map((fact, i) => <p key={i} className="mb-2 text-base leading-relaxed"><HighlightedFact text={fact} /></p>) : <p className="text-lg font-display">Which explanation fits the facts, and what evidence would change your decision?</p>}
        <p className="mt-5 flex items-center gap-2 border-t border-primary/20 pt-3 text-xs text-muted-foreground"><Search className="h-4 w-4 shrink-0" />Cause not yet established</p>
      </div>
    </figure>
    {fullText && <div className="mt-5 border-t pt-4"><p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Original scenario</p><p className="mt-2 leading-relaxed">{scenario}</p></div>}
  </section>;
}