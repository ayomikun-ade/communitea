import { computeAnalytics } from '@/lib/analytics/engine';
import { generateDeterministicNarrative } from '@/lib/narrative/deterministic';
import type { DateOrder, ParseMeta, PrivacyOptions } from '@/lib/parsers/types';
import { applyPrivacyMask, parseWhatsAppChat } from '@/lib/parsers/whatsapp';
import type { DeckJSON, HighSignalSlices, RoastLevel } from '@/lib/schema/deck';
import { resolveNames, summarizePeople, type NameMap, type PersonSummary } from '@/lib/people/names';

export interface BuildDeckOptions {
  text: string;
  fileName?: string;
  dateOrder?: DateOrder;
  roastLevel?: RoastLevel;
  privacy?: PrivacyOptions;
  /** Names chosen in the "Who's who" step (raw -> display; equal values merge). */
  names?: NameMap;
}

export interface BuildDeckResult {
  deck: DeckJSON;
  parseMeta: ParseMeta;
  slices: HighSignalSlices;
  /** Everyone in the export by their original names, for the "Who's who" step. */
  people: PersonSummary[];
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
  // Phone-number "names" become Member 1, 2… when phones are hidden, unless renamed.
  const people = summarizePeople(rawParsed, privacy.stripPii);
  const masked = applyPrivacyMask(rawParsed, {
    aliasNames: privacy.aliasNames,
    stripPii: privacy.stripPii,
    names: resolveNames(people, options.names),
  });

  onProgress?.('analyzing');
  const analytics = computeAnalytics(masked);

  onProgress?.('crafting');
  const roastLevel = options.roastLevel ?? 'unhinged';
  const groupName = masked.meta.inferredGroupName ?? 'GROUP CHAT';
  const narrative = generateDeterministicNarrative({
    groupName,
    telemetry: analytics.telemetry,
    leaderboard: analytics.leaderboard,
    duos: analytics.duos,
    lexicon: analytics.lexicon,
    slices: analytics.slices,
    roastLevel,
  });

  const deck: DeckJSON = {
    meta: {
      id: `local-${Date.now().toString(36)}`,
      groupName,
      platform: 'whatsapp',
      dateRange: analytics.dateRange,
      theme: 'poster',
      roastLevel,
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
  };
}
