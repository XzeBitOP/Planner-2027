ALTER TABLE tasks ADD COLUMN IF NOT EXISTS commitment boolean NOT NULL DEFAULT true;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS todo_type text;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'normal';
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS pay_link boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS water_logs (
  user_id uuid NOT NULL REFERENCES users(id),
  ist_date date NOT NULL,
  glasses integer NOT NULL DEFAULT 0,
  goal integer NOT NULL DEFAULT 8,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, ist_date)
);

CREATE TABLE IF NOT EXISTS journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  ist_date date NOT NULL,
  body text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS journal_entries_user_date_idx ON journal_entries(user_id, ist_date);

CREATE TABLE IF NOT EXISTS focus_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  task_id uuid,
  minutes integer NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz NOT NULL DEFAULT now()
);
