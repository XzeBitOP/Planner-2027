CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  display_name text,
  recovery_wage numeric(12,2) NOT NULL DEFAULT 200,
  work_hours_per_day numeric(6,2) NOT NULL DEFAULT 8,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  notification_level text NOT NULL DEFAULT 'important',
  onboarded boolean NOT NULL DEFAULT false,
  xp integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS profiles_user_id_idx ON profiles(user_id);

CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  title text NOT NULL,
  notes text,
  domain text NOT NULL DEFAULT 'discipline',
  due_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  recurrence text NOT NULL DEFAULT 'none',
  weekly_weekday integer,
  series_id uuid,
  occurrence_date date,
  is_recovery boolean NOT NULL DEFAULT false,
  parent_task_id uuid,
  recovery_deadline timestamptz,
  failure_count integer NOT NULL DEFAULT 0,
  penalty_open boolean NOT NULL DEFAULT false,
  xp_reward integer NOT NULL DEFAULT 25,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tasks_user_due_idx ON tasks(user_id, due_at);
CREATE INDEX IF NOT EXISTS tasks_user_status_idx ON tasks(user_id, status);

CREATE TABLE IF NOT EXISTS task_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  task_id uuid NOT NULL,
  event_type text NOT NULL,
  payload jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS task_events_user_idx ON task_events(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS credit_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  name text NOT NULL,
  last4 text,
  credit_limit numeric(12,2) NOT NULL DEFAULT 0,
  opening_debt numeric(12,2) NOT NULL DEFAULT 0,
  statement_balance numeric(12,2) NOT NULL DEFAULT 0,
  amount_due numeric(12,2) NOT NULL DEFAULT 0,
  statement_day integer,
  due_day integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS card_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  card_id uuid NOT NULL REFERENCES credit_cards(id),
  type text NOT NULL,
  amount numeric(12,2) NOT NULL,
  description text,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  recovery_hours numeric(12,4) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS card_ledger_card_idx ON card_ledger(card_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS weekly_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  week_start date NOT NULL,
  domain text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  metric text NOT NULL,
  baseline numeric(12,2) NOT NULL,
  target numeric(12,2) NOT NULL,
  actual numeric(12,2),
  difficulty integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  evaluated_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS weekly_challenges_user_week_idx ON weekly_challenges(user_id, week_start);

CREATE TABLE IF NOT EXISTS smoking_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  kind text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  ist_date date NOT NULL,
  intensity integer,
  trigger text,
  note text,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS smoking_log_user_date_idx ON smoking_log(user_id, ist_date);

CREATE TABLE IF NOT EXISTS smoking_settings (
  user_id uuid PRIMARY KEY REFERENCES users(id),
  quit_deadline date NOT NULL DEFAULT '2027-01-31',
  cessation_status text NOT NULL DEFAULT 'smoking',
  quit_started_at timestamptz,
  last_lapse_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  role text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS push_subscriptions_endpoint_idx ON push_subscriptions(endpoint);

CREATE TABLE IF NOT EXISTS notification_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  dedupe_key text NOT NULL,
  kind text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  important boolean NOT NULL DEFAULT true,
  dismissed boolean NOT NULL DEFAULT false,
  pushed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS notification_log_dedupe_idx ON notification_log(user_id, dedupe_key);

CREATE TABLE IF NOT EXISTS login_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip text NOT NULL,
  success boolean NOT NULL DEFAULT false,
  attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_attempts_ip_idx ON login_attempts(ip, attempted_at DESC);

CREATE TABLE IF NOT EXISTS xp_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  amount integer NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS domain_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  week_start date NOT NULL,
  domain text NOT NULL,
  score numeric(12,2) NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS domain_scores_unique_idx ON domain_scores(user_id, week_start, domain);

CREATE TABLE IF NOT EXISTS schema_migrations (
  id text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);
