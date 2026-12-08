/**
 * Database schema. Every statement is idempotent (IF NOT EXISTS), so it is safe to run on
 * every start and from `pnpm db:migrate`. Plain TypeScript with no imports so the migrate
 * script can load it directly with Node's type stripping.
 */
export const SCHEMA: string[] = [
  `create table if not exists decks (
    id                text primary key,
    deck              jsonb not null,
    created_at        timestamptz not null default now(),
    expires_at        timestamptz,
    delete_token_hash text not null,
    pro_unlocked      boolean not null default false
  )`,
  `create index if not exists decks_expires_at_idx on decks (expires_at) where expires_at is not null`,
  `create table if not exists pro_passes (
    reference   text primary key,
    email       text,
    consent_at  timestamptz,
    created_at  timestamptz not null default now(),
    paid_at     timestamptz,
    fingerprint text
  )`,
];
