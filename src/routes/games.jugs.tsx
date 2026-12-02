import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { GameShell, meta } from "@/components/app/GameShell";
import { ReasoningBridge } from "@/components/app/ReasoningBridge";
import { useGameSave } from "@/lib/use-game-save";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { applyJug, BIG, OPTIMAL_MOVES, SMALL, solved, TARGET, type JugAction, type Jugs } from "@/lib/jugs-game";

export const Route = createFileRoute("/games/jugs")({
  head: () => meta("Water jugs", "Measure exactly 4 litres using only a 3-litre and a 5-litre jug."),
  component: JugsGame,
});

function Jug({ label, cap, value }: { label: string; cap: number; value: number }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-24 overflow-hidden rounded-b-2xl border-4 border-t-0 border-foreground bg-card" style={{ height: cap * 32 }}>
        <div className="absolute inset-x-0 bottom-0 bg-primary/70 transition-all duration-700 ease-out" style={{ height: `${(value / cap) * 100}%` }} />
        {Array.from({ length: cap - 1 }, (_, i) => <div key={i} className="absolute left-0 w-3 border-t border-foreground/50" style={{ bottom: (i + 1) * 32 }} />)}
      </div>
      <p className="font-mono text-sm">{label}: {value} / {cap} L</p>
    </div>
  );
}

function JugsGame() {
  const [s, setS] = useState<Jugs>({ small: 0, big: 0 });
  const [moves, setMoves] = useState<string[]>([]);
  const done = solved(s);
  const act = (a: JugAction, text: string) => { if (done) return; setS((p) => applyJug(p, a)); setMoves((m) => [...m, text]); };
  const reset = () => { setS({ small: 0, big: 0 }); setMoves([]); };
  const saveGame = useGameSave("jugs");
  useEffect(() => {
    if (!done) return;
    saveGame(moves.length <= OPTIMAL_MOVES ? 5 : moves.length <= OPTIMAL_MOVES + 4 ? 4 : 3, { moves: moves.length, optimal: OPTIMAL_MOVES });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  return (
    <GameShell title="Water jugs" description={`You have a ${SMALL}-litre jug, a ${BIG}-litre jug and a tap. No markings. Get exactly ${TARGET} litres in the big jug.`}>
      <Card><CardContent className="space-y-6 p-6">
        <div className="flex items-end justify-center gap-10">
          <Jug label="Small" cap={SMALL} value={s.small} />
          <Jug label="Big" cap={BIG} value={s.big} />
        </div>
        <p className="text-center font-display text-lg" aria-live="polite">{done ? `Exactly ${TARGET} litres!` : `Moves: ${moves.length}`}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <Button variant="outline" onClick={() => act("fill-small", "Fill small")}>Fill small</Button>
          <Button variant="outline" onClick={() => act("empty-small", "Empty small")}>Empty small</Button>
          <Button variant="outline" onClick={() => act("pour-small-big", "Pour small → big")}>Pour small → big</Button>
          <Button variant="outline" onClick={() => act("fill-big", "Fill big")}>Fill big</Button>
          <Button variant="outline" onClick={() => act("empty-big", "Empty big")}>Empty big</Button>
          <Button variant="outline" onClick={() => act("pour-big-small", "Pour big → small")}>Pour big → small</Button>
        </div>
        <Button variant="ghost" onClick={reset}><RotateCcw className="h-4 w-4" />Start over</Button>
        {moves.length > 0 && <ol className="list-decimal pl-6 font-mono text-sm">{moves.map((m, i) => <li key={i}>{m}</li>)}</ol>}
        {done && (
          <div className="space-y-2 rounded-lg border border-primary/40 bg-accent/40 p-4 text-sm">
            <p className="font-display text-xl">{moves.length <= OPTIMAL_MOVES ? "Solved in the fewest moves." : `Solved in ${moves.length} moves — the best is ${OPTIMAL_MOVES}.`}</p>
            <p className="text-sm text-muted-foreground">Read the reasoning bridge below, then apply the model.</p>
          </div>
        )}
      </CardContent></Card>
      {done && <ReasoningBridge gameId="jugs" />}
    </GameShell>
  );
}
