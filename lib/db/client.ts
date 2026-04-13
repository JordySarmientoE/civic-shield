import "dotenv/config";
import { Pool, type QueryResultRow } from "pg";
import { SCHEMA_STATEMENTS } from "./schema";

let pool: Pool | null = null;
let bootstrapPromise: Promise<void> | null = null;

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export async function query<T extends QueryResultRow = QueryResultRow>(text: string, values: unknown[] = []) {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is not configured.");
  }

  await ensureDatabase();
  const client = getPool();
  return client.query<T>(text, values);
}

async function ensureDatabase() {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const client = getPool();
      for (const statement of SCHEMA_STATEMENTS) {
        await client.query(statement);
      }
    })();
  }

  return bootstrapPromise;
}

function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.PGSSLMODE === "disable" ? false : { rejectUnauthorized: false }
    });
  }

  return pool;
}
