import { afterEach, describe, expect, it, vi } from 'vitest';
import { getDemoDeck } from '@/lib/demo/demos';
import { generateAiNarrative } from '@/lib/narrative/ai-provider';
import { DeckNarrativeSchema } from '@/lib/schema/deck';

function demoInput() {
  const demo = getDemoDeck('the-backchannel')!;
  return {
    demo,
    input: {
      groupName: demo.meta.groupName,
      roastLevel: 'chaos' as const,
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
    },
  };
}

describe('generateAiNarrative with Claude', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('asks Claude for schema-shaped JSON and uses its story', async () => {
    const { demo, input } = demoInput();
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key');
    const requests: { url: string; body: Record<string, unknown> }[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        requests.push({ url: String(url), body: JSON.parse(String(init?.body)) });
        return new Response(
          JSON.stringify({
            id: 'msg_test',
            type: 'message',
            role: 'assistant',
            model: 'claude-haiku-5-5',
            content: [{ type: 'text', text: JSON.stringify(demo.narrative) }],
            stop_reason: 'end_turn',
            stop_sequence: null,
            usage: { input_tokens: 20000, output_tokens: 3000 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      })
    );

    const res = await generateAiNarrative(input);

    expect(res.provider).toBe('claude-haiku-5-5');
    expect(res.narrative.tagline).toBe(demo.narrative.tagline);
    expect(requests).toHaveLength(1);
    expect(requests[0].url).toContain('/v1/messages');
    expect(requests[0].body.model).toBe('claude-haiku-5-5');
    const format = (requests[0].body.output_config as { format: { type: string } }).format;
    expect(format.type).toBe('json_schema');
  });

  it('falls through to the built-in story when Claude fails', async () => {
    const { input } = demoInput();
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ type: 'error', error: { type: 'api_error', message: 'boom' } }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
      )
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await generateAiNarrative(input);

    expect(res.provider).toBe('deterministic-fallback');
  });
});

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
