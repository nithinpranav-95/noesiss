import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Lightbulb, RotateCcw, Send, Zap } from "lucide-react";
import { toast } from "sonner";
import { critiqueApproachServer, reviewTwistServer } from "@/lib/problem-lab.functions";
import { emptyOpenPractice, type OpenPracticeState } from "@/lib/practice-session";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { VoiceButton } from "@/components/app/VoiceButton";
import { ReasoningStandards } from "@/components/app/ReasoningStandards";

const prompts = ["What is the real problem, in measurable terms?", "What are you assuming?", "What would you check first, and what would prove you wrong?"];

type CompleteResult = { score: number; feedback: unknown; answers: { stage: string; technique: string | null; answer: string; sound: boolean }[]; adaptability?: number };
export function OpenPractice({ scenario, socratic, onNext, state, onChange, onComplete, nextTitle, saved }: { scenario: string; socratic: boolean; onNext: () => void; state: OpenPracticeState; onChange: (state: OpenPracticeState) => void; onComplete?: (r: CompleteResult) => void; nextTitle?: string | undefined; saved?: "idle" | "saving" | "saved" | "error" }) {
  const critiqueFn = useServerFn(critiqueApproachServer);
  const twistFn = useServerFn(reviewTwistServer);
  const { approach, revision, critique, review } = state;
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const r = await critiqueFn({ data: { scenario, approach } });
      if (r.critique) {
        onChange({ ...state, critique: r.critique });
        if (!socratic) onComplete?.({ score: r.critique.score, feedback: r.critique, answers: [{ stage: "Approach", technique: r.critique.technique, answer: approach, sound: r.critique.score >= 3 }] });
      } else toast.error(r.error ?? "Couldn't review your approach.");
    } catch { toast.error("Write at least a sentence or two, then try again."); } finally { setBusy(false); }
  }
  async function submitRevision() {
    if (!critique) return;
    setBusy(true);
    try {
      const r = await twistFn({ data: { scenario, approach, twist: critique.twist, revision } });
      if (r.review) {
        onChange({ ...state, review: r.review });
        onComplete?.({ score: Math.round(((critique.score + r.review.adaptabilityScore) / 2) * 10) / 10, adaptability: r.review.adaptabilityScore, feedback: { critique, review: r.review },
          answers: [{ stage: "Approach", technique: critique.technique, answer: approach, sound: critique.score >= 3 }, { stage: "Revision", technique: null, answer: revision, sound: r.review.adaptabilityScore >= 3 }] });
      } else toast.error(r.error ?? "Couldn't review your revision.");
    } catch { toast.error("Write at least a sentence or two, then try again."); } finally { setBusy(false); }
  }
  function restart() { onChange(emptyOpenPractice()); }

  return (
    <div className="space-y-6">
      <Card><CardContent className="space-y-4 p-6 sm:p-8">
        <p className="font-mono text-xs uppercase tracking-widest text-primary">Your first approach</p>
        <h2 className="text-2xl font-semibold leading-snug">How would you tackle this? Describe your first moves in your own words.</h2>
        <ul className="space-y-1 text-sm text-muted-foreground">{prompts.map((p) => <li key={p} className="flex gap-2"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{p}</li>)}</ul>
        <Textarea aria-label="Your approach" value={approach} onChange={(e) => onChange({ ...state, approach: e.target.value })} disabled={!!critique || busy} rows={6} placeholder="First I would…" />
        {!critique && <div className="flex flex-wrap justify-between gap-3"><VoiceButton value={approach} onChange={(v) => onChange({ ...state, approach: v })} disabled={busy} /><Button className="ml-auto" onClick={submit} disabled={busy || approach.trim().length < 10}><Send className="h-4 w-4" />{busy ? "Reviewing…" : "Get feedback"}</Button></div>}
      </CardContent></Card>

      {critique && <Card><CardContent className="space-y-5 p-6 sm:p-8">
        <div className="flex items-baseline justify-between gap-4"><h2 className="text-2xl font-semibold">Coach's review</h2><p className="text-3xl font-semibold">{critique.score}<span className="text-base font-normal text-muted-foreground"> / 5</span></p></div>
        <Section title="What was sound" items={critique.strengths} />
        <Section title="Blind spots" items={critique.blindSpots} />
        <div className="rounded-lg border-l-4 border-primary bg-secondary p-4">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Technique: {critique.technique}</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{critique.techniqueWalkthrough.map((s) => <li key={s}>{s}</li>)}</ol>
        </div>
        <div><p className="font-medium">A stronger first move</p><p className="mt-1 text-sm text-muted-foreground">{critique.betterFirstMove}</p></div>
        <ReasoningStandards />
      </CardContent></Card>}

      {critique && socratic && <Card><CardContent className="space-y-4 p-6 sm:p-8">
        <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-primary"><Zap className="h-4 w-4" />New information</p>
        <p className="text-lg leading-relaxed">{critique.twist}</p>
        <Textarea aria-label="Your revised approach" value={revision} onChange={(e) => onChange({ ...state, revision: e.target.value })} disabled={!!review || busy} rows={5} placeholder="Given this, I would now…" />
        {!review && <div className="flex flex-wrap justify-between gap-3"><VoiceButton value={revision} onChange={(v) => onChange({ ...state, revision: v })} disabled={busy} /><Button className="ml-auto" onClick={submitRevision} disabled={busy || revision.trim().length < 10}><Send className="h-4 w-4" />{busy ? "Reviewing…" : "Submit revision"}</Button></div>}
        {review && <div className="space-y-3 rounded-lg bg-secondary p-4">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Adaptability {review.adaptabilityScore} / 5</p>
          <p className="text-sm"><span className="font-medium">What improved: </span>{review.whatImproved}</p>
          <p className="text-sm"><span className="font-medium">Still missing: </span>{review.stillMissing}</p>
          <p className="text-sm"><span className="font-medium">Key lesson: </span>{review.keyLesson}</p>
        </div>}
      </CardContent></Card>}

      {critique && (!socratic || review) && saved && saved !== "idle" && <p role="status" className="text-center text-xs text-muted-foreground">{saved === "saving" ? "Saving to your progress…" : saved === "saved" ? "Saved to your progress." : "Couldn't save this session."}</p>}
      {critique && (!socratic || review) && nextTitle && <p className="rounded-lg border-l-4 border-primary bg-secondary p-3 text-sm"><span className="font-medium">Recommended next: </span>{nextTitle}</p>}
      {critique && (!socratic || review) && <div className="flex flex-wrap justify-center gap-3">
        <Button variant="outline" onClick={restart}><RotateCcw className="h-4 w-4" />Try again</Button>
        <Button onClick={() => { restart(); onNext(); }}>Next challenge <ArrowRight className="h-4 w-4" /></Button>
      </div>}
    </div>
  );
}

function Section({ title, items }: { title: string; items: string[] }) {
  return <div><p className="font-medium">{title}</p><ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{items.map((i) => <li key={i}>{i}</li>)}</ul></div>;
}
