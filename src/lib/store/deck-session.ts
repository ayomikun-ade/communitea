import type { ParseMeta } from '@/lib/parsers/types';
import type { DeckJSON, HighSignalSlices } from '@/lib/schema/deck';

/**
 * The deck being worked on, kept on this device so a refresh (or the trip to the payment
 * page) doesn't lose it. Only the computed deck and a sample of messages are stored, never
 * the raw chat file; the studio offers "Forget this chat" to remove them.
 */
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
    window.localStorage.setItem(DECK_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Quota or blocked storage: memoryFallback still holds it for this page view.
  }
}

export function loadActiveDeck(): StoredDeckPayload | null {
  if (memoryFallback) return memoryFallback;
  if (typeof window === 'undefined') return null;
  try {
    // sessionStorage is read too, for decks saved before the switch to localStorage.
    const raw =
      window.localStorage.getItem(DECK_STORAGE_KEY) ??
      window.sessionStorage.getItem(DECK_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredDeckPayload;
  } catch {
    return null;
  }
}

/** Removes the deck and its message sample from this device. */
export function clearActiveDeck(): void {
  memoryFallback = null;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DECK_STORAGE_KEY);
    window.sessionStorage.removeItem(DECK_STORAGE_KEY);
  } catch {
    // ignore
  }
}
