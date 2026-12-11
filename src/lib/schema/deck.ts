import { z } from 'zod';

// Only 'poster' and 'poster-dark' are offered. The rest are retired but still
// parse, so decks saved before the redesign keep loading (they render as Poster Dark).
export const DeckThemeSchema = z.enum([
  'poster',
  'poster-dark',
  'neobrutalism',
  'glass-og',
  'retro-terminal',
  'y2k-receipt',
]);
export type DeckTheme = z.infer<typeof DeckThemeSchema>;

export const RoastLevelSchema = z.enum(['wholesome', 'unhinged', 'chaos']);
export type RoastLevel = z.infer<typeof RoastLevelSchema>;

export const DeckMetaSchema = z.object({
  id: z.string(),
  groupName: z.string(),
  platform: z.literal('whatsapp'),
  dateRange: z.object({
    start: z.string(),
    end: z.string(),
    days: z.number().int().nonnegative(),
  }),
  theme: DeckThemeSchema,
  roastLevel: RoastLevelSchema,
  /** The stretch of chat this recap covers (absent = all time). */
  period: z.object({ id: z.string().max(12), label: z.string().max(40) }).optional(),
  /** 'duo' for a one-to-one chat (two people, no group events). Absent = group. */
  kind: z.enum(['group', 'duo']).optional(),
  /** 'ai' once a Pro AI roast has replaced the built-in narrative. */
  narrativeSource: z.enum(['deterministic', 'ai']).optional(),
  generatedAt: z.string(),
});

export const MonthlyVolumeSchema = z.object({
  month: z.string(),
  key: z.string(),
  count: z.number().int().nonnegative(),
  hot: z.boolean(),
});

export const DayOfWeekVolumeSchema = z.object({
  day: z.string(),
  count: z.number().int().nonnegative(),
});

export const DeckTelemetrySchema = z.object({
  totalMessages: z.number().int().nonnegative(),
  totalMedia: z.number().int().nonnegative(),
  totalStickers: z.number().int().nonnegative(),
  mediaPct: z.number().nonnegative(),
  activeDays: z.number().int().nonnegative(),
  avgMessagesPerDay: z.number().nonnegative(),
  activeMembers: z.number().int().nonnegative(),
  departedMembers: z.number().int().nonnegative(),
  deletedCount: z.number().int().nonnegative(),
  monthly: z.array(MonthlyVolumeSchema),
  hourly: z.array(z.number().int().nonnegative()).length(24),
  dayOfWeek: z.array(DayOfWeekVolumeSchema),
  loudestDay: z.object({
    date: z.string(),
    count: z.number().int().nonnegative(),
    sample: z.string(),
  }),
  loudestHour: z.object({
    date: z.string(),
    hour: z.string(),
    count: z.number().int().nonnegative(),
  }),
  /** The five busiest days (optional: decks made before this existed don't have it). */
  topDays: z
    .array(z.object({ date: z.string(), count: z.number().int().nonnegative() }))
    .optional(),
  /**
   * Identifies the whole chat (every period of it) for the Pro Pass: the fingerprint of the
   * all-time stats. Older decks don't have it; theirs is computed from these stats instead.
   */
  chatKey: z
    .string()
    .regex(/^[0-9a-f]{16}$/)
    .optional(),
  /** The longest gap between two messages (optional: older decks don't have it). */
  longestSilence: z
    .object({
      hours: z.number().nonnegative(),
      /** Date of the last message before the silence, and of the one that broke it. */
      from: z.string(),
      to: z.string(),
      brokenBy: z.string(),
    })
    .optional(),
});

export const LeaderboardEntrySchema = z.object({
  name: z.string(),
  messages: z.number().int().nonnegative(),
  pct: z.number().nonnegative(),
  stickers: z.number().int().nonnegative(),
  media: z.number().int().nonnegative(),
  stickerRate: z.number().nonnegative(),
  avgLength: z.number().nonnegative(),
  activeDays: z.number().int().nonnegative(),
  // Head-to-head stats (shown for one-to-one chats). Older decks don't have them.
  /** Conversations they started (first message after 6+ quiet hours). */
  starts: z.number().int().nonnegative().optional(),
  /** Median minutes to reply to the other person (replies within 12 hours). */
  replyMins: z.number().nonnegative().optional(),
  /** Follow-ups sent 30+ minutes after their own message with no reply in between. */
  doubleTexts: z.number().int().nonnegative().optional(),
  /** Messages sent between midnight and 5am. */
  night: z.number().int().nonnegative().optional(),
});

export const DuoEntrySchema = z.object({
  a: z.string(),
  b: z.string(),
  interactions: z.number().int().nonnegative(),
});

export const DeckLexiconSchema = z.object({
  topEmojis: z.array(z.object({ emoji: z.string(), count: z.number().int().nonnegative() })),
  topWords: z.array(z.object({ word: z.string(), count: z.number().int().nonnegative() })),
  topBigrams: z.array(z.object({ phrase: z.string(), count: z.number().int().nonnegative() })),
});

export const PollSummarySchema = z.object({
  question: z.string(),
  options: z.array(z.object({ label: z.string(), votes: z.number().int().nonnegative() })),
  totalVotes: z.number().int().nonnegative(),
  sender: z.string(),
  date: z.string(),
});

export const RenameEventSchema = z.object({
  date: z.string(),
  actor: z.string(),
  from: z.string().optional(),
  to: z.string(),
});

/** The head-to-head stats compared in a one-to-one chat, in slide order. */
export const VERSUS_STATS = ['first', 'reply', 'double', 'night', 'length', 'media'] as const;
export type VersusStat = (typeof VERSUS_STATS)[number];

/** Slides that can carry a one-line AI caption explaining the stat. */
export const CAPTION_SLIDES = [
  'volume',
  'months',
  'clock',
  'loudest',
  'leaderboard',
  'duos',
  'emoji',
  'lore',
] as const;
export type CaptionSlide = (typeof CAPTION_SLIDES)[number];

const lenient = <T extends z.ZodTypeAny>(schema: T) => schema.optional().catch(undefined);

export const DeckStorySchema = z.object({
  captions: lenient(
    z.object(
      Object.fromEntries(CAPTION_SLIDES.map((k) => [k, lenient(z.string())])) as Record<
        CaptionSlide,
        z.ZodCatch<z.ZodOptional<z.ZodString>>
      >
    )
  ),
  loudestDays: lenient(
    z.array(z.object({ date: z.string(), title: z.string(), summary: z.string() })).max(5)
  ),
  mvp: lenient(z.object({ name: z.string(), headline: z.string() })),
  duoNicknames: lenient(z.array(z.object({ a: z.string(), b: z.string(), nickname: z.string() }))),
  /** One-to-one chats: a one-line verdict per head-to-head stat. */
  versus: lenient(
    z.array(z.object({ id: z.enum(VERSUS_STATS), line: z.string() })).max(VERSUS_STATS.length)
  ),
});

export const DeckNarrativeSchema = z.object({
  chaosRank: z.string(),
  chaosScore: z.number().min(0).max(100),
  tagline: z.string(),
  chaosHighlights: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      date: z.string().optional(),
    })
  ),
  awards: z.array(
    z.object({
      award: z.string(),
      emoji: z.string(),
      winner: z.string(),
      reason: z.string(),
    })
  ),
  dossiers: z.array(
    z.object({
      name: z.string(),
      archetype: z.string(),
      badge: z.string(),
      bio: z.string(),
      /** Pro: a signature line they actually sent, and their signature words. */
      quote: z.string().optional().catch(undefined),
      words: z.array(z.string()).max(4).optional().catch(undefined),
    })
  ),
  quotes: z.array(
    z.object({
      author: z.string(),
      text: z.string(),
      date: z.string().optional(),
    })
  ),
  /** Pro story layer (AI roast only). Every part is optional and dropped if malformed. */
  story: z
    .lazy(() => DeckStorySchema)
    .optional()
    .catch(undefined),
});

export const DeckJSONSchema = z.object({
  meta: DeckMetaSchema,
  telemetry: DeckTelemetrySchema,
  leaderboard: z.array(LeaderboardEntrySchema),
  duos: z.array(DuoEntrySchema),
  lexicon: DeckLexiconSchema,
  polls: z.array(PollSummarySchema),
  renames: z.array(RenameEventSchema),
  narrative: DeckNarrativeSchema,
  privacy: z.object({
    namesAliased: z.boolean(),
    piiStripped: z.boolean(),
  }),
});

export type DeckMeta = z.infer<typeof DeckMetaSchema>;
export type DeckTelemetry = z.infer<typeof DeckTelemetrySchema>;
export type LeaderboardEntry = z.infer<typeof LeaderboardEntrySchema>;
export type DuoEntry = z.infer<typeof DuoEntrySchema>;
export type DeckLexicon = z.infer<typeof DeckLexiconSchema>;
export type PollSummary = z.infer<typeof PollSummarySchema>;
export type RenameEvent = z.infer<typeof RenameEventSchema>;
export type DeckNarrative = z.infer<typeof DeckNarrativeSchema>;
export type DeckStory = z.infer<typeof DeckStorySchema>;
export type DeckJSON = z.infer<typeof DeckJSONSchema>;

export interface HighSignalSnippet {
  date: string;
  sender: string;
  text: string;
}

export interface HighSignalSlices {
  loudestDaysSnippets: HighSignalSnippet[];
  loudestHoursSnippets: HighSignalSnippet[];
  renames: RenameEvent[];
  polls: PollSummary[];
  stratifiedSamples: HighSignalSnippet[];
  longestMessages: HighSignalSnippet[];
}
