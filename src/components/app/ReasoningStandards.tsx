import { useState } from "react";
import { ChevronDown, ChevronUp, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";

const standards = [
  ["1", "Unsupported", "An assertion with no relevant evidence."],
  ["2", "Plausible", "A relevant idea, but its assumptions remain untested."],
  ["3", "Sound", "A useful framing and test, with a material gap."],
  ["4", "Rigorous", "A falsifiable test, feasible action and success measure."],
  ["5", "Robust", "Alternatives, constraints, downside and a clear reason to revise."],
];

export function ReasoningStandards() {
  const [expanded, setExpanded] = useState(false);
  return <div className="border-t pt-3 text-left">
    <Button variant="ghost" size="sm" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded} className="px-0"><Scale />Reasoning standards{expanded ? <ChevronUp /> : <ChevronDown />}</Button>
    {expanded && <ol className="mt-3 divide-y">{standards.map(([score, name, description]) => <li key={score} className="grid grid-cols-[1.5rem_1fr] gap-3 py-3 text-sm"><span className="font-mono text-primary">{score}</span><div><p className="font-semibold">{name}</p><p className="text-muted-foreground">{description}</p></div></li>)}</ol>}
  </div>;
}