import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Pool } from "pg";

async function apply(client: { query: (sql: string, params?: unknown[]) => Promise<unknown> }, id: string, file: string) {
  const sql = readFileSync(resolve(process.cwd(), file), "utf8");
  await client.query(sql);
  await client.query("INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING", [id]);
}

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    console.log("No DATABASE_URL_UNPOOLED or DATABASE_URL; skipping migrations.");
    return;
  }
  const pool = new Pool({
    connectionString: url,
    ssl: url.includes("localhost") || url.includes("127.0.0.1") ? undefined : { rejectUnauthorized: false },
  });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await apply(client, "0000_init", "drizzle/0000_init.sql");
    await apply(client, "0001_defaults", "drizzle/0001_defaults.sql");
    await apply(client, "0002_dayboard", "drizzle/0002_dayboard.sql");
    await client.query("COMMIT");
    console.log("Migrations applied.");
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
