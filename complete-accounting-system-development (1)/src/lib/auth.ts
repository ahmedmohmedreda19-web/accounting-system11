import "server-only";

import { cookies } from "next/headers";
import { createHash, randomBytes, scrypt as nodeScrypt } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt } from "drizzle-orm";
import { db, pool } from "@/db";
import { sessions, users } from "@/db/schema";

const scrypt = promisify(nodeScrypt);
const SESSION_COOKIE = "smart_accounting_session";
const SESSION_DAYS = 14;

export type SafeUser = {
  id: number;
  username: string;
  fullName: string;
  role: string;
  title: string;
  permissions: string[];
  isActive: boolean;
};

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string) {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
  return derivedKey.toString("hex") === key;
}

let authReadyPromise: Promise<void> | null = null;

/**
 * Idempotent runtime repair for authentication tables.
 *
 * This protects Vercel deployments where DATABASE_URL points to a database
 * that was created from an older app version, or where the build migration
 * did not run. It only creates missing tables/columns/indexes and never drops
 * user data.
 */
export async function ensureAuthReady() {
  if (authReadyPromise) return authReadyPromise;

  authReadyPromise = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        username varchar(80) NOT NULL,
        full_name varchar(255) NOT NULL DEFAULT '',
        password_hash text NOT NULL DEFAULT '',
        role varchar(30) NOT NULL DEFAULT 'user',
        title varchar(255) NOT NULL DEFAULT '',
        permissions jsonb NOT NULL DEFAULT '[]'::jsonb,
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamp DEFAULT now(),
        updated_at timestamp DEFAULT now()
      )
    `);

    // Add columns safely when upgrading an older users table.
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS username varchar(80)`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name varchar(255) NOT NULL DEFAULT ''`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text NOT NULL DEFAULT ''`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS role varchar(30) NOT NULL DEFAULT 'user'`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS title varchar(255) NOT NULL DEFAULT ''`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS permissions jsonb NOT NULL DEFAULT '[]'::jsonb`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at timestamp DEFAULT now()`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at timestamp DEFAULT now()`);
    await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON users (username)`);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash varchar(128) NOT NULL,
        expires_at timestamp NOT NULL,
        created_at timestamp DEFAULT now()
      )
    `);
    await pool.query(`ALTER TABLE sessions ADD COLUMN IF NOT EXISTS user_id integer`);
    await pool.query(`ALTER TABLE sessions ADD COLUMN IF NOT EXISTS token_hash varchar(128)`);
    await pool.query(`ALTER TABLE sessions ADD COLUMN IF NOT EXISTS expires_at timestamp`);
    await pool.query(`ALTER TABLE sessions ADD COLUMN IF NOT EXISTS created_at timestamp DEFAULT now()`);
    await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_hash_unique ON sessions (token_hash)`);

    // A brand-new cloud database needs an administrator before the first login.
    const countResult = await pool.query<{ count: string }>(`SELECT count(*)::text AS count FROM users`);
    if (Number(countResult.rows[0]?.count || 0) === 0) {
      const passwordHash = await hashPassword("admin123");
      await db
        .insert(users)
        .values({
          username: "admin",
          fullName: "مدير النظام",
          passwordHash,
          role: "admin",
          title: "مدير عام",
          permissions: [],
          isActive: true,
        })
        .onConflictDoNothing({ target: users.username });
    }
  })().catch((error) => {
    // Allow a later request to retry after a transient DB/network failure.
    authReadyPromise = null;
    throw error;
  });

  return authReadyPromise;
}

function toSafeUser(user: typeof users.$inferSelect): SafeUser {
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    title: user.title || "",
    permissions: Array.isArray(user.permissions) ? user.permissions : [],
    isActive: user.isActive,
  };
}

function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: number) {
  await ensureAuthReady();
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    userId,
    tokenHash: hashSessionToken(token),
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return token;
}

export async function clearSession() {
  await ensureAuthReady();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(token)));
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  await ensureAuthReady();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const result = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, hashSessionToken(token)),
        gt(sessions.expiresAt, new Date()),
        eq(users.isActive, true)
      )
    )
    .limit(1);

  return result[0]?.user ? toSafeUser(result[0].user) : null;
}

export async function requireUser() {
  return getCurrentUser();
}

export { SESSION_COOKIE };
