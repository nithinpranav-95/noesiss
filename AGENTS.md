<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Scope authored scenario animations to an exact library ID and source-text snapshot; reveal diagnostic evidence only after its stage is answered. Why: a visual must not invent facts or pre-empt the learner's reasoning.
- Keep callable server functions in client-safe `src/lib/*.functions.ts` modules and load secret-bearing `*.server.ts` helpers inside handlers. Why: browser imports must resolve to RPC stubs without bundling server-only code.
- All UI reads mock content from `src/lib/mock-data.ts`; swap to database reads per screen later. Why: the shell was built UI-first.
- `startDebate`, `submitTurn`, `getFeedback` live in `src/lib/placeholders.ts` as stubs; voice, AI and scoring must replace them there, not inline in routes. Why: one seam for backend work.
- Content tables are public-read; user tables are scoped to `auth.uid()` via RLS (scores/fallacy_events through their session). Why: content is shared, progress is private.
- AI calls go through `generateJson` in `src/lib/llm.server.ts`: Lovable AI gateway, then OpenAI via `OPENAI_API_KEY`, then a local fallback/null. Why: one provider-failover chain for every AI feature.
- Problem Lab offers three formats via `?mode=` (guided | critique | socratic) while the user compares them; open formats live in `src/components/app/OpenPractice.tsx`. Why: user is A/B-testing formats before keeping one.
- New Problem Lab challenges come from the external `problem_scenarios` library first (unseen first), and AI generation only when the library is empty or unreachable. Why: instant problems with no AI credit cost.
- Apply validated authored choice sets in `src/lib/content/rigorous-options.json` to matching external scenario IDs via `rigorousSteps`; preserve verified meaning, vary positions deterministically, and leave resumed snapshots unchanged. Why: every library choice has a plausible trade-off and specific feedback without a live AI request or external write access.
- Persist the latest Problem Lab snapshot through the validated browser-only `practice-session` helper after hydration; keep open responses controlled by the route. Why: resuming restores the generated scenario, selected format, answers and feedback without another AI request.
- The user's external Supabase project is reached only through `src/integrations/external/client.ts`; Lovable Cloud remains the primary backend. Why: keep both connections without touching managed Cloud files.
- Guided Problem Lab steps accept an own-words answer (`own` in the practice session) reviewed by `reviewStepAnswerServer`; a score of 3+ counts as a sound choice. Voice input is free browser dictation via `VoiceButton`, hidden when unsupported. Why: no audio API cost.
- Problem Lab uses per-answer 1–5 grades and their rounded mean for final scores; save submitted grades in the browser snapshot and session feedback. Show choices immediately at every difficulty, with independent writing and voice optional. Why: binary counts inflated scores, while mandatory writing hid the answer choices learners wanted.
- Scenario maps extract and highlight only the original scenario's facts, with full text always available. Why: visual compression must not invent evidence or reveal a diagnosis.
- Colors and fonts come only from tokens in `src/styles.css` (fonts loaded via `<link>` in `__root.tsx`); shared ui components carry the editorial look. Why: one design system for every screen.
- Practice history (practice_sessions, problem_attempts, problem_scores, user_streaks, user_progress) lives in Lovable Cloud, keyed by a random per-device `learner_id` from `src/lib/learner.ts`, read/written only via `src/lib/progress.functions.ts` (service role, no client RLS policies). Why: no sign-in yet; swap learner_id for auth.uid() when accounts arrive.
- Problem pathway/difficulty/time/frameworks metadata is derived in `src/lib/pathways.ts` from the external library's category and framework; dashboard math lives in `src/lib/progress-stats.ts`. Why: no schema change needed in the external project; one tested place for rules.
- Core games (balance, jugs, monty-hall) end in the 5-part `ReasoningBridge`, save to Progress via `useGameSave`, and pair with a library lab; content, pairings, process dimensions and mastery rules live in `src/lib/reasoning-loop.ts`. Why: game → bridge → applied lab is the product's core loop, defined in one tested place.

- Home owns fresh/resumed Problem Lab entry; Games owns the daily game → bridge → lab workout presentation. Why: separate direct problem solving from the game-based practice routine.
- Idea Vault rows (`ideas`) are keyed by learner_id and accessed only via `src/lib/ideas.functions.ts` (service role); status rules live in `src/lib/ideas.ts`. Why: same no-sign-in model as practice history.
