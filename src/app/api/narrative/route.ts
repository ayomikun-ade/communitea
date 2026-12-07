import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  DeckLexiconSchema,
  DeckTelemetrySchema,
  DuoEntrySchema,
  LeaderboardEntrySchema,
  PollSummarySchema,
  RenameEventSchema,
  RoastLevelSchema,
} from '@/lib/schema/deck';
import { generateAiNarrative } from '@/lib/narrative/ai-provider';

const SnippetSchema = z.object({
  date: z.string(),
  sender: z.string(),
  text: z.string(),
});

const NarrativeRequestSchema = z.object({
  groupName: z.string().min(1),
  roastLevel: RoastLevelSchema,
  telemetry: DeckTelemetrySchema,
  leaderboard: z.array(LeaderboardEntrySchema),
  duos: z.array(DuoEntrySchema),
  lexicon: DeckLexiconSchema,
  slices: z.object({
    loudestDaysSnippets: z.array(SnippetSchema),
    loudestHoursSnippets: z.array(SnippetSchema),
    renames: z.array(RenameEventSchema),
    polls: z.array(PollSummarySchema),
    stratifiedSamples: z.array(SnippetSchema),
    longestMessages: z.array(SnippetSchema),
  }),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = NarrativeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid narrative payload', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const result = await generateAiNarrative(parsed.data);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Failed to generate narrative' }, { status: 500 });
  }
}
