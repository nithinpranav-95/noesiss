import { createFileRoute, Link } from "@tanstack/react-router";
import { Shapes, BarChart2, Search, Newspaper, Coins, Scale, Droplets, DoorClosed, CircleDot, Cable } from "lucide-react";
import { PageHeader } from "@/components/app/AppNav";
import { Card, CardContent } from "@/components/ui/card";
import { meta } from "@/components/app/GameShell";

export const Route = createFileRoute("/games/")({
  head: () => meta("Reasoning games", "Short visual drills for analysing clues, testing evidence and recognising patterns."),
  component: Games,
});

const games = [
  { to: "/games/token-budget", title: "Investigation budget", desc: "Spend five tokens, uncover the right clues and test a diagnosis.", icon: Coins },
  { to: "/games/balance", title: "Counterfeit coin", desc: "Nine coins, one fake, two weighings. Find it and prove it.", icon: Scale },
  { to: "/games/mastermind", title: "Mastermind", desc: "Use feedback to narrow a hidden four-colour code.", icon: CircleDot },
  { to: "/games/wire", title: "Broken wire", desc: "Bisect a 100 km cable to isolate the fault quickly.", icon: Cable },
  { to: "/games/jugs", title: "Water jugs", desc: "A 3L and a 5L jug. Measure exactly 4 litres.", icon: Droplets },
  { to: "/games/monty-hall", title: "Three doors", desc: "Pick a door, the host opens one. Stay or switch?", icon: DoorClosed },
  { to: "/games/evidence", title: "Evidence board", desc: "Connect clues, rule out explanations and solve a mystery.", icon: Search },
  { to: "/games/chart-traps", title: "Chart traps", desc: "Test whether a visual supports the claim being made.", icon: BarChart2 },
  { to: "/games/patterns", title: "Pattern puzzles", desc: "Find the rule, test it and predict what comes next.", icon: Shapes },
  { to: "/games/headlines", title: "Headline check", desc: "Separate what the facts show from what someone claims.", icon: Newspaper },
] as const;

function Games() {
  return (
    <div>
      <PageHeader eyebrow="Reasoning games" title="Train your investigative eye" description="Short drills for the habits behind good problem-solving: notice patterns, question evidence and test alternative explanations." />
      <div className="grid gap-4 sm:grid-cols-2">
        {games.map(({ to, title, desc, icon: Icon }) => (
          <Link key={to} to={to}><Card className="h-full transition-colors hover:border-primary"><CardContent className="flex gap-4 p-6">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon className="h-6 w-6" /></div>
            <div><p className="font-display text-xl font-semibold">{title}</p><p className="text-sm text-muted-foreground">{desc}</p></div>
          </CardContent></Card></Link>
        ))}
      </div>
    </div>
  );
}
