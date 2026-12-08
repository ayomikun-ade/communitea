import { hasDatabase } from '@/lib/db';
import { createLocalDeckStorage } from './local-store';
import { createPostgresDeckStorage } from './postgres-store';
import type { DeckStorageAdapter } from './types';

/** Postgres when DATABASE_URL is set; otherwise the local .data/ folder (development). */
export const deckStorage: DeckStorageAdapter = hasDatabase()
  ? createPostgresDeckStorage()
  : createLocalDeckStorage();
