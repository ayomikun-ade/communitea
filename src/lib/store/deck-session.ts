import type { ParseMeta } from '@/lib/parsers/types';
import type { DeckJSON, HighSignalSlices } from '@/lib/schema/deck';

const DECK_STORAGE_KEY = 'communitea:active-deck:v1';

export interface StoredDeckPayload {
  deck: DeckJSON;
  parseMeta?: ParseMeta;
  slices?: HighSignalSlices;
}

let memoryFallback: StoredDeckPayload | null = null;

export function saveActiveDeck(payload: StoredDeckPayload): void {
  memoryFallback = payload;
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(DECK_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota errors; memoryFallback still holds the payload for client navigation
  }
}

export function loadActiveDeck(): StoredDeckPayload | null {
  if (memoryFallback) return memoryFallback;
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(DECK_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredDeckPayload;
  } catch {
    return null;
  }
}
