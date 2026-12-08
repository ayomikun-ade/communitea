import type { DeckJSON } from '@/lib/schema/deck';
import { db, iso } from '@/lib/db';
import {
  computeExpiresAt,
  hashToken,
  newDeckId,
  newDeleteToken,
  sanitizeId,
} from './shared';
import type { DeckStorageAdapter, DeckTTL, SaveDeckResult, StoredDeckRecord } from './types';

interface DeckRow {
  id: string;
  deck: DeckJSON;
  created_at: string | Date;
  expires_at: string | Date | null;
  delete_token_hash: string;
  pro_unlocked: boolean;
}

/** Published decks in Postgres (Neon). Same behaviour as the file store. */
export function createPostgresDeckStorage(): DeckStorageAdapter {
  return {
    async save(deck: DeckJSON, ttl: DeckTTL): Promise<SaveDeckResult> {
      const sql = await db();
      const id = newDeckId();
      const deleteToken = newDeleteToken();
      const expiresAt = computeExpiresAt(ttl);
      const stored: DeckJSON = { ...deck, meta: { ...deck.meta, id } };

      await sql`
        insert into decks (id, deck, expires_at, delete_token_hash)
        values (${id}, ${JSON.stringify(stored)}::jsonb, ${expiresAt}, ${hashToken(deleteToken)})
      `;
      // Opportunistic cleanup so expired links don't pile up.
      await sql`delete from decks where expires_at is not null and expires_at <= now()`;
      return { id, deleteToken, expiresAt };
    },

    async get(id: string): Promise<StoredDeckRecord | null> {
      const safeId = sanitizeId(id);
      if (!safeId) return null;
      const sql = await db();
      const rows = (await sql`
        select id, deck, created_at, expires_at, delete_token_hash, pro_unlocked
        from decks
        where id = ${safeId} and (expires_at is null or expires_at > now())
      `) as DeckRow[];
      const row = rows[0];
      if (!row) return null;
      return {
        id: row.id,
        deck: row.deck,
        createdAt: iso(row.created_at)!,
        expiresAt: iso(row.expires_at),
        deleteTokenHash: row.delete_token_hash,
        proUnlocked: row.pro_unlocked,
      };
    },

    async delete(id: string, deleteToken: string): Promise<'deleted' | 'not_found' | 'unauthorized'> {
      const safeId = sanitizeId(id);
      if (!safeId) return 'not_found';
      const existing = await this.get(safeId);
      if (!existing) return 'not_found';
      if (hashToken(deleteToken) !== existing.deleteTokenHash) return 'unauthorized';
      const sql = await db();
      await sql`delete from decks where id = ${safeId}`;
      return 'deleted';
    },

    async markProUnlocked(id: string): Promise<boolean> {
      const safeId = sanitizeId(id);
      if (!safeId) return false;
      const sql = await db();
      const rows = await sql`update decks set pro_unlocked = true where id = ${safeId} returning id`;
      return rows.length > 0;
    },
  };
}
