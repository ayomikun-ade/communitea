import Anthropic from '@anthropic-ai/sdk';
import { CAPTION_SLIDES, VERSUS_STATS } from '@/lib/schema/deck';

/**
 * Claude as the story writer. Haiku 5.5 by default: about half a US cent per roast at
 * our prompt size. Override with ANTHROPIC_MODEL (e.g. claude-sonnet-5-5) without a
 * code change.
 */
export const CLAUDE_MODEL = () => process.env.ANTHROPIC_MODEL?.trim() || 'claude-haiku-5-5';

const str = { type: 'string' } as const;
const strList = { type: 'array', items: str } as const;

function obj(properties: Record<string, unknown>, optional: string[] = []) {
  return {
    type: 'object',
    properties,
    required: Object.keys(properties).filter((k) => !optional.includes(k)),
    additionalProperties: false,
  };
}

/**
 * The narrative's shape as JSON Schema, for Claude's structured outputs: the reply is
 * guaranteed to parse and to have every field. Mirrors DeckNarrativeSchema (which is
 * still applied afterwards, along with the grounding checks); limits like "5 to 7
 * highlights" and the score range stay in the prompt, since the schema can't carry them.
 */
const NARRATIVE_JSON_SCHEMA = obj({
  chaosRank: str,
  chaosScore: { type: 'integer' },
  tagline: str,
  chaosHighlights: {
    type: 'array',
    items: obj({ title: str, description: str, date: str }, ['date']),
  },
  awards: { type: 'array', items: obj({ award: str, emoji: str, winner: str, reason: str }) },
  dossiers: {
    type: 'array',
    items: obj({ name: str, archetype: str, badge: str, bio: str, quote: str, words: strList }, [
      'quote',
      'words',
    ]),
  },
  quotes: { type: 'array', items: obj({ author: str, text: str, date: str }, ['date']) },
  story: obj(
    {
      captions: obj(Object.fromEntries(CAPTION_SLIDES.map((k) => [k, str]))),
      loudestDays: { type: 'array', items: obj({ date: str, title: str, summary: str }) },
      mvp: obj({ name: str, headline: str }),
      duoNicknames: { type: 'array', items: obj({ a: str, b: str, nickname: str }) },
      // One-to-one chats only, so optional.
      versus: {
        type: 'array',
        items: obj({ id: { type: 'string', enum: [...VERSUS_STATS] }, line: str }),
      },
    },
    ['versus']
  ),
});

export async function callClaude(
  prompt: string,
  apiKey: string,
  timeoutMs: number
): Promise<unknown> {
  // One attempt per request, like the other providers: the route has a time limit, and
  // the next provider (if configured) is the retry.
  const client = new Anthropic({ apiKey, timeout: timeoutMs, maxRetries: 0 });
  const model = CLAUDE_MODEL();

  const response = await client.messages.create({
    model,
    max_tokens: 16000,
    output_config: {
      effort: 'medium',
      format: { type: 'json_schema', schema: NARRATIVE_JSON_SCHEMA },
    },
    messages: [{ role: 'user', content: prompt }],
  });

  if (response.stop_reason === 'refusal') {
    throw new Error(
      `Claude ${model} declined (${response.stop_details?.category ?? 'no category'})`
    );
  }
  if (response.stop_reason === 'max_tokens') {
    throw new Error(`Claude ${model} ran out of output tokens`);
  }
  const text = response.content.find((b) => b.type === 'text');
  if (!text || text.type !== 'text') throw new Error(`Empty Claude ${model} response`);
  return JSON.parse(text.text);
}
