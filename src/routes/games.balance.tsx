import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useReducer, useState } from "react";
import { ChevronDown, Scale, RotateCcw } from "lucide-react";
import { GameShell, meta } from "@/components/app/GameShell";
import { ReasoningBridge } from "@/components/app/ReasoningBridge";
import { useGameSave } from "@/lib/use-game-save";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  BALANCE_COIN_COUNT,
  BALANCE_WEIGHINGS,
  remainingSuspects,
  verdict,
  balanceGameReducer,
  createBalanceGameState,
} from "@/lib/balance-game";

export const Route = createFileRoute("/games/balance")({
  head: () => meta("Counterfeit coin", "Find the one heavier coin among nine using only two weighings."),
  component: BalanceGame,
});

const coins = Array.from({ length: BALANCE_COIN_COUNT }, (_, i) => i);
const resultText = { "left-heavy": "Left pan is heavier", "right-heavy": "Right pan is heavier", balanced: "The pans balance" };

function BalanceGame() {
  const [state, dispatch] = useReducer(balanceGameReducer, undefined, () => createBalanceGameState(Math.floor(Math.random() * BALANCE_COIN_COUNT)));
  const [reasoningOpen, setReasoningOpen] = useState(false);
  const [selectedCoin, setSelectedCoin] = useState<number | null>(null);
  const { fake, placement, history, accused, phase, animation } = state;
  const reset = () => { dispatch({ type: "reset", fake: Math.floor(Math.random() * BALANCE_COIN_COUNT) }); setSelectedCoin(null); };
  useEffect(() => {
    if (animation !== "weighing") return;
    const timer = window.setTimeout(() => dispatch({ type: "finish-animation" }), 700);
    return () => window.clearTimeout(timer);
  }, [animation]);

  const last = history[history.length - 1];
  const tilt = last ? (last.result === "left-heavy" ? -8 : last.result === "right-heavy" ? 8 : 0) : 0;
  const left = coins.filter((c) => placement[c] === "left");
  const right = coins.filter((c) => placement[c] === "right");
  const outOfWeighings = history.length >= BALANCE_WEIGHINGS;
  const done = phase === "complete" && accused !== null;
  const result = done ? verdict(history, accused, fake) : null;
  const suspects = remainingSuspects(history);

  const saveGame = useGameSave("balance");
  useEffect(() => {
    if (!result) return;
    saveGame(result.proven ? 5 : result.correct ? 3 : 1, { proven: result.proven, correct: result.correct, weighings: history.length });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const doWeigh = () => { dispatch({ type: "weigh" }); setSelectedCoin(null); };

  const Pan = ({ items, label }: { items: number[]; label: string }) => (
    <div className="flex w-32 flex-col items-center sm:w-40">
      <div className="flex min-h-10 flex-wrap justify-center gap-1">
        {items.map((c) => <span key={c} className="grid h-8 w-8 place-items-center rounded-full border-2 border-primary/60 bg-accent text-xs font-semibold">{c + 1}</span>)}
      </div>
      <div className="mt-1 h-2 w-full rounded-full bg-foreground" />
      <p className="mt-1 font-mono text-xs text-muted-foreground">{label}</p>
    </div>
  );

  return (
    <GameShell title="Counterfeit coin" description="Nine coins look identical. One is a slightly heavier fake. You have a balance scale and two weighings. Find it — and prove it.">
      <Card>
        <CardContent className="space-y-6 p-6">
          <div className="flex flex-col items-center">
            <div className="flex items-end justify-center gap-6 transition-transform duration-700 ease-out" style={{ transform: `rotate(${tilt}deg)` }}>
              <Pan items={last && !Object.keys(placement).length ? last.left : left} label="Left" />
              <Pan items={last && !Object.keys(placement).length ? last.right : right} label="Right" />
            </div>
            <div className="h-16 w-2 rounded bg-foreground" />
            <div className="h-2 w-24 rounded bg-foreground" />
            <p className="mt-3 font-display text-lg" aria-live="polite">{last ? resultText[last.result] : "Place coins on the pans, then weigh."}</p>
          </div>

          <div>
            <p className="mb-2 text-sm text-muted-foreground">Select a coin, then choose where to place it.</p>
            <div className="grid max-w-xl grid-cols-9 gap-2">
              {coins.map((c) => (
                <button key={c} type="button" onClick={() => setSelectedCoin(c)} aria-label={`Select coin ${c + 1}, currently ${placement[c] ?? "on table"}`} aria-pressed={selectedCoin === c}
                className={cn("touch-manipulation select-none grid aspect-square place-items-center rounded-full border-2 text-sm font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring outline-hidden",
                    selectedCoin === c ? "ring-3 ring-primary ring-offset-2" : "",
                    placement[c] === "left" ? "border-primary bg-primary text-primary-foreground" : placement[c] === "right" ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-primary")}>
                  {c + 1}
                </button>
              ))}
            </div>
            {selectedCoin !== null && phase === "placing" && <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border bg-secondary p-3"><span className="mr-2 text-sm font-medium">Coin {selectedCoin + 1}</span><Button size="sm" onClick={() => { dispatch({ type: "place-coin", coin: selectedCoin, side: "left" }); setSelectedCoin(null); }}>Left pan</Button><Button size="sm" variant="outline" onClick={() => { dispatch({ type: "place-coin", coin: selectedCoin, side: "right" }); setSelectedCoin(null); }}>Right pan</Button><Button size="sm" variant="ghost" onClick={() => { dispatch({ type: "place-coin", coin: selectedCoin, side: "table" }); setSelectedCoin(null); }}>Table</Button></div>}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={doWeigh} disabled={outOfWeighings || done || animation === "weighing" || (!left.length && !right.length)}><Scale className="h-4 w-4" />Weigh ({BALANCE_WEIGHINGS - history.length} left)</Button>
            <Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" />New coins</Button>
          </div>

          {history.length > 0 && (
            <ol className="space-y-1 text-sm">
              {history.map((w, i) => (
                <li key={i} className="font-mono">Weighing {i + 1}: [{w.left.map((c) => c + 1).join(", ") || "—"}] vs [{w.right.map((c) => c + 1).join(", ") || "—"}] → {resultText[w.result]}</li>
              ))}
            </ol>
          )}

          {!done && phase === "deduction" && (
            <div className="border-t pt-4">
              <p className="mb-2 font-display text-lg">Which coin is the fake?</p>
              <div className="flex flex-wrap gap-2">
                {coins.map((c) => <Button key={c} size="sm" variant="outline" onClick={() => dispatch({ type: "accuse", coin: c })}>Accuse {c + 1}</Button>)}
              </div>
            </div>
          )}

          {result && fake !== null && (
            <div className="space-y-3 rounded-lg border border-primary/40 bg-accent/40 p-4">
              <p className="font-display text-xl">
                {result.proven ? "Solved and proven." : result.correct ? "Right coin — but you guessed." : `Not quite. The fake was coin ${fake + 1}.`}
              </p>
              {!result.proven && <p className="text-sm">Your evidence still left {suspects.length} possible coin{suspects.length === 1 ? "" : "s"}: {suspects.map((c) => c + 1).join(", ")}.</p>}
              <button type="button" className="flex w-full items-center justify-between border-t pt-3 text-left text-sm font-semibold" onClick={() => setReasoningOpen((open) => !open)} aria-expanded={reasoningOpen}>Reasoning Breakdown <ChevronDown className={cn("h-4 w-4 transition-transform", reasoningOpen && "rotate-180")} /></button>
              {reasoningOpen && <div className="space-y-2 text-sm"><p>A scale has three outcomes — left, right, balanced — so each weighing can split suspects into <em>three</em> groups, not two. Weigh 3 vs 3: whichever way it falls, you&apos;re left with 3 suspects. Weigh 1 vs 1 from those: again, one answer. 9 → 3 → 1.</p><p>Ask which check splits your possibilities most evenly. This mental model applies to debugging, diagnosis and investigation.</p></div>}
            </div>
          )}
        </CardContent>
      </Card>
      {done && <ReasoningBridge gameId="balance" />}
    </GameShell>
  );
}
