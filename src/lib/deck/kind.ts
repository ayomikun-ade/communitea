import type { ParseResult } from '@/lib/parsers/types';
import type { DeckJSON } from '@/lib/schema/deck';
import { YOU } from '@/lib/people/names';

/** Letters and digits only, so "+234 801 234 5678" matches "+2348012345678". */
const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/**
 * Is this export a one-to-one chat rather than a group? WhatsApp names both kinds of file
 * "WhatsApp Chat with …", so we look at the chat itself: exactly two people talking, no
 * group events (renames, joins, leaves, removals, "created group"), and, when the file
 * name gives a name, it's one of the two people (one-to-one exports are named after the
 * other person).
 */
export function detectChatKind(parsed: ParseResult, fileName?: string): 'duo' | 'group' {
  const senders = new Set(parsed.messages.map((m) => m.sender));
  if (senders.size !== 2) return 'group';
  const groupEvent = parsed.systemEvents.some(
    (e) =>
      e.kind === 'rename' ||
      e.kind === 'join' ||
      e.kind === 'leave' ||
      e.kind === 'remove' ||
      /\bgroup\b/i.test(e.raw)
  );
  if (groupEvent || parsed.renames.length > 0 || parsed.departedMembers.length > 0) return 'group';
  // Only trust names from WhatsApp's own file naming; a renamed file says nothing.
  const fileGroupName = /^WhatsApp Chat (?:with|-)\s*(.+?)(?:\.(?:txt|zip))?$/i.exec(
    fileName?.split(/[\\/]/).pop() ?? ''
  )?.[1];
  if (fileGroupName) {
    const name = squash(fileGroupName);
    if (name && ![...senders].some((s) => squash(s) === name)) return 'group';
  }
  return 'duo';
}

/** A one-to-one chat with both people still in the story (a merge can leave just one). */
export function isDuoDeck(deck: Pick<DeckJSON, 'meta' | 'leaderboard'>): boolean {
  return deck.meta.kind === 'duo' && deck.leaderboard.length === 2;
}

/** The two people in a one-to-one chat, "You" first if it's there. */
export function duoPair(deck: Pick<DeckJSON, 'leaderboard'>): [string, string] {
  const [a, b] = deck.leaderboard.map((m) => m.name);
  return b === YOU ? [b, a] : [a, b];
}

/**
 * The story's title: the group name, or "Tolu & Kemi" for a one-to-one chat (the export
 * is named after the other person, which would make their name the whole title). Built
 * from the current names, so renaming someone updates it.
 */
export function deckTitle(deck: Pick<DeckJSON, 'meta' | 'leaderboard'>): string {
  if (!isDuoDeck(deck)) return deck.meta.groupName;
  const [a, b] = duoPair(deck);
  return `${a} & ${b}`;
}
