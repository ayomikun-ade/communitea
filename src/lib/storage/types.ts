import type { DeckJSON } from '@/lib/schema/deck';

export type DeckTTL = '7d' | '30d' | 'never';

export interface StoredDeckRecord {
  id: string;
  deck: DeckJSON;
  createdAt: string;
  expiresAt: string | null;
  deleteTokenHash: string;
  proUnlocked: boolean;
}

export interface SaveDeckResult {
  id: string;
  deleteToken: string;
  expiresAt: string | null;
}

export interface DeckStorageAdapter {
  save(deck: DeckJSON, ttl: DeckTTL): Promise<SaveDeckResult>;
  get(id: string): Promise<StoredDeckRecord | null>;
  delete(id: string, deleteToken: string): Promise<'deleted' | 'not_found' | 'unauthorized'>;
  markProUnlocked(id: string): Promise<boolean>;
}
