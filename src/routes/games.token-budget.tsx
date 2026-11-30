import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { saveSessionServer } from "@/lib/progress.functions";
import { getLearnerId } from "@/lib/learner";
import { Check, Coins, LockKeyhole, RotateCcw, Search, Unlock } from "lucide-react";
import { GameShell, meta } from "@/components/app/GameShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  INVESTIGATION_TOKEN_BUDGET,
  MINIMUM_CLUES_FOR_DIAGNOSIS,
  correctDiagnosis,
  investigationClues,
  remainingInvestigationTokens,
  revealInvestigationClue,
} from "@/lib/investigation-game";

export const Route = createFileRoute("/games/token-budget")({
  head: () => meta("Investigation budget", "Spend five tokens wisely, uncover evidence and diagnose a weekend sales dip."),
  component: InvestigationBudget,
});

const hypotheses = [
  { id: "traffic", label: "Fewer weekend customers" },
  { id: "spending", label: "Lower spending per visit" },
  { id: "operations", label: "A weekend service problem" },
];

const diagnoses = [
  { id: "prices", label: "Menu prices are too high across the café" },
  { id: "footfall", label: "A weekend footfall shock reduced customer numbers" },
  { id: "service", label: "Slow weekend service is driving customers away" },
];

const qualityLabels = {
  signal: "Strong signal",
  context: "Useful context",
  distraction: "Likely distraction",
};

function InvestigationBudget() {
  const [hypothesis, setHypothesis] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [diagnosis, setDiagnosis] = useState<string | null>(null);
  const tokens = remainingInvestigationTokens(revealedIds);
  const revealed = new Set(revealedIds);
  const canDiagnose = revealedIds.length >= MINIMUM_CLUES_FOR_DIAGNOSIS;
  const hasStrongSupport = revealed.has("pos") && revealed.has("market");

  const saveSession = useServerFn(saveSessionServer);
  const startedAt = useRef(Date.now());

  function diagnose(id: string) {
    setDiagnosis(id);
    const right = id === correctDiagnosis;
    const score = right ? (hasStrongSupport ? 5 : 3) : 1;
    const answers = [
      { stage: "Hypothesis", technique: "Hypothesis-driven problem solving", answer: hypotheses.find((h) => h.id === hypothesis)?.label ?? "", sound: hypothesis === "traffic" },
      { stage: "Investigate", technique: "Evidence gathering", answer: revealedIds.join(", "), sound: hasStrongSupport },
      { stage: "Diagnose", technique: "Claim–Evidence–Reasoning", answer: diagnoses.find((d) => d.id === id)?.label ?? "", sound: right },
    ];
    void saveSession({ data: { learnerId: getLearnerId(), activityType: "game", itemId: "token-budget", itemTitle: "Investigation budget", pathway: "daily_drill", mode: null, answers, score, techniques: ["Hypothesis-driven problem solving", "Evidence gathering", "Claim–Evidence–Reasoning"], durationSeconds: Math.min(86400, Math.round((Date.now() - startedAt.current) / 1000)), feedback: { right, hasStrongSupport } } }).catch(() => undefined);
  }

  function reset() {
    startedAt.current = Date.now();
    setHypothesis(null);
    setRevealedIds([]);
    setDiagnosis(null);
  }

  return (
    <GameShell title="Investigation budget" description="Five tokens. Eight possible clues. Test a hypothesis before you commit to a diagnosis.">
      <Card className="mb-6 bg-secondary">
        <CardContent className="p-6">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">The situation</p>
          <p className="mt-2 text-lg leading-relaxed">A café's weekend revenue has fallen 20% for three weeks. Weekday sales are stable. The owner wants to cut every price by 15% immediately.</p>
        </CardContent>
      </Card>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-y border-foreground/70 py-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Your investigation budget</p>
          <p className="mt-1 font-display text-2xl" aria-live="polite">{tokens} {tokens === 1 ? "token" : "tokens"} left</p>
        </div>
        <div className="flex items-center gap-2" aria-label={`${tokens} of ${INVESTIGATION_TOKEN_BUDGET} investigation tokens remaining`}>
          {Array.from({ length: INVESTIGATION_TOKEN_BUDGET }, (_, index) => {
            const available = index < tokens;
            return <span key={index} className={cn("grid h-9 w-9 place-items-center rounded-full border", available ? "border-primary bg-primary text-primary-foreground" : "border-dashed bg-muted text-muted-foreground")}><Coins className="h-4 w-4" /></span>;
          })}
        </div>
        <Button variant="ghost" size="sm" onClick={reset}><RotateCcw className="h-4 w-4" />Reset</Button>
      </div>

      <section aria-labelledby="hypothesis-heading" className="mb-9">
        <div className="mb-4 flex gap-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-foreground font-mono text-xs text-background">1</span>
          <div><h2 id="hypothesis-heading" className="text-2xl">Choose a starting hypothesis</h2><p className="mt-1 text-sm text-muted-foreground">This is a prediction to test, not an answer to defend.</p></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {hypotheses.map((item) => (
            <button key={item.id} aria-pressed={hypothesis === item.id} disabled={diagnosis !== null} onClick={() => setHypothesis(item.id)} className={cn("border bg-card p-4 text-left text-sm font-medium transition-colors hover:border-primary", hypothesis === item.id ? "border-primary bg-primary/5" : "border-border")}>
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="clues-heading" className="mb-9">
        <div className="mb-4 flex gap-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-foreground font-mono text-xs text-background">2</span>
          <div><h2 id="clues-heading" className="text-2xl">Spend tokens to test it</h2><p className="mt-1 text-sm text-muted-foreground">Each clue costs one token. You cannot inspect everything.</p></div>
        </div>
        {!hypothesis && <p className="mb-4 border-l-2 border-primary bg-secondary px-4 py-3 text-sm">Choose a hypothesis above to begin investigating.</p>}
        <div className="grid gap-3 md:grid-cols-2">
          {investigationClues.map((clue) => {
            const isRevealed = revealed.has(clue.id);
            return isRevealed ? (
              <article key={clue.id} className="border border-primary/50 bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{clue.source}</p><h3 className="mt-1 text-xl">{clue.title}</h3></div>
                  <Unlock className="h-5 w-5 shrink-0 text-primary" />
                </div>
                <p className="mt-4 font-medium leading-relaxed">{clue.result}</p>
                <div className="mt-4 border-t pt-3">
                  <p className={cn("font-mono text-[11px] uppercase tracking-widest", clue.quality === "signal" ? "text-primary" : "text-muted-foreground")}>{qualityLabels[clue.quality]}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{clue.lesson}</p>
                </div>
              </article>
            ) : (
              <button key={clue.id} disabled={!hypothesis || tokens === 0 || diagnosis !== null} onClick={() => setRevealedIds((current) => revealInvestigationClue(current, clue.id))} className="group flex min-h-36 items-center gap-4 border border-dashed bg-muted/40 p-5 text-left transition-colors enabled:hover:border-primary enabled:hover:bg-card disabled:cursor-not-allowed disabled:opacity-55">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border bg-background text-muted-foreground group-enabled:group-hover:text-primary"><LockKeyhole className="h-5 w-5" /></span>
                <span><span className="block font-display text-xl">{clue.title}</span><span className="mt-1 block text-sm text-muted-foreground">{clue.source}</span><span className="mt-3 flex items-center gap-1 font-mono text-[11px] uppercase tracking-widest text-primary"><Search className="h-3.5 w-3.5" />Reveal · 1 token</span></span>
              </button>
            );
          })}
        </div>
        {tokens === 0 && !diagnosis && <p className="mt-4 border-l-2 border-primary bg-secondary px-4 py-3 text-sm">Budget spent. Make the best diagnosis you can with the evidence you chose.</p>}
      </section>

      <section aria-labelledby="diagnosis-heading">
        <div className="mb-4 flex gap-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-foreground font-mono text-xs text-background">3</span>
          <div><h2 id="diagnosis-heading" className="text-2xl">Make your diagnosis</h2><p className="mt-1 text-sm text-muted-foreground">Reveal at least two clues, then choose the explanation that best fits the pattern.</p></div>
        </div>
        <div className="space-y-3">
          {diagnoses.map((item, index) => {
            const picked = diagnosis === item.id;
            const answer = item.id === correctDiagnosis;
            return (
              <button key={item.id} disabled={!canDiagnose || diagnosis !== null} onClick={() => diagnose(item.id)} className={cn("flex w-full items-start gap-3 border-2 bg-card p-4 text-left transition-colors enabled:hover:border-primary disabled:cursor-not-allowed", diagnosis !== null && answer && "border-success bg-success/10", picked && !answer && "border-destructive bg-destructive/10", !canDiagnose && "opacity-50")}>
                <span className={cn("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-xs", diagnosis !== null && answer && "border-success bg-success text-primary-foreground")}>{diagnosis !== null && answer ? <Check className="h-4 w-4" /> : String.fromCharCode(65 + index)}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        {!canDiagnose && <p className="mt-3 text-sm text-muted-foreground">{MINIMUM_CLUES_FOR_DIAGNOSIS - revealedIds.length} more {MINIMUM_CLUES_FOR_DIAGNOSIS - revealedIds.length === 1 ? "clue" : "clues"} needed before you decide.</p>}
        {diagnosis && (
          <Card className="mt-5 border-l-4 border-l-primary">
            <CardContent className="p-5">
              <p className="font-display text-2xl">{diagnosis === correctDiagnosis ? hasStrongSupport ? "Sound, well-supported diagnosis" : "Right conclusion; stronger support is available" : "The evidence points elsewhere"}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {diagnosis === correctDiagnosis
                  ? hasStrongSupport
                    ? "Transactions fell while spending per visit rose, and the market closure matches the timing. Together, those clues explain the weekend-only pattern better than a blanket price problem."
                    : "The strongest support comes from combining transaction data with the nearby market closure. A correct guess is not yet a well-evidenced diagnosis."
                  : "The best explanation must account for fewer transactions, higher spending per visit and a weekend-only change. The nearby market closure fits all three facts; the highlighted answer does."}
              </p>
              <div className="mt-4 border-t pt-4"><p className="font-medium">A sensible next move</p><p className="mt-1 text-sm text-muted-foreground">Test a small weekend-only promotion linked to the market closure. Track transactions, average order value and profit before changing every price.</p></div>
              <Button variant="outline" size="sm" className="mt-5" onClick={reset}><RotateCcw className="h-4 w-4" />Investigate again</Button>
            </CardContent>
          </Card>
        )}
      </section>
    </GameShell>
  );
}
