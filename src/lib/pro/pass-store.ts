import { promises as fs } from 'node:fs';
import path from 'node:path';

/**
 * Server-side record of Pro Pass purchases.
 * - `consentAt` is written when checkout starts (the user must tick the data-sharing notice).
 * - `paidAt` is written once the payment provider confirms the reference.
 * - `fingerprint` binds the pass to the first group chat it is used with.
 *
 * Like deck storage, this writes to the local `.data/` folder, so it needs a persistent
 * disk (or swapping for R2 / Vercel Blob / a database) in production.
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

export function createPassStore(baseDir?: string) {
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

export const passStore = createPassStore();

export const CLAIM_ERRORS: Record<Exclude<ClaimResult, 'ok'>, string> = {
  not_found: 'No Pro Pass found for this payment reference.',
  not_paid: 'This Pro Pass has not been paid for yet.',
  other_chat: 'This Pro Pass is already in use for a different group chat.',
};
