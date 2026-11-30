CREATE TABLE public.practice_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL,
  activity_type text NOT NULL,
  item_id text NOT NULL,
  item_title text NOT NULL DEFAULT '',
  pathway text NOT NULL DEFAULT 'daily_drill',
  mode text,
  answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  score numeric NOT NULL DEFAULT 0,
  techniques text[] NOT NULL DEFAULT '{}',
  duration_seconds integer NOT NULL DEFAULT 0,
  feedback jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX practice_sessions_learner_idx ON public.practice_sessions (learner_id, created_at DESC);
GRANT ALL ON public.practice_sessions TO service_role;
ALTER TABLE public.practice_sessions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.problem_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.practice_sessions(id) ON DELETE CASCADE,
  learner_id uuid NOT NULL,
  step_index integer NOT NULL DEFAULT 0,
  stage text NOT NULL DEFAULT '',
  technique text,
  answer text NOT NULL DEFAULT '',
  sound boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX problem_attempts_session_idx ON public.problem_attempts (session_id);
GRANT ALL ON public.problem_attempts TO service_role;
ALTER TABLE public.problem_attempts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.problem_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.practice_sessions(id) ON DELETE CASCADE,
  learner_id uuid NOT NULL,
  overall numeric NOT NULL DEFAULT 0,
  clarity numeric,
  logic numeric,
  evidence numeric,
  adaptability numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.problem_scores TO service_role;
ALTER TABLE public.problem_scores ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_streaks (
  learner_id uuid PRIMARY KEY,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  last_active_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.user_streaks TO service_role;
ALTER TABLE public.user_streaks ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL,
  technique text NOT NULL,
  times_practised integer NOT NULL DEFAULT 0,
  average_score numeric NOT NULL DEFAULT 0,
  last_practised_at timestamptz,
  UNIQUE (learner_id, technique)
);
GRANT ALL ON public.user_progress TO service_role;
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;