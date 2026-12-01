import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { DoorClosed, Car, Goal, RotateCcw } from "lucide-react";
import { GameShell, meta } from "@/components/app/GameShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { hostOpens, simulate, switchTarget } from "@/lib/monty-hall";

export const Route = createFileRoute("/games/monty-hall")({
  head: () => meta("Three doors", "Pick a door, watch the host open one, then decide: stay or switch?"),
  component: MontyHall,
});

type Tally = { stay: [number, number]; switch: [number, number] };

function MontyHall() {
  const [car, setCar] = useState<number | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [opened, setOpened] = useState<number | null>(null);
  const [final, setFinal] = useState<{ door: number; switched: boolean } | null>(null);
  const [tally, setTally] = useState<Tally>({ stay: [0, 0], switch: [0, 0] });
  const [sim, setSim] = useState<{ stayWins: number; switchWins: number } | null>(null);

  const choose = (d: number) => {
    if (pick !== null) return;
    const c = Math.floor(Math.random() * 3);
    setCar(c); setPick(d); setOpened(hostOpens(d, c));
  };
  const decide = (switched: boolean) => {
    if (pick === null || opened === null || car === null) return;
    const door = switched ? switchTarget(pick, opened) : pick;
    setFinal({ door, switched });
    setTally((t) => { const k = switched ? "switch" : "stay"; const [w, n] = t[k]; return { ...t, [k]: [w + (door === car ? 1 : 0), n + 1] }; });
  };
  const again = () => { setCar(null); setPick(null); setOpened(null); setFinal(null); };
  const won = final !== null && final.door === car;
  const pct = (w: number, n: number) => (n ? Math.round((w / n) * 100) : 0);

  return (
    <GameShell title="Three doors" description="A car hides behind one door, goats behind the other two. Pick one. The host — who knows where the car is — opens a goat door. Stay or switch?">
      <Card><CardContent className="space-y-6 p-6">
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((d) => {
            const revealed = d === opened || final !== null;
            return (
              <button key={d} type="button" onClick={() => choose(d)} disabled={pick !== null} aria-label={`Door ${d + 1}`}
                className={cn("flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-lg border-2 transition-colors outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                  d === (final?.door ?? pick) ? "border-primary bg-accent" : "border-border bg-card", pick === null && "hover:border-primary")}>
                {revealed ? (d === car ? <Car className="h-10 w-10 text-primary" /> : <Goal className="h-10 w-10 text-muted-foreground" />) : <DoorClosed className="h-10 w-10" />}
                <span className="font-mono text-sm">Door {d + 1}{revealed ? (d === car ? " · car" : " · goat") : ""}</span>
              </button>
            );
          })}
        </div>
        <p className="font-display text-lg" aria-live="polite">
          {pick === null ? "Pick a door." : final ? (won ? "You won the car!" : "A goat. Unlucky — or was it?") : `The host opens door ${(opened ?? 0) + 1}: a goat. Stay with door ${pick + 1}, or switch?`}
        </p>
        {pick !== null && !final && (
          <div className="flex gap-3"><Button variant="outline" onClick={() => decide(false)}>Stay</Button><Button onClick={() => decide(true)}>Switch</Button></div>
        )}
        {final && <Button variant="outline" onClick={again}><RotateCcw className="h-4 w-4" />Play again</Button>}

        <div className="space-y-2 border-t pt-4 text-sm">
          <p className="font-semibold">Your rounds</p>
          <p className="font-mono">Stayed: {tally.stay[0]}/{tally.stay[1]} won ({pct(...tally.stay)}%) · Switched: {tally.switch[0]}/{tally.switch[1]} won ({pct(...tally.switch)}%)</p>
          <Button size="sm" variant="ghost" onClick={() => setSim(simulate(1000))}>Simulate 1,000 rounds</Button>
          {sim && (
            <div className="space-y-2">
              {([["Always stay", sim.stayWins], ["Always switch", sim.switchWins]] as const).map(([label, w]) => (
                <div key={label}>
                  <p className="font-mono text-xs">{label}: {w / 10}% wins</p>
                  <div className="h-3 w-full rounded-full bg-muted"><div className="h-3 rounded-full bg-primary transition-all duration-700" style={{ width: `${w / 10}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </div>

        {final && (
          <div className="space-y-2 rounded-lg border border-primary/40 bg-accent/40 p-4 text-sm">
            <p className="font-semibold">The reasoning bridge</p>
            <p>Your first pick is right 1 time in 3. The host never opens the car, so he can't change that. The other 2 in 3 chances pile onto the one door he left shut. Switching wins 2/3 of the time.</p>
            <p>Real life: new information should update your odds. When someone who knows more rules options out, it tells you something — don't cling to a first guess just because it was yours.</p>
          </div>
        )}
      </CardContent></Card>
    </GameShell>
  );
}
