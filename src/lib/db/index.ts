import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { SCHEMA } from './schema';

/**
 * Postgres (Neon) access. When DATABASE_URL is set, published decks and Pro passes live
 * in the database; without it the app falls back to the local .data/ folder (dev only).
 * Uses Neon's HTTP driver, so it works on any host (Render, Vercel, …) with no pooling setup.
 */
export function hasDatabase(): boolean {
  return !!process.env.DATABASE_URL?.trim();
}

let client: NeonQueryFunction<false, false> | null = null;
let ready: Promise<void> | null = null;

/** The SQL client, with the schema created on first use (once per server process). */
export async function db(): Promise<NeonQueryFunction<false, false>> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error('DATABASE_URL is not set');
  client ??= neon(url);
  const sql = client;
  ready ??= (async () => {
    for (const statement of SCHEMA) await sql.query(statement);
  })().catch((err) => {
    ready = null; // let the next request retry
    throw err;
  });
  await ready;
  return sql;
}

/** Timestamps come back as Date objects; the app stores ISO strings. */
export function iso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return new Date(value as string | Date).toISOString();
}
