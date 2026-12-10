import type { ParseResult } from '@/lib/parsers/types';

/**
 * People in a chat, as the export names them, and how they'll be shown.
 *
 * Two things in WhatsApp exports need fixing before anything is counted:
 * - Your own actions are written as "You" ("You changed the group name…"), while your
 *   messages carry your name, so you'd appear as two people.
 * - Contacts who aren't saved in the exporter's phone appear as phone numbers.
 */

export interface PersonSummary {
  /** The name exactly as it appears in the export. */
  raw: string;
  messages: number;
  /** The name shown unless the user changes it ("Member 2" for a phone number). */
  label: string;
  isPhone: boolean;
  /** WhatsApp's "You": the person who exported the chat, from their own actions. */
  isYou: boolean;
}

/** raw name -> chosen display name. Two raw names with the same value are merged. */
export type NameMap = Record<string, string>;

export const YOU = 'You';

/** A sender "name" that is really a phone number, e.g. "+234 803 123 4567". */
export function isPhoneName(name: string): boolean {
  const n = name.replace(/[‎‏‪-‮⁦-⁩]/g, '').trim();
  return /^\+?[\d\s\-().]{7,}$/.test(n) && (n.match(/\d/g)?.length ?? 0) >= 7;
}

/**
 * Everyone who sent a message, busiest first, plus "You" when the export uses it.
 * Phone numbers get "Member 1", "Member 2"… labels when `hidePhones` is on.
 */
export function summarizePeople(parsed: ParseResult, hidePhones: boolean): PersonSummary[] {
  const counts = new Map<string, number>();
  for (const m of parsed.messages) counts.set(m.sender, (counts.get(m.sender) ?? 0) + 1);

  const youAppears =
    counts.has(YOU) ||
    parsed.renames.some((r) => r.actor === YOU) ||
    parsed.polls.some((p) => p.sender === YOU) ||
    parsed.systemEvents.some((e) => e.actor === YOU || e.target === YOU);
  if (youAppears && !counts.has(YOU)) counts.set(YOU, 0);

  let member = 0;
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([raw, messages]) => {
      const isPhone = isPhoneName(raw);
      return {
        raw,
        messages,
        label: isPhone && hidePhones ? `Member ${++member}` : raw,
        isPhone,
        isYou: raw === YOU,
      };
    });
}

/**
 * The final raw -> display map: the user's choices, falling back to the default labels.
 * Only names that actually change are included.
 */
export function resolveNames(people: PersonSummary[], chosen: NameMap = {}): NameMap {
  const out: NameMap = {};
  for (const p of people) {
    const name = chosen[p.raw]?.trim() || p.label;
    if (name !== p.raw) out[p.raw] = name;
  }
  // Choices for names the summary didn't list (shouldn't happen, but don't drop them).
  for (const [raw, name] of Object.entries(chosen)) {
    if (!(raw in out) && name.trim() && name.trim() !== raw) out[raw] = name.trim();
  }
  return out;
}
