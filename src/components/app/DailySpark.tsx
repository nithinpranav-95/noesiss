import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { VoiceButton } from "@/components/app/VoiceButton";
import { createIdeaServer, sparkReplyServer } from "@/lib/ideas.functions";
import { dailySparkPrompt } from "@/lib/ideas";
import { getLearnerId } from "@/lib/learner";

export function DailySpark() {
  const [prompt, setPrompt] = useState<string | null>(null);
  useEffect(() => setPrompt(dailySparkPrompt(new Date())), []);
  const [idea, setIdea] = useState("");
  const qc = useQueryClient();
  const reply = useMutation({ mutationFn: useServerFn(sparkReplyServer) });
  const save = useMutation({ mutationFn: useServerFn(createIdeaServer), onSuccess: () => qc.invalidateQueries({ queryKey: ["ideas"] }) });
  if (!prompt) return null;
  return (
    <section aria-label="Daily creative spark" className="rounded-xl border bg-card p-6">
      <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-primary"><Sparkles className="h-4 w-4" />Daily creative spark · 3 min</p>
      <h2 className="mt-3 font-display text-2xl leading-snug">{prompt}</h2>
      <div className="mt-4 space-y-3">
        <Textarea aria-label="Your raw idea" value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="Your rawest, silliest first idea…" rows={3} disabled={reply.isPending} />
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => reply.mutate({ data: { prompt, idea } })} disabled={!idea.trim() || reply.isPending}>{reply.isPending ? "Sparring…" : "Spar with it"}</Button>
          <VoiceButton value={idea} onChange={setIdea} disabled={reply.isPending} />
        </div>
        {reply.data && (
          <div className="rounded-lg border-l-4 border-primary bg-secondary/60 p-4">
            <p className="text-base">{reply.data.text}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              {save.data?.idea ? <span className="text-muted-foreground">Saved to your Idea Vault. <Link to="/crucible" search={{ idea: save.data.idea.id }} className="text-primary underline underline-offset-4">Stress-test it</Link></span>
                : <Button variant="outline" size="sm" disabled={save.isPending} onClick={() => save.mutate({ data: { learnerId: getLearnerId(), title: idea.trim().slice(0, 120), body: `${prompt}\n\n${idea.trim()}`, source: "spark" } })}>Save to Vault</Button>}
              {save.isSuccess && !save.data?.idea && <span className="text-destructive">Couldn't save — try again.</span>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
