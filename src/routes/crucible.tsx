import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { meta } from "@/components/app/GameShell";
import { PageHeader } from "@/components/app/AppNav";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { VoiceButton } from "@/components/app/VoiceButton";
import { useIdeas } from "@/components/app/IdeaVault";
import { createIdeaServer, crucibleQuestionServer, updateCrucibleServer } from "@/lib/ideas.functions";
import { crucibleStages, statusLabels, type CrucibleEntry, type IdeaStatus } from "@/lib/ideas";
import { getLearnerId } from "@/lib/learner";

export const Route = createFileRoute("/crucible")({
  validateSearch: (s: Record<string, unknown>): { idea?: string } => (typeof s["idea"] === "string" ? { idea: s["idea"] } : {}),
  head: () => meta("The Crucible", "Stress-test a real idea in three sharp questions: the fatal assumption, the pre-mortem and the antifragile pivot."),
  component: Crucible,
});

function Crucible() {
  const { idea: ideaId } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data, isLoading } = useIdeas();
  const idea = data?.ideas.find((i) => i.id === ideaId) ?? null;
  const [title, setTitle] = useState(""); const [body, setBody] = useState(""); const [answer, setAnswer] = useState("");
  const create = useMutation({ mutationFn: useServerFn(createIdeaServer), onSuccess: async (r: Awaited<ReturnType<typeof createIdeaServer>>) => { await qc.invalidateQueries({ queryKey: ["ideas"] }); if (r.idea) void navigate({ to: "/crucible", search: { idea: r.idea.id } }); } });
  const update = useMutation({ mutationFn: useServerFn(updateCrucibleServer), onSuccess: () => { setAnswer(""); return qc.invalidateQueries({ queryKey: ["ideas"] }); } });
  const ask = useMutation({ mutationFn: useServerFn(crucibleQuestionServer) });
  const stageIndex = idea?.crucible.length ?? 0;
  const done = !!idea && (idea.status === "hardened" || idea.status === "graveyard");
  const askMutate = ask.mutate;
  useEffect(() => {
    if (idea && !done) askMutate({ data: { idea: `${idea.title}\n${idea.body}`, stageIndex, history: idea.crucible.map(({ question, answer: a }) => ({ question, answer: a })) } });
  }, [idea?.id, stageIndex, done]); // eslint-disable-line react-hooks/exhaustive-deps
  const stage = crucibleStages[stageIndex];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="The Crucible" title="Stress-test a real idea" description="Three sharp questions. No answers from us — every insight stays yours." />
      {ideaId && isLoading ? <p role="status" className="text-muted-foreground">Loading idea…</p> : !idea ? (
        <Card><CardContent className="space-y-4 p-6">
          {ideaId && <p className="text-sm text-muted-foreground">That idea isn't on this device. Start a new one below.</p>}
          <label className="block space-y-1.5"><span className="text-sm font-medium">Name your idea</span><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A neighbourhood tool library" maxLength={160} /></label>
          <label className="block space-y-1.5"><span className="text-sm font-medium">Describe it</span><Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder="Who it's for, how it works, why now…" /></label>
          <div className="flex flex-wrap gap-3"><Button disabled={!title.trim() || create.isPending} onClick={() => create.mutate({ data: { learnerId: getLearnerId(), title: title.trim(), body, source: "manual" } })}>{create.isPending ? "Saving…" : "Enter the Crucible"}</Button><VoiceButton value={body} onChange={setBody} /></div>
          {create.data && !create.data.idea && <p className="text-sm text-destructive">Couldn't save the idea — try again.</p>}
        </CardContent></Card>
      ) : (
        <>
          <Card><CardContent className="p-6"><p className="font-mono text-xs uppercase tracking-widest text-primary">{statusLabels[idea.status as IdeaStatus] ?? idea.status}</p><h2 className="mt-1 text-2xl font-semibold">{idea.title}</h2>{idea.body && <p className="mt-2 whitespace-pre-line text-muted-foreground">{idea.body}</p>}</CardContent></Card>
          <ol className="space-y-4">
            {idea.crucible.map((c, i) => (
              <li key={i} className="rounded-xl border bg-card p-5"><p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{i + 1}. {c.stage}</p><p className="mt-2 font-display text-lg">{c.question}</p><p className="mt-2 whitespace-pre-line border-l-2 border-primary pl-3">{c.answer}</p></li>
            ))}
          </ol>
          {done ? (
            <Card><CardContent className="space-y-3 p-6"><h2 className="text-xl font-semibold">{idea.status === "hardened" ? "Hardened — this idea survived the Crucible." : "Retired honestly — hours of wasted work avoided."}</h2><Link to="/progress" className="text-sm text-primary underline underline-offset-4">Back to your Idea Vault</Link></CardContent></Card>
          ) : stage && (
            <Card><CardContent className="space-y-4 p-6">
              <p className="font-mono text-xs uppercase tracking-widest text-primary">Stage {stageIndex + 1} of 3 · {stage.title}</p>
              <p className="font-display text-xl" aria-live="polite">{ask.isPending || !ask.data ? "Sharpening the question…" : ask.data.text}</p>
              <Textarea aria-label="Your answer" value={answer} onChange={(e) => setAnswer(e.target.value)} rows={4} disabled={!ask.data || ask.isPending || update.isPending} />
              <div className="flex flex-wrap gap-3">
                <Button disabled={!answer.trim() || !ask.data || ask.isPending || update.isPending} onClick={() => { const next: CrucibleEntry[] = [...idea.crucible, { stage: stage.title, question: ask.data!.text, answer: answer.trim() }]; update.mutate({ data: { learnerId: getLearnerId(), id: idea.id, crucible: next, killed: false } }); }}>Answer</Button>
                <VoiceButton value={answer} onChange={setAnswer} disabled={!ask.data} />
                <Button variant="ghost" disabled={update.isPending} onClick={() => update.mutate({ data: { learnerId: getLearnerId(), id: idea.id, crucible: idea.crucible, killed: true } })}>Retire this idea</Button>
              </div>
            </CardContent></Card>
          )}
        </>
      )}
    </div>
  );
}
