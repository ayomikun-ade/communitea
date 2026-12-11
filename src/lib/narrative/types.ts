import type {
  DeckLexicon,
  DeckNarrative,
  DeckTelemetry,
  DuoEntry,
  HighSignalSlices,
  LeaderboardEntry,
  RoastLevel,
} from '@/lib/schema/deck';

export interface NarrativeInput {
  groupName: string;
  telemetry: DeckTelemetry;
  leaderboard: LeaderboardEntry[];
  duos: DuoEntry[];
  lexicon: DeckLexicon;
  slices: HighSignalSlices;
  roastLevel: RoastLevel;
  /** 'duo' for a one-to-one chat: the story is written for two people, not a group. */
  kind?: 'group' | 'duo';
  nightOwlCounts?: Record<string, number>;
}

export interface NarrativeProvider {
  readonly name: string;
  generate(input: NarrativeInput): Promise<DeckNarrative>;
}
