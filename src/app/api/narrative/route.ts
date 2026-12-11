import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/rate-limit';
import { BodyTooLargeError, readJson, TOO_LARGE } from '@/lib/http';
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
import { chatFingerprint } from '@/lib/pro/fingerprint';
import { CLAIM_ERRORS, MAX_ROASTS, passStore } from '@/lib/pro/pass-store';

// Allow for one slow AI attempt plus the backup provider (each is capped at 45s).
export const maxDuration = 120;

const SnippetSchema = z.object({
  date: z.string(),
  sender: z.string(),
  text: z.string(),
});

const NarrativeRequestSchema = z.object({
  // AI roasts are a Pro feature: the paid Pro Pass reference for this chat.
  passRef: z.string().min(4),
  groupName: z.string().min(1),
  roastLevel: RoastLevelSchema,
  kind: z.enum(['group', 'duo']).optional(),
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
  const limited = await rateLimited(req, 'aiRoast');
  if (limited) return limited;

  try {
    const body = await readJson(req);
    const parsed = NarrativeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid narrative payload', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const { passRef, ...input } = parsed.data;
    const claim = await passStore.claim(passRef, chatFingerprint(input.telemetry));
    if (claim !== 'ok') {
      return NextResponse.json({ error: CLAIM_ERRORS[claim] }, { status: 402 });
    }

    const left = await passStore.useRoast(passRef);
    if (left === null) {
      return NextResponse.json(
        { error: `You've used all ${MAX_ROASTS} AI roasts on this Pro Pass.` },
        { status: 429 }
      );
    }

    const result = await generateAiNarrative(input);
    if (result.provider === 'deterministic-fallback') {
      // The AI didn't answer, so this attempt shouldn't count against the pass.
      await passStore.refundRoast(passRef);
      return NextResponse.json({ ...result, roastsLeft: left + 1 });
    }
    return NextResponse.json({ ...result, roastsLeft: left });
  } catch (err) {
    if (err instanceof BodyTooLargeError) return TOO_LARGE();
    return NextResponse.json({ error: 'Failed to generate narrative' }, { status: 500 });
  }
}
