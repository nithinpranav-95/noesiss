import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, PenLine, RotateCcw, Send, Sparkles, Target } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { VoiceButton } from "@/components/app/VoiceButton";
import { OpenPractice } from "@/components/app/OpenPractice";
import { useServerFn } from "@tanstack/react-start";
import { generateProblemLabChallengeServer, pickLibraryChallengeServer, reviewStepAnswerServer } from "@/lib/problem-lab.functions";
import { saveSessionServer } from "@/lib/progress.functions";
import { getLearnerId } from "@/lib/learner";
import { isPathway, pathwayLabel, type Pathway } from "@/lib/pathways";
import { PathwayBrowser, frameworkName } from "@/components/app/PathwayBrowser";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppNav";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { meta } from "@/components/app/GameShell";
import { getProblemLabLlmFeedback, type ProblemLabLlmFeedback } from "@/lib/placeholders";
import { emptyOpenPractice, emptyOwnAnswer, type OwnAnswer, readPracticeSession, savePracticeSession, type Challenge, type PracticeMode } from "@/lib/practice-session";

export const Route = createFileRoute("/practice")({
  head: () => meta("Problem lab", "Practise defining problems, finding causes and choosing sensible next steps."),
  validateSearch: (search: Record<string, unknown>): { mode?: Mode; fresh?: boolean; pathway?: Pathway; problem?: string } => {
    const m = search["mode"];
    const pw = search["pathway"];
    const pr = search["problem"];
    const extra = { ...(isPathway(pw) ? { pathway: pw } : {}), ...(typeof pr === "string" && pr ? { problem: pr } : {}) };
    const fresh = search["fresh"] === true || search["fresh"] === "true" || search["fresh"] === 1 || search["fresh"] === "1";
    return { ...extra, ...(m === "critique" || m === "socratic" || m === "guided" ? { mode: m } : {}), ...(fresh ? { fresh: true } : {}) };
  },
  component: ProblemLab,
});

type Mode = PracticeMode;
const modes: { id: Mode; label: string; hint: string }[] = [
  { id: "guided", label: "Guided steps", hint: "Pick the best option at each step" },
  { id: "critique", label: "Open critique", hint: "Write your approach, get a deep review" },
  { id: "socratic", label: "Socratic drill", hint: "Write, get reviewed, then adapt to a twist" },
];

const starterChallenges: Challenge[] = [
  {
    id: "cafe", title: "The weekend sales dip",
    scenario: "A café's weekend revenue has fallen 20% for three weeks. Weekday sales are stable. The owner wants to cut every price by 15% immediately.",
    steps: [
      { stage: "Define", prompt: "Which question defines the problem most usefully?", technique: "Problem framing",
        options: ["How can we cut prices across the menu?", "What changed in weekend customer numbers or spending per visit?", "Who is responsible for the bad results?"], answer: 1,
        explanation: "Revenue depends on both customer volume and spending per visit. Defining those parts creates something specific to investigate." },
      { stage: "Diagnose", prompt: "Which evidence would best narrow down the cause?", technique: "Issue tree",
        options: ["Weekend footfall, average order value and local events before and after the dip", "The owner's three favourite explanations", "One negative review from last month"], answer: 0,
        explanation: "These measures separate demand, spending and outside changes. They test branches of the problem instead of confirming the first theory." },
      { stage: "Decide", prompt: "What is the most sensible next step?", technique: "Reversible decisions",
        options: ["Permanently cut all prices by 15%", "Change nothing until revenue recovers", "Test one weekend offer and track footfall, order value and profit"], answer: 2,
        explanation: "A small measured test limits downside and produces evidence. A permanent price cut assumes the cause before diagnosis." },
    ],
  },
  {
    id: "team", title: "The missed deadlines",
    scenario: "A small project team has missed its last four weekly deadlines. Everyone says they are busy, and the manager proposes adding a daily hour-long status meeting.",
    steps: [
      { stage: "Define", prompt: "What should the team establish first?", technique: "Problem framing",
        options: ["Which tasks slipped, by how long and at what handoff", "How to make every meeting longer", "Which person looks least busy"], answer: 0,
        explanation: "A pattern across tasks and handoffs is observable. It gives the team a concrete delay to analyse rather than a vague productivity judgement." },
      { stage: "Diagnose", prompt: "Which approach is most likely to reveal the root cause?", technique: "Five Whys",
        options: ["Assume motivation is the cause", "Trace one delayed task and ask why at each handoff, checking each answer", "Compare the team with an unrelated department"], answer: 1,
        explanation: "Tracing a real case connects each 'why' to evidence. It can reveal unclear ownership, missing inputs or unrealistic estimates." },
      { stage: "Decide", prompt: "Which response best tests a likely handoff problem?", technique: "Small experiments",
        options: ["Add a daily hour-long meeting for everyone", "For one week, give every handoff an owner and a written definition of done, then measure delays", "Stop setting any deadlines"], answer: 1,
        explanation: "The trial addresses the suspected cause directly and measures whether handoff delays improve without adding a large recurring cost." },
    ],
  },
];

function ProblemLab() {
  const search = Route.useSearch();
  const [savedMode, setSavedMode] = useState<Mode>("guided");
  const mode: Mode = search.mode ?? savedMode;
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(() => ({ critique: emptyOpenPractice(), socratic: emptyOpenPractice() }));
  const navigate = Route.useNavigate();
  const [challenges, setChallenges] = useState<Challenge[]>(starterChallenges);
  const [generating, setGenerating] = useState(false);
  const [freshPending, setFreshPending] = useState(Boolean(search.fresh));
  const generateChallenge = useServerFn(generateProblemLabChallengeServer);
  const pickLibrary = useServerFn(pickLibraryChallengeServer);
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [complete, setComplete] = useState(false);
  const [feedback, setFeedback] = useState<ProblemLabLlmFeedback | null>(null);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [own, setOwn] = useState<OwnAnswer>(emptyOwnAnswer);
  const [reviewingOwn, setReviewingOwn] = useState(false);
  const reviewStep = useServerFn(reviewStepAnswerServer);
  const challenge = challenges[challengeIndex];
  const step = challenge?.steps[stepIndex];
  const saveSession = useServerFn(saveSessionServer);
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState<{ stage: string; technique: string | null; answer: string; sound: boolean }[]>([]);
  const startedAt = useRef(Date.now());
  const [nextUp, setNextUp] = useState<Challenge | null>(null);
  const [savedState, setSavedState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [browsing, setBrowsing] = useState(false);
  const pathway = search.pathway ?? challenge?.meta?.pathway;
  useEffect(() => { setAnswers([]); startedAt.current = Date.now(); setNextUp(null); setSavedState("idle"); }, [challenge?.id]);

  async function record(input: { mode: Mode; score: number; feedback: unknown; answers: typeof answers; adaptability?: number }) {
    if (!challenge) return;
    setSavedState("saving");
    const techniques = [...new Set([...(challenge.meta?.frameworks ?? []).map(frameworkName), ...challenge.steps.map((s) => s.technique)])];
    const libId = challenge.id.replace(/^lib-\d+-/, "");
    try {
      const r = await saveSession({ data: { learnerId: getLearnerId(), activityType: "problem_lab", itemId: libId, itemTitle: challenge.title, pathway: challenge.meta?.pathway ?? "daily_drill", mode: input.mode, answers: input.answers, score: Math.max(0, Math.min(5, input.score)), techniques, durationSeconds: Math.min(86400, Math.round((Date.now() - startedAt.current) / 1000)), feedback: input.feedback ?? null, ...(input.adaptability !== undefined ? { breakdown: { adaptability: input.adaptability } } : {}) } });
      setSavedState(r.ok ? "saved" : "error");
      void queryClient.invalidateQueries({ queryKey: ["progress"] });
    } catch { setSavedState("error"); }
    const seen = challenges.map((c) => c.id.replace(/^lib-\d+-/, ""));
    const weak = input.score < 3 ? challenge.meta?.frameworks : undefined;
    const lib = await pickLibrary({ data: { avoidIds: seen.slice(-200), pathway: challenge.meta?.pathway ?? search.pathway, weakFrameworks: weak } }).catch(() => ({ challenge: null }));
    if (lib.challenge) setNextUp(lib.challenge);
  }

  function loadChallenge(c: Challenge) {
    const created: Challenge = { ...c, id: `lib-${Date.now()}-${c.id}` };
    setChallenges((list) => [...list, created]);
    setChallengeIndex(challenges.length);
    setOpen({ critique: emptyOpenPractice(), socratic: emptyOpenPractice() });
    setStepIndex(0); setPicked(null); setCorrect(0); setComplete(false); setFeedback(null); setLoadingFeedback(false); setOwn(emptyOwnAnswer());
  }
  function startNext() { if (nextUp) loadChallenge(nextUp); else void newChallenge(); }

  useEffect(() => {
    const saved = readPracticeSession();
    if (saved) {
      setChallenges(saved.challenges); setChallengeIndex(saved.challengeIndex);
      setStepIndex(saved.stepIndex); setPicked(saved.picked); setCorrect(saved.correct);
      setComplete(saved.complete); setFeedback(saved.feedback); setOpen(saved.open); setSavedMode(saved.mode); setOwn(saved.own ?? emptyOwnAnswer());
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || generating || freshPending || search.fresh) return;
    savePracticeSession({ version: 1, challenges, challengeIndex, mode, stepIndex, picked, correct, complete, feedback, open, own });
  }, [ready, generating, freshPending, search.fresh, challenges, challengeIndex, mode, stepIndex, picked, correct, complete, feedback, open, own]);

  function choose(index: number) {
    if (picked !== null || own.review || !step) return;
    setOwn(emptyOwnAnswer());
    setPicked(index);
    if (index === step.answer) setCorrect((n) => n + 1);
  }

  async function submitOwn() {
    if (!challenge || !step) return;
    setReviewingOwn(true);
    try {
      const r = await reviewStep({ data: { scenario: challenge.scenario, stage: step.stage, prompt: step.prompt, technique: step.technique, answer: own.text } });
      if (r.review) { const review = r.review; setOwn((o) => ({ ...o, review })); if (review.score >= 3) setCorrect((n) => n + 1); }
      else toast.error(r.error ?? "Couldn't review your answer.");
    } catch { toast.error("Write at least a sentence or two, then try again."); } finally { setReviewingOwn(false); }
  }

  async function next() {
    if (!challenge || !step) return;
    const ownSound = !!own.review && own.review.score >= 3;
    const stepRecord = { stage: step.stage, technique: step.technique, answer: own.review ? own.text : (picked !== null ? step.options[picked] ?? "" : ""), sound: own.review ? ownSound : picked === step.answer };
    const allAnswers = [...answers, stepRecord];
    setAnswers(allAnswers);
    setOwn(emptyOwnAnswer());
    if (stepIndex === challenge.steps.length - 1) {
      setComplete(true);
      setLoadingFeedback(true);
      const result = await getProblemLabLlmFeedback({ correct: ownSound ? correct : correct + (picked === step.answer ? 1 : 0), total: challenge.steps.length, techniques: challenge.steps.map((item) => item.technique) });
      setFeedback(result);
      setLoadingFeedback(false);
      void record({ mode: "guided", score: result.score, feedback: result, answers: allAnswers });
    }
    else { setStepIndex((n) => n + 1); setPicked(null); }
  }

  function applyLocalFallback() {
    const current = challenges[challengeIndex]?.title;
    const pool = starterChallenges.filter((c) => c.title !== current);
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? starterChallenges[0];
    if (!pick) return;
    const created: Challenge = { ...pick, id: `local-${Date.now()}` };
    setChallenges((list) => [...list, created]);
    setChallengeIndex(challenges.length);
    setOpen({ critique: emptyOpenPractice(), socratic: emptyOpenPractice() });
    setStepIndex(0); setPicked(null); setCorrect(0); setComplete(false); setFeedback(null); setLoadingFeedback(false); setOwn(emptyOwnAnswer());
  }

  async function newChallenge(fresh = false, opts: { id?: string; pathway?: Pathway } = {}) {
    setGenerating(true);
    try {
      const seen = challenges.map((c) => c.id.replace(/^lib-\d+-/, ""));
      const lib = await pickLibrary({ data: { avoidIds: seen.slice(-200), pathway: opts.pathway ?? search.pathway, id: opts.id } }).catch(() => ({ challenge: null }));
      if (lib.challenge) { loadChallenge(lib.challenge); return; }
      const result = await generateChallenge({ data: { avoidTitles: challenges.map((c) => c.title) } });
      if (!result.challenge) {
        if (fresh) { applyLocalFallback(); toast.message("Showing a practice problem while new ones are unavailable."); }
        else toast.error(result.error ?? "Couldn't create a new challenge right now.");
        return;
      }
      const created: Challenge = { id: `ai-${challenges.length}`, ...result.challenge };
      setChallenges((list) => [...list, created]);
      setChallengeIndex(challenges.length);
      setOpen({ critique: emptyOpenPractice(), socratic: emptyOpenPractice() });
      setStepIndex(0); setPicked(null); setCorrect(0); setComplete(false); setFeedback(null); setLoadingFeedback(false); setOwn(emptyOwnAnswer());
    } catch {
      if (fresh) { applyLocalFallback(); toast.message("Showing a practice problem while new ones are unavailable."); }
      else toast.error("Couldn't create a new challenge right now.");
    } finally { setGenerating(false); }
  }

  const freshStarted = useRef(false);
  useEffect(() => {
    if (!search.fresh) { freshStarted.current = false; return; }
    if (!ready || freshStarted.current) return;
    freshStarted.current = true;
    setFreshPending(true);
    void navigate({ to: ".", search: (prev) => ({ ...(prev.mode ? { mode: prev.mode } : {}), ...(prev.pathway ? { pathway: prev.pathway } : {}) }), replace: true });
    void newChallenge(true).finally(() => setFreshPending(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.fresh, ready]);

  const problemStarted = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || !search.problem || problemStarted.current === search.problem) return;
    problemStarted.current = search.problem;
    const id = search.problem;
    setBrowsing(false);
    void navigate({ to: ".", search: (prev) => ({ ...(prev.mode ? { mode: prev.mode } : {}), ...(prev.pathway ? { pathway: prev.pathway } : {}) }), replace: true });
    void newChallenge(false, { id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.problem, ready]);

  function reset(nextChallenge = false) {
    setAnswers([]); startedAt.current = Date.now(); setNextUp(null); setSavedState("idle");
    if (nextChallenge) {
      setChallengeIndex((n) => (n + 1) % challenges.length);
      setOpen({ critique: emptyOpenPractice(), socratic: emptyOpenPractice() });
    }
    setStepIndex(0); setPicked(null); setCorrect(0); setComplete(false); setFeedback(null); setLoadingFeedback(false); setOwn(emptyOwnAnswer());
  }

  if (freshPending) return <p role="status" className="mx-auto max-w-4xl py-16 text-center text-muted-foreground">Creating a fresh problem for you…</p>;
  if (!ready || !challenge || !step) return <p role="status" className="text-muted-foreground">Loading your problem…</p>;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="Problem lab" title="Solve before you jump" description="Practise a repeatable approach: define the real problem, test possible causes, then choose a measured next step." />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Challenge {challengeIndex + 1} of {challenges.length} · {challenge.title}</p>
        <div className="flex items-center gap-3">{mode === "guided" && <p className="text-sm text-muted-foreground">{correct} correct so far</p>}
          <Button size="sm" variant="outline" onClick={() => void newChallenge()} disabled={generating}><Sparkles className="h-4 w-4" />{generating ? "Creating…" : "New challenge"}</Button></div>
      </div>
      <Card className="mb-5"><CardContent className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0"><p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Pathway</p>
            <p className="font-medium">{pathway ? pathwayLabel(pathway) : "Mixed practice"}{challenge.meta && <span className="text-sm font-normal text-muted-foreground"> · {challenge.meta.difficulty} · {challenge.meta.estimatedMinutes} min · {challenge.meta.frameworks.map(frameworkName).join(", ")}</span>}</p></div>
          <Button size="sm" variant="outline" onClick={() => setBrowsing((b) => !b)} aria-expanded={browsing}>{browsing ? "Hide problem list" : "Choose pathway & problem"}</Button>
        </div>
        {browsing && <PathwayBrowser pathway={search.pathway} currentId={challenge.id.replace(/^lib-\d+-/, "")}
          onPathway={(p) => navigate({ to: ".", search: (prev) => ({ ...(prev.mode ? { mode: prev.mode } : {}), ...(p ? { pathway: p } : {}) }) })}
          onPick={(id) => navigate({ to: ".", search: (prev) => ({ ...prev, problem: id }) })} />}
      </CardContent></Card>
      <div role="tablist" aria-label="Practice format" className="mb-5 grid gap-2 sm:grid-cols-3">
        {modes.map((m) => (
          <button key={m.id} role="tab" aria-selected={mode === m.id} onClick={() => navigate({ to: ".", search: { mode: m.id } })}
            className={cn("rounded-lg border-2 p-3 text-left transition-colors", mode === m.id ? "border-primary bg-primary/5" : "bg-card hover:border-primary/50")}>
            <p className="font-medium">{m.label}</p><p className="text-xs text-muted-foreground">{m.hint}</p>
          </button>
        ))}
      </div>
      {mode === "guided" && <Progress value={complete ? 100 : ((stepIndex + 1) / challenge.steps.length) * 100} className="mb-6" />}
      <Card className="mb-6 bg-secondary"><CardContent className="p-6">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">The situation</p>
        <p className="mt-2 text-lg leading-relaxed">{challenge.scenario}</p>
      </CardContent></Card>
      {mode !== "guided" ? (
        <OpenPractice key={`${mode}-${challenge.id}`} scenario={challenge.scenario} socratic={mode === "socratic"} onNext={startNext} nextTitle={nextUp?.title} saved={savedState} onComplete={(r) => void record({ mode, ...r })} state={open[mode]} onChange={(state) => setOpen((current) => ({ ...current, [mode]: state }))} />
      ) : complete ? (
        <Card><CardContent className="p-8 text-center">
          <Target className="mx-auto mb-4 h-9 w-9 text-primary" />
          <h2 className="text-3xl font-semibold">Challenge complete</h2>
          <p className="mt-2 text-muted-foreground">You made {correct} of {challenge.steps.length} sound problem-solving choices.</p>
          {loadingFeedback ? <p className="mx-auto mt-4 max-w-lg text-sm text-muted-foreground">Preparing your coaching feedback…</p> : feedback && <div className="mx-auto mt-5 max-w-lg space-y-4 text-left"><div className="rounded-lg bg-secondary p-4"><p className="font-mono text-xs uppercase tracking-widest text-primary">Your learning score</p><p className="mt-1 text-3xl font-semibold">{feedback.score} <span className="text-base font-normal text-muted-foreground">/ 5</span></p></div><div><p className="font-medium">What went well</p><ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">{feedback.strengths.map((strength) => <li key={strength}>{strength}</li>)}</ul></div><div><p className="font-medium">Focus next</p><p className="mt-1 text-sm text-muted-foreground">{feedback.focusNext}</p></div><div><p className="font-medium">Recommended practice</p><p className="mt-1 text-sm text-muted-foreground">{feedback.nextPractice}</p></div></div>}
          {savedState !== "idle" && <p role="status" className="mt-4 text-xs text-muted-foreground">{savedState === "saving" ? "Saving to your progress…" : savedState === "saved" ? "Saved to your progress." : "Couldn't save this session."}</p>}
          {nextUp && <p className="mx-auto mt-4 max-w-lg rounded-lg border-l-4 border-primary bg-secondary p-3 text-left text-sm"><span className="font-medium">Recommended next: </span>{nextUp.title}</p>}
          {!loadingFeedback && <p className="mx-auto mt-4 max-w-lg text-sm text-muted-foreground">The goal is not to guess the fastest answer. It is to make your assumptions visible and choose evidence that can change your mind.</p>}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="outline" onClick={() => reset()}><RotateCcw className="h-4 w-4" />Try again</Button>
            <Button onClick={startNext} disabled={generating}>Next challenge <ArrowRight className="h-4 w-4" /></Button>
          </div>
        </CardContent></Card>
      ) : (
        <Card><CardContent className="space-y-6 p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <p className="font-mono text-xs uppercase tracking-widest text-primary">Step {stepIndex + 1} · {step.stage}</p>
            <span className="rounded-full bg-accent px-3 py-1 text-xs text-accent-foreground">{step.technique}</span>
          </div>
          <h2 className="text-2xl font-semibold leading-snug">{step.prompt}</h2>
          <div className="space-y-3">
            {step.options.map((option, index) => {
              const isAnswer = index === step.answer;
              const isPicked = index === picked;
              return (
                <button key={option} onClick={() => choose(index)} disabled={picked !== null || !!own.review || reviewingOwn}
                  className={cn("flex w-full items-start gap-3 rounded-lg border-2 bg-card p-4 text-left transition-colors", picked === null && "hover:border-primary", picked !== null && isAnswer && "border-success bg-success/10", isPicked && !isAnswer && "border-destructive bg-destructive/10")}>
                  <span className={cn("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-xs", picked !== null && isAnswer && "border-success bg-success text-primary-foreground")}>{picked !== null && isAnswer ? <Check className="h-4 w-4" /> : String.fromCharCode(65 + index)}</span>
                  <span>{option}</span>
                </button>
              );
            })}
          </div>
          {picked === null && !own.writing && <button onClick={() => setOwn({ ...own, writing: true })} className="flex w-full items-center gap-3 rounded-lg border-2 border-dashed bg-card p-4 text-left transition-colors hover:border-primary"><PenLine className="h-5 w-5 shrink-0 text-primary" /><span><span className="font-medium">Write my own response</span><span className="block text-sm text-muted-foreground">Answer in your own words, typed or spoken, and get coached on it.</span></span></button>}
          {picked === null && own.writing && <div className="space-y-3 rounded-lg border-2 border-primary/40 bg-card p-4">
            <p className="text-sm text-muted-foreground">Use <span className="font-medium text-foreground">{step.technique}</span>: {step.stage === "Define" ? "state the problem in measurable terms before any solution." : step.stage === "Diagnose" ? "list possible causes and the evidence that would confirm or rule each out." : "propose a small, reversible step and how you'll measure it."}</p>
            <Textarea aria-label="Your own response" value={own.text} onChange={(e) => setOwn({ ...own, text: e.target.value })} disabled={!!own.review || reviewingOwn} rows={4} placeholder="In my own words…" />
            {!own.review && <div className="flex flex-wrap justify-between gap-3"><div className="flex gap-2"><VoiceButton value={own.text} onChange={(v) => setOwn((o) => ({ ...o, text: v }))} disabled={reviewingOwn} /><Button variant="ghost" size="sm" onClick={() => setOwn(emptyOwnAnswer())} disabled={reviewingOwn}>Back to options</Button></div><Button onClick={submitOwn} disabled={reviewingOwn || own.text.trim().length < 10}><Send className="h-4 w-4" />{reviewingOwn ? "Reviewing…" : "Get feedback"}</Button></div>}
            {own.review && <div className="space-y-2 rounded-lg bg-secondary p-4 text-sm">
              <p className="font-mono text-xs uppercase tracking-widest text-primary">Your answer · {own.review.score} / 5 · {own.review.score >= 3 ? "Sound reasoning" : "Needs work"}</p>
              <p><span className="font-medium">What worked: </span>{own.review.strength}</p>
              <p><span className="font-medium">Blind spot: </span>{own.review.blindSpot}</p>
              <p><span className="font-medium">Apply {step.technique}: </span>{own.review.techniqueTip}</p>
              <p className="text-muted-foreground"><span className="font-medium text-foreground">Model answer: </span>{step.options[step.answer]}</p>
            </div>}
          </div>}
          {picked !== null && <div className="rounded-lg border-l-4 border-primary bg-secondary p-4"><p className="font-medium">{picked === step.answer ? "Sound choice" : "A better approach is highlighted"}</p><p className="mt-1 text-sm text-muted-foreground">{step.explanation}</p></div>}
          <div className="flex justify-end"><Button onClick={next} disabled={picked === null && !own.review}>{stepIndex === challenge.steps.length - 1 ? "See result" : "Next step"}<ArrowRight className="h-4 w-4" /></Button></div>
        </CardContent></Card>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">Want to understand the method? <Link to="/learn" className="text-primary underline">Explore the technique library</Link></p>
    </div>
  );
}
