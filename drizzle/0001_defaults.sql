ALTER TABLE tasks ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'general';
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS template_key text;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS default_minutes integer;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS actual_minutes integer;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS optional boolean NOT NULL DEFAULT false;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS never_escalate boolean NOT NULL DEFAULT false;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS consistency_only boolean NOT NULL DEFAULT false;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS bonus_xp integer NOT NULL DEFAULT 0;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS exercises jsonb DEFAULT '[]'::jsonb;
CREATE INDEX IF NOT EXISTS tasks_template_key_idx ON tasks(user_id, template_key);

CREATE TABLE IF NOT EXISTS workout_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  task_id uuid NOT NULL,
  exercise text NOT NULL,
  sets integer NOT NULL DEFAULT 0,
  reps integer NOT NULL DEFAULT 0,
  weight_kg numeric(8,2) NOT NULL DEFAULT 0,
  logged_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS workout_logs_user_idx ON workout_logs(user_id, logged_at DESC);

CREATE TABLE IF NOT EXISTS progression_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  exercise text NOT NULL,
  current_weight_kg numeric(8,2) NOT NULL DEFAULT 0,
  current_reps integer NOT NULL DEFAULT 0,
  suggested_weight_kg numeric(8,2) NOT NULL DEFAULT 0,
  suggested_reps integer NOT NULL DEFAULT 0,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
