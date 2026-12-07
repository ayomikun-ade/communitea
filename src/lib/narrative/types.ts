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
  nightOwlCounts?: Record<string, number>;
}

export interface NarrativeProvider {
  readonly name: string;
  generate(input: NarrativeInput): Promise<DeckNarrative>;
}
