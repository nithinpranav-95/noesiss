import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, RotateCcw, Send, Undo2 } from "lucide-react";
import { useReducer, useState } from "react";
import { GameShell, meta } from "@/components/app/GameShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { allCodes, createMastermindState, MASTERMIND_COLORS, MASTERMIND_MAX_GUESSES, MASTERMIND_SLOTS, mastermindReducer, remainingCodes, type MastermindColor } from "@/lib/mastermind-game";

export const Route = createFileRoute("/games/mastermind")({ head: () => meta("Mastermind", "Deduce a hidden four-colour sequence through information-rich guesses."), component: Mastermind });

const colorClasses: Record<MastermindColor, string> = { red: "bg-red-500", blue: "bg-blue-500", green: "bg-emerald-500", yellow: "bg-yellow-400", purple: "bg-purple-500", orange: "bg-orange-500" };
const randomSecret = () => Array.from({ length: MASTERMIND_SLOTS }, () => MASTERMIND_COLORS[Math.floor(Math.random() * MASTERMIND_COLORS.length)]!);

function Peg({ color, hidden = false }: { color?: MastermindColor; hidden?: boolean }) {
  return <span className={cn("inline-block h-9 w-9 rounded-full border-2 border-foreground/10 shadow-inner", hidden ? "bg-muted" : color ? colorClasses[color] : "bg-background")} />;
}

function FeedbackSummary({ black, white }: { black: number; white: number }) {
  return <span className="ml-auto text-right text-xs text-muted-foreground"><b className="block text-foreground">{black} exact · {white} misplaced</b><span>Black = position · white = colour</span></span>;
}

function Mastermind() {
  const [state, dispatch] = useReducer(mastermindReducer, undefined, () => createMastermindState(randomSecret()));
  const [reasoningOpen, setReasoningOpen] = useState(false);
  const reset = () => dispatch({ type: "reset", secret: randomSecret() });
  const remaining = remainingCodes(state.guesses);

  return <GameShell title="Mastermind" description="A four-colour code is hidden in the vault. Choose information-rich guesses and crack it within eight turns.">
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <Card><CardContent className="space-y-6 p-6">
        <div className="rounded-lg bg-secondary p-4 text-sm"><p className="font-semibold">How to play</p><ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground"><li>Choose four colours to make a guess.</li><li>Submit it to receive feedback.</li><li>Black means exact colour and position. White means right colour, wrong position.</li><li>Use the feedback to narrow the possible codes within eight guesses.</li></ol></div>
        <div className="flex items-center justify-between"><div><p className="font-mono text-xs uppercase tracking-widest text-primary">Code vault</p><div className="mt-3 flex gap-2">{state.phase === "lost" || state.phase === "won" ? state.secret.map((color, i) => <Peg key={i} color={color} />) : Array.from({ length: MASTERMIND_SLOTS }, (_, i) => <Peg key={i} hidden />)}</div></div><div className="text-right"><p className="text-sm text-muted-foreground">Possible codes</p><p className="font-display text-3xl">{state.phase === "playing" || state.phase === "confirming" ? remaining : 1}</p></div></div>
        <div className="space-y-3" aria-live="polite">{state.guesses.map((guess, index) => <div key={index} className="flex items-center gap-4 rounded-lg border p-3"><span className="w-6 font-mono text-xs text-muted-foreground">{index + 1}</span><div className="flex gap-2">{guess.code.map((color, i) => <Peg key={i} color={color} />)}</div><FeedbackSummary black={guess.feedback.black} white={guess.feedback.white} /></div>)}</div>
        {state.phase === "playing" && <div className="rounded-lg bg-secondary p-4"><p className="mb-3 text-sm text-muted-foreground">Step 1 · Build your four-colour guess</p><div className="mb-4 flex gap-2">{Array.from({ length: MASTERMIND_SLOTS }, (_, i) => <div key={i} className="text-center"><Peg key={i} {...(state.current[i] ? { color: state.current[i] } : {})} /><small className="mt-1 block text-muted-foreground">{i + 1}</small></div>)}</div><div className="flex flex-wrap gap-2">{MASTERMIND_COLORS.map((color) => <button key={color} type="button" aria-label={`Choose ${color}`} onClick={() => dispatch({ type: "pick", color })} className={cn("h-8 w-8 rounded-full shadow-sm transition-transform hover:scale-110", colorClasses[color])} />)}<Button size="sm" variant="outline" disabled={!state.current.length} onClick={() => dispatch({ type: "undo" })}><Undo2 className="h-3 w-3" />Undo</Button></div></div>}
        <div className="flex flex-wrap gap-3"><Button onClick={() => dispatch({ type: "submit" })} disabled={state.current.length !== MASTERMIND_SLOTS || state.phase !== "playing"}><Send className="h-4 w-4" />Submit guess</Button><Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" />New code</Button><span className="self-center text-sm text-muted-foreground">{state.guesses.length} / {MASTERMIND_MAX_GUESSES} guesses</span></div>
        {state.phase === "confirming" && <div className="rounded-lg border border-primary/40 bg-accent/40 p-4"><p className="font-display text-xl">You have used all eight guesses.</p><p className="mt-1 text-sm text-muted-foreground">Review the board, then confirm when you are ready to reveal the code and finish this round.</p><div className="mt-4"><Button onClick={() => dispatch({ type: "confirm-loss" })}>Reveal code and finish</Button></div></div>}
        {state.phase === "won" && <div className="rounded-lg border border-primary/40 bg-accent/40 p-4"><p className="font-display text-xl">Code cracked.</p><p className="mt-1 text-sm text-muted-foreground">You found the sequence in {state.guesses.length} guesses.</p></div>}
        {state.phase === "lost" && <div className="rounded-lg border border-primary/40 bg-accent/40 p-4"><p className="font-display text-xl">The vault stayed locked.</p><p className="mt-1 text-sm text-muted-foreground">Review the feedback pegs to see how the possible codes narrowed.</p></div>}
      </CardContent></Card>
      <Card><CardContent className="space-y-4 p-5"><button type="button" className="flex w-full items-center justify-between text-left font-semibold" onClick={() => setReasoningOpen((open) => !open)} aria-expanded={reasoningOpen}>Reasoning Breakdown<ChevronDown className={cn("h-4 w-4 transition-transform", reasoningOpen && "rotate-180")} /></button>{reasoningOpen && <div className="space-y-3 text-sm text-muted-foreground"><p>Black pegs identify exact matches. White pegs identify colours that belong in the code but sit in the wrong position.</p><p>Each guess filters the candidate space. Prefer a guess that tests several colours and positions at once, even when it may not be the final answer.</p><p className="font-medium text-foreground">{allCodes().length.toLocaleString()} possible four-colour sequences exist when colours can repeat.</p></div>}</CardContent></Card>
    </div>
  </GameShell>;
}
