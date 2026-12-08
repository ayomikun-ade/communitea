import { promises as fs } from 'node:fs';
import path from 'node:path';
import { db, hasDatabase, iso } from '@/lib/db';

/**
 * Server-side record of Pro Pass purchases.
 * - `consentAt` is written when checkout starts (the user must tick the data-sharing notice).
 * - `paidAt` is written once the payment provider confirms the reference.
 * - `fingerprint` binds the pass to the first group chat it is used with.
 *
 * Stored in Postgres when DATABASE_URL is set, otherwise in the local `.data/` folder.
 */
export interface ProPassRecord {
  reference: string;
  email?: string;
  consentAt: string | null;
  createdAt: string;
  paidAt?: string;
  fingerprint?: string;
}

export type ClaimResult = 'ok' | 'not_found' | 'not_paid' | 'other_chat';

const REF_RE = /^[A-Za-z0-9._=-]{4,100}$/;

export function isValidReference(ref: string): boolean {
  return REF_RE.test(ref);
}

export interface PassStore {
  get(reference: string): Promise<ProPassRecord | null>;
  recordCheckout(reference: string, email: string, consentAt: string): Promise<void>;
  markPaid(reference: string): Promise<void>;
  /** Checks the pass is paid and belongs to this chat, binding it on first use. */
  claim(reference: string, fingerprint: string): Promise<ClaimResult>;
}

/** File-backed store in .data/passes (development fallback, and used by tests). */
export function createPassStore(baseDir?: string): PassStore {
  const dir = baseDir ?? path.join(process.cwd(), '.data', 'passes');
  const fileFor = (ref: string) => path.join(dir, `${ref}.json`);

  async function get(reference: string): Promise<ProPassRecord | null> {
    if (!isValidReference(reference)) return null;
    try {
      return JSON.parse(await fs.readFile(fileFor(reference), 'utf8')) as ProPassRecord;
    } catch {
      return null;
    }
  }

  async function put(record: ProPassRecord): Promise<void> {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(fileFor(record.reference), JSON.stringify(record, null, 2), 'utf8');
  }

  return {
    get,

    async recordCheckout(reference: string, email: string, consentAt: string): Promise<void> {
      if (!isValidReference(reference)) return;
      const existing = await get(reference);
      await put({ ...existing, reference, email, consentAt, createdAt: existing?.createdAt ?? consentAt });
    },

    async markPaid(reference: string): Promise<void> {
      if (!isValidReference(reference)) return;
      const existing = await get(reference);
      if (existing?.paidAt) return;
      const now = new Date().toISOString();
      await put({
        consentAt: null,
        createdAt: now,
        ...existing,
        reference,
        paidAt: now,
      });
    },

    /** Checks the pass is paid and belongs to this chat, binding it on first use. */
    async claim(reference: string, fingerprint: string): Promise<ClaimResult> {
      const record = await get(reference);
      if (!record) return 'not_found';
      if (!record.paidAt) return 'not_paid';
      if (record.fingerprint && record.fingerprint !== fingerprint) return 'other_chat';
      if (!record.fingerprint) await put({ ...record, fingerprint });
      return 'ok';
    },
  };
}

interface PassRow {
  reference: string;
  email: string | null;
  consent_at: string | Date | null;
  created_at: string | Date;
  paid_at: string | Date | null;
  fingerprint: string | null;
}

/** Postgres (Neon) store. Binding to a chat is a single atomic update, so two requests
 *  racing to use the same pass for different chats can't both win. */
export function createPostgresPassStore(): PassStore {
  async function get(reference: string): Promise<ProPassRecord | null> {
    if (!isValidReference(reference)) return null;
    const sql = await db();
    const rows = (await sql`
      select reference, email, consent_at, created_at, paid_at, fingerprint
      from pro_passes where reference = ${reference}
    `) as PassRow[];
    const row = rows[0];
    if (!row) return null;
    return {
      reference: row.reference,
      email: row.email ?? undefined,
      consentAt: iso(row.consent_at),
      createdAt: iso(row.created_at)!,
      paidAt: iso(row.paid_at) ?? undefined,
      fingerprint: row.fingerprint ?? undefined,
    };
  }

  return {
    get,

    async recordCheckout(reference, email, consentAt) {
      if (!isValidReference(reference)) return;
      const sql = await db();
      await sql`
        insert into pro_passes (reference, email, consent_at)
        values (${reference}, ${email}, ${consentAt})
        on conflict (reference) do update
          set email = excluded.email, consent_at = excluded.consent_at
      `;
    },

    async markPaid(reference) {
      if (!isValidReference(reference)) return;
      const sql = await db();
      await sql`
        insert into pro_passes (reference, paid_at)
        values (${reference}, now())
        on conflict (reference) do update
          set paid_at = coalesce(pro_passes.paid_at, excluded.paid_at)
      `;
    },

    async claim(reference, fingerprint) {
      const record = await get(reference);
      if (!record) return 'not_found';
      if (!record.paidAt) return 'not_paid';
      if (!record.fingerprint) {
        const sql = await db();
        await sql`
          update pro_passes set fingerprint = ${fingerprint}
          where reference = ${reference} and paid_at is not null and fingerprint is null
        `;
        const bound = await get(reference);
        return bound?.fingerprint === fingerprint ? 'ok' : 'other_chat';
      }
      return record.fingerprint === fingerprint ? 'ok' : 'other_chat';
    },
  };
}

export const passStore: PassStore = hasDatabase() ? createPostgresPassStore() : createPassStore();

export const CLAIM_ERRORS: Record<Exclude<ClaimResult, 'ok'>, string> = {
  not_found: 'No Pro Pass found for this payment reference.',
  not_paid: 'This Pro Pass has not been paid for yet.',
  other_chat: 'This Pro Pass is already in use for a different group chat.',
};
