import { computeAnalytics } from '@/lib/analytics/engine';
import { generateDeterministicNarrative } from '@/lib/narrative/deterministic';
import type { DateOrder, ParseMeta, PrivacyOptions } from '@/lib/parsers/types';
import { applyPrivacyMask, parseWhatsAppChat } from '@/lib/parsers/whatsapp';
import type { DeckJSON, HighSignalSlices, RoastLevel } from '@/lib/schema/deck';
import {
  resolveNames,
  summarizePeople,
  type NameMap,
  type PersonSummary,
} from '@/lib/people/names';
import { chatFingerprint } from '@/lib/pro/fingerprint';
import { detectChatKind } from '@/lib/deck/kind';
import { filterByPeriod, periodOptions, type Period, type PeriodOption } from './period';

export interface BuildDeckOptions {
  text: string;
  fileName?: string;
  dateOrder?: DateOrder;
  roastLevel?: RoastLevel;
  privacy?: PrivacyOptions;
  /** Names chosen in the "Who's who" step (raw -> display; equal values merge). */
  names?: NameMap;
  /** Which stretch of the chat to recap (default: all time). */
  period?: Period;
  /** Group or one-to-one, as chosen in Who's who (default: detected). Only applies when
   *  exactly two people talk; a bigger chat is always a group. */
  kind?: 'group' | 'duo';
}

export interface BuildDeckResult {
  deck: DeckJSON;
  parseMeta: ParseMeta;
  slices: HighSignalSlices;
  /** Everyone in the export by their original names, for the "Who's who" step. */
  people: PersonSummary[];
  /** The periods worth offering for this chat, "All time" first. */
  periods: PeriodOption[];
  /** Who's who for each period, so switching period doesn't need another read. */
  peopleByPeriod: Record<string, PersonSummary[]>;
  /** Exactly two people talk, so Who's who can offer "group" or "just the two of us". */
  twoPeople: boolean;
}

export function buildDeckFromWhatsAppText(
  options: BuildDeckOptions,
  onProgress?: (stage: 'parsing' | 'analyzing' | 'crafting') => void
): BuildDeckResult {
  onProgress?.('parsing');
  const rawParsed = parseWhatsAppChat(options.text, {
    dateOrder: options.dateOrder ?? 'auto',
    fileName: options.fileName,
  });

  const privacy = options.privacy ?? { aliasNames: false, stripPii: true };
  const periods = periodOptions(rawParsed);
  const period = periods.find((p) => p.id === options.period) ?? periods[0];
  const inPeriod = filterByPeriod(rawParsed, period.id);
  // Phone-number "names" become Member 1, 2… when phones are hidden, unless renamed.
  const people = summarizePeople(inPeriod, privacy.stripPii);
  const masked = applyPrivacyMask(inPeriod, {
    aliasNames: privacy.aliasNames,
    stripPii: privacy.stripPii,
    names: resolveNames(people, options.names),
  });

  onProgress?.('analyzing');
  const analytics = computeAnalytics(masked);
  // The Pro Pass follows the whole chat, whichever period is recapped.
  const chatKey = chatFingerprint(
    period.id === 'all' ? analytics.telemetry : computeAnalytics(rawParsed).telemetry
  );
  analytics.telemetry.chatKey = chatKey;

  onProgress?.('crafting');
  const roastLevel = options.roastLevel ?? 'unhinged';
  const groupName = masked.meta.inferredGroupName ?? 'GROUP CHAT';
  // Decided on the whole chat, so every period of it is told the same way.
  const twoPeople = new Set(rawParsed.messages.map((m) => m.sender)).size === 2;
  const kind = twoPeople ? (options.kind ?? detectChatKind(rawParsed, options.fileName)) : 'group';
  const narrative = generateDeterministicNarrative({
    groupName,
    telemetry: analytics.telemetry,
    leaderboard: analytics.leaderboard,
    duos: analytics.duos,
    lexicon: analytics.lexicon,
    slices: analytics.slices,
    roastLevel,
    kind,
  });

  const deck: DeckJSON = {
    meta: {
      id: `local-${Date.now().toString(36)}`,
      groupName,
      platform: 'whatsapp',
      dateRange: analytics.dateRange,
      theme: 'poster',
      roastLevel,
      ...(kind === 'duo' ? { kind } : {}),
      ...(period.id === 'all' ? {} : { period: { id: period.id, label: period.label } }),
      generatedAt: new Date().toISOString(),
    },
    telemetry: analytics.telemetry,
    leaderboard: analytics.leaderboard,
    duos: analytics.duos,
    lexicon: analytics.lexicon,
    polls: masked.polls,
    renames: masked.renames,
    narrative,
    privacy: {
      namesAliased: privacy.aliasNames,
      piiStripped: privacy.stripPii,
    },
  };

  return {
    deck,
    parseMeta: masked.meta,
    slices: analytics.slices,
    people,
    periods,
    twoPeople,
    peopleByPeriod: Object.fromEntries(
      periods.map((p) => [
        p.id,
        p.id === period.id
          ? people
          : summarizePeople(filterByPeriod(rawParsed, p.id), privacy.stripPii),
      ])
    ),
  };
}
