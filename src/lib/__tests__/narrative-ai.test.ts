import { describe, expect, it } from 'vitest';
import { getDemoDeck } from '@/lib/demo/demos';
import { generateAiNarrative } from '@/lib/narrative/ai-provider';
import { DeckNarrativeSchema } from '@/lib/schema/deck';

describe('generateAiNarrative', () => {
  it('falls back to deterministic narrative when no LLM API keys are configured', async () => {
    const demo = getDemoDeck('the-backchannel')!;
    const res = await generateAiNarrative({
      groupName: demo.meta.groupName,
      roastLevel: 'chaos',
      telemetry: demo.telemetry,
      leaderboard: demo.leaderboard,
      duos: demo.duos,
      lexicon: demo.lexicon,
      slices: {
        loudestDaysSnippets: [],
        loudestHoursSnippets: [],
        renames: demo.renames,
        polls: demo.polls,
        stratifiedSamples: [],
        longestMessages: demo.narrative.quotes.map((q) => ({
          date: q.date ?? '2026-10-14',
          sender: q.author,
          text: q.text,
        })),
      },
    });

    expect(res.provider).toBe('deterministic-fallback');
    expect(DeckNarrativeSchema.safeParse(res.narrative).success).toBe(true);
  });
});
