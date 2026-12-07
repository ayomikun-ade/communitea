import { createHash, randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { DeckJSON } from '@/lib/schema/deck';
import type { DeckStorageAdapter, DeckTTL, SaveDeckResult, StoredDeckRecord } from './types';

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function computeExpiresAt(ttl: DeckTTL): string | null {
  if (ttl === 'never') return null;
  const days = ttl === '7d' ? 7 : 30;
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

function sanitizeId(id: string): string | null {
  return /^[a-zA-Z0-9_-]{4,32}$/.test(id) ? id : null;
}

export function createLocalDeckStorage(baseDir?: string): DeckStorageAdapter {
  const dir = baseDir ?? path.join(process.cwd(), '.data', 'decks');

  const fileFor = (id: string) => path.join(dir, `${id}.json`);

  return {
    async save(deck: DeckJSON, ttl: DeckTTL): Promise<SaveDeckResult> {
      await fs.mkdir(dir, { recursive: true });
      const id = randomBytes(6).toString('base64url');
      const deleteToken = randomBytes(18).toString('base64url');
      const expiresAt = computeExpiresAt(ttl);

      const record: StoredDeckRecord = {
        id,
        deck: {
          ...deck,
          meta: { ...deck.meta, id },
        },
        createdAt: new Date().toISOString(),
        expiresAt,
        deleteTokenHash: hashToken(deleteToken),
        proUnlocked: false,
      };

      await fs.writeFile(fileFor(id), JSON.stringify(record, null, 2), 'utf8');
      return { id, deleteToken, expiresAt };
    },

    async get(id: string): Promise<StoredDeckRecord | null> {
      const safeId = sanitizeId(id);
      if (!safeId) return null;
      try {
        const raw = await fs.readFile(fileFor(safeId), 'utf8');
        const record = JSON.parse(raw) as StoredDeckRecord;
        if (record.expiresAt && new Date(record.expiresAt).getTime() <= Date.now()) {
          await fs.unlink(fileFor(safeId)).catch(() => {});
          return null;
        }
        return record;
      } catch {
        return null;
      }
    },

    async delete(id: string, deleteToken: string): Promise<'deleted' | 'not_found' | 'unauthorized'> {
      const safeId = sanitizeId(id);
      if (!safeId) return 'not_found';
      const existing = await this.get(safeId);
      if (!existing) return 'not_found';
      if (hashToken(deleteToken) !== existing.deleteTokenHash) {
        return 'unauthorized';
      }
      await fs.unlink(fileFor(safeId)).catch(() => {});
      return 'deleted';
    },

    async markProUnlocked(id: string): Promise<boolean> {
      const safeId = sanitizeId(id);
      if (!safeId) return false;
      const existing = await this.get(safeId);
      if (!existing) return false;
      const updated: StoredDeckRecord = { ...existing, proUnlocked: true };
      await fs.writeFile(fileFor(safeId), JSON.stringify(updated, null, 2), 'utf8');
      return true;
    },
  };
}

export const deckStorage: DeckStorageAdapter = createLocalDeckStorage();
