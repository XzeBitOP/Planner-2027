import { Pool } from "pg";
import { randomUUID } from "node:crypto";

async function main() {
  if (process.env.VERCEL || process.env.NODE_ENV === "production") {
    throw new Error("Demo seed is local-only and must never run against production.");
  }
  const url = process.env.DATABASE_URL;
  if (!url || (!url.includes("localhost") && !url.includes("127.0.0.1"))) {
    throw new Error("Demo seed requires a local DATABASE_URL.");
  }
  const pool = new Pool({ connectionString: url });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM focus_sessions");
    await client.query("DELETE FROM journal_entries");
    await client.query("DELETE FROM water_logs");
    await client.query("DELETE FROM progression_suggestions");
    await client.query("DELETE FROM workout_logs");
    await client.query("DELETE FROM notification_log");
    await client.query("DELETE FROM push_subscriptions");
    await client.query("DELETE FROM ai_conversations");
    await client.query("DELETE FROM smoking_log");
    await client.query("DELETE FROM weekly_challenges");
    await client.query("DELETE FROM card_ledger");
    await client.query("DELETE FROM credit_cards");
    await client.query("DELETE FROM task_events");
    await client.query("DELETE FROM tasks");
    await client.query("DELETE FROM xp_ledger");
    await client.query("DELETE FROM domain_scores");
    await client.query("DELETE FROM smoking_settings");
    await client.query("DELETE FROM profiles");
    await client.query("DELETE FROM users");

    const userId = randomUUID();
    await client.query("INSERT INTO users (id) VALUES ($1)", [userId]);
    await client.query(
      `INSERT INTO profiles (user_id, display_name, onboarded, xp, recovery_wage) VALUES ($1, 'Kenil', true, 340, 200)`,
      [userId],
    );
    await client.query(`INSERT INTO smoking_settings (user_id, cessation_status) VALUES ($1, 'smoking')`, [userId]);

    const cardId = randomUUID();
    await client.query(
      `INSERT INTO credit_cards (id, user_id, name, last4, credit_limit, opening_debt, statement_balance, amount_due)
       VALUES ($1,$2,'HDFC Millennia','4412',150000,18000,18000,6000)`,
      [cardId, userId],
    );
    await client.query(
      `INSERT INTO card_ledger (user_id, card_id, type, amount, description, recovery_hours) VALUES
       ($1,$2,'opening',18000,'Opening debt',90),
       ($1,$2,'purchase',1000,'Night-shift fuel',5),
       ($1,$2,'purchase',200,'Coffee',1),
       ($1,$2,'payment',1000,'Part payment',5)`,
      [userId, cardId],
    );

    const taskId = randomUUID();
    await client.query(
      `INSERT INTO tasks (id, user_id, title, domain, due_at, status, occurrence_date)
       VALUES ($1,$2,'Review septic shock bundle','clinical', now() + interval '4 hours', 'pending', CURRENT_DATE)`,
      [taskId, userId],
    );
    await client.query(
      `INSERT INTO task_events (user_id, task_id, event_type, payload) VALUES ($1,$2,'created','{}')`,
      [userId, taskId],
    );

    await client.query(
      `INSERT INTO smoking_log (user_id, kind, occurred_at, ist_date) VALUES
       ($1,'cigarette', now() - interval '2 hours', CURRENT_DATE),
       ($1,'cigarette', now() - interval '1 day', CURRENT_DATE - 1),
       ($1,'craving', now() - interval '3 hours', CURRENT_DATE)`,
      [userId],
    );

    await client.query(
      `INSERT INTO weekly_challenges (user_id, week_start, domain, title, description, metric, baseline, target, difficulty, status)
       VALUES ($1, date_trunc('week', CURRENT_DATE)::date, 'business', 'Limit break: business',
       'Raise deep-work hours on the venture from 2 to 4 this week. Difficulty 1.',
       'deep-work hours on the venture', 2, 4, 1, 'active')`,
      [userId],
    );

    await client.query(
      `INSERT INTO notification_log (user_id, dedupe_key, kind, title, body, important)
       VALUES ($1, 'demo:recovery', 'recovery', 'Recovery window open', 'One recovery mission still needs action.', true),
              ($1, 'demo:quit', 'smoking', 'Quit milestone', 'Days remain until 31 Jan 2027.', false)`,
      [userId],
    );

    await client.query("COMMIT");
    console.log("Local demo data seeded.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
