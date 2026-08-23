import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is missing. Add it in Vercel: Project Settings > Environment Variables."
  );
}

const globalForDb = globalThis as typeof globalThis & {
  postgresPool?: Pool;
};

/**
 * One small PostgreSQL pool shared by the current Node/Vercel instance.
 * SSL and Supabase pooling are configured directly in DATABASE_URL.
 */
export const pool =
  globalForDb.postgresPool ??
  new Pool({
    connectionString: databaseUrl,
    max: 3,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
    allowExitOnIdle: true,
  });

// Reuse the connection pool during local hot reloads and warm Vercel functions.
globalForDb.postgresPool = pool;

export const db = drizzle(pool);
