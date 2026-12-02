import { createFileRoute, Link } from "@tanstack/react-router";
import { Shapes, BarChart2, Search, Newspaper, Coins, Scale, Droplets, DoorClosed, CircleDot, Cable } from "lucide-react";
import { PageHeader } from "@/components/app/AppNav";
import { Card, CardContent } from "@/components/ui/card";
import { meta } from "@/components/app/GameShell";
import { foundationGames } from "@/lib/reasoning-loop";

const foundationIcons = { balance: Scale, jugs: Droplets, "monty-hall": DoorClosed } as const;

export const Route = createFileRoute("/games/")({
  head: () => meta("Reasoning games", "Short visual drills for analysing clues, testing evidence and recognising patterns."),
  component: Games,
});

const games = [
  { to: "/games/token-budget", title: "Investigation budget", desc: "Spend five tokens, uncover the right clues and test a diagnosis.", icon: Coins },
  { to: "/games/mastermind", title: "Mastermind", desc: "Use feedback to narrow a hidden four-colour code.", icon: CircleDot },
  { to: "/games/wire", title: "Broken wire", desc: "Bisect a 100 km cable to isolate the fault quickly.", icon: Cable },
  { to: "/games/evidence", title: "Evidence board", desc: "Connect clues, rule out explanations and solve a mystery.", icon: Search },
  { to: "/games/chart-traps", title: "Chart traps", desc: "Test whether a visual supports the claim being made.", icon: BarChart2 },
  { to: "/games/patterns", title: "Pattern puzzles", desc: "Find the rule, test it and predict what comes next.", icon: Shapes },
  { to: "/games/headlines", title: "Headline check", desc: "Separate what the facts show from what someone claims.", icon: Newspaper },
] as const;

function Games() {
  return (
    <div className="space-y-12">
      <PageHeader eyebrow="Reasoning games" title="Train a thinking muscle, then use it" description="Each core game is a physical puzzle followed by a reasoning bridge: what happened, the model behind it, where it shows up at work, and a lab to apply it." />
      <section>
        <div className="mb-4"><p className="font-mono text-xs uppercase tracking-widest text-primary">Core reasoning engines</p><h2 className="mt-1 text-2xl font-semibold">Game → bridge → applied lab</h2></div>
        <ol className="grid gap-4 lg:grid-cols-3">
          {foundationGames.map((g, i) => { const Icon = foundationIcons[g.id]; return (
            <li key={g.id}><Link to={g.to} className="group block h-full"><Card className="h-full transition-colors group-hover:border-primary"><CardContent className="flex h-full flex-col p-6">
              <div className="flex items-center justify-between"><Icon className="h-7 w-7 text-primary" /><span className="font-mono text-xs text-muted-foreground">0{i + 1}</span></div>
              <p className="mt-5 font-mono text-xs uppercase tracking-widest text-muted-foreground">{g.muscle}</p>
              <p className="mt-1 font-display text-2xl font-semibold">{g.title}</p>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">Model: {g.bridge.model.name}</p>
              <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">Then apply in: <span className="text-foreground">{g.lab.title}</span></p>
            </CardContent></Card></Link></li>
          ); })}
        </ol>
      </section>
      <section>
        <div className="mb-4"><h2 className="text-2xl font-semibold">More drills</h2><p className="mt-1 text-sm text-muted-foreground">Shorter exercises for evidence, patterns and investigation.</p></div>
        <div className="grid gap-4 sm:grid-cols-2">
          {games.map(({ to, title, desc, icon: Icon }) => (
            <Link key={to} to={to}><Card className="h-full transition-colors hover:border-primary"><CardContent className="flex gap-4 p-6">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon className="h-6 w-6" /></div>
              <div><p className="font-display text-xl font-semibold">{title}</p><p className="text-sm text-muted-foreground">{desc}</p></div>
            </CardContent></Card></Link>
          ))}
        </div>
      </section>
    </div>
  );
}
