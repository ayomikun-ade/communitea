import { DeckNarrativeSchema, type DeckNarrative } from '@/lib/schema/deck';
import { generateDeterministicNarrative } from './deterministic';
import type { NarrativeInput } from './types';

/**
 * Model IDs. Providers retire models on a schedule (gemini-2.0-flash shut down on
 * 1 Jun 2026; gpt-4o-mini retires 14 Jan 2027), so these can be overridden per deploy
 * with GEMINI_MODEL / OPENAI_MODEL without a code change.
 * Defaults checked against the providers' model pages on 8 Dec 2026.
 */
const GEMINI_MODEL = () => process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
const OPENAI_MODEL = () => process.env.OPENAI_MODEL?.trim() || 'gpt-6-luna';

export interface AiNarrativeResult {
  narrative: DeckNarrative;
  /** The model that wrote it, or 'deterministic-fallback' when no AI was used. */
  provider: string;
}

function buildPrompt(input: NarrativeInput): string {
  const toneGuide =
    input.roastLevel === 'wholesome'
      ? 'Warm, celebratory, affectionate, and hype-filled.'
      : input.roastLevel === 'chaos'
        ? 'Unfiltered, dramatic, hilarious, and playfully ruthless (never hateful or cruel).'
        : 'Witty, chaotic, and playful group-chat banter.';

  const payload = {
    groupName: input.groupName,
    roastLevel: input.roastLevel,
    telemetry: {
      totalMessages: input.telemetry.totalMessages,
      totalMedia: input.telemetry.totalMedia,
      totalStickers: input.telemetry.totalStickers,
      activeDays: input.telemetry.activeDays,
      avgMessagesPerDay: input.telemetry.avgMessagesPerDay,
      activeMembers: input.telemetry.activeMembers,
      departedMembers: input.telemetry.departedMembers,
      loudestDay: input.telemetry.loudestDay,
      loudestHour: input.telemetry.loudestHour,
    },
    leaderboard: input.leaderboard.slice(0, 8),
    duos: input.duos.slice(0, 5),
    lexicon: {
      topEmojis: input.lexicon.topEmojis.slice(0, 6),
      topWords: input.lexicon.topWords.slice(0, 10),
    },
    slices: {
      renames: input.slices.renames.slice(-5),
      polls: input.slices.polls.slice(0, 3),
      loudestDaysSnippets: input.slices.loudestDaysSnippets.slice(0, 15),
      stratifiedSamples: input.slices.stratifiedSamples.slice(0, 25),
      longestMessages: input.slices.longestMessages.slice(0, 5),
    },
  };

  return [
    `You are writing a playful year-in-review recap for a WhatsApp group chat called "${input.groupName}".`,
    `Tone: ${toneGuide}`,
    `CRITICAL RULE: Ground EVERY quote, award, and highlight strictly in the provided telemetry and message snippets. Never invent events or quotes not supported by the data.`,
    `Do NOT use emoji in any text field. The only emoji allowed is the single "emoji" value on each award.`,
    `Return ONLY valid JSON matching this exact shape:`,
    `{`,
    `  "chaosRank": "short 2-4 word rank title",`,
    `  "chaosScore": integer 0-100,`,
    `  "tagline": "1 punchy sentence summarizing the group",`,
    `  "chaosHighlights": [{ "title": "...", "description": "...", "date": "YYYY-MM-DD" }],`,
    `  "awards": [{ "award": "...", "emoji": "👑", "winner": "member name", "reason": "..." }],`,
    `  "dossiers": [{ "name": "member name", "archetype": "...", "badge": "SHORT", "bio": "..." }],`,
    `  "quotes": [{ "author": "member name", "text": "exact grounded quote", "date": "YYYY-MM-DD" }]`,
    `}`,
    `Data:`,
    JSON.stringify(payload),
  ].join('\n');
}

async function callGemini(prompt: string, apiKey: string): Promise<unknown> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL())}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.7,
      },
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Gemini ${GEMINI_MODEL()} HTTP ${res.status}: ${detail.slice(0, 300)}`);
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error('Empty Gemini response');
  return JSON.parse(raw);
}

async function callOpenAI(prompt: string, apiKey: string): Promise<unknown> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL(),
      response_format: { type: 'json_object' },
      temperature: 0.7,
      messages: [
        { role: 'system', content: 'You return only valid JSON matching the requested schema.' },
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`OpenAI ${OPENAI_MODEL()} HTTP ${res.status}: ${detail.slice(0, 300)}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const raw = data.choices?.[0]?.message?.content;
  if (!raw) throw new Error('Empty OpenAI response');
  return JSON.parse(raw);
}

export async function generateAiNarrative(input: NarrativeInput): Promise<AiNarrativeResult> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const prompt = buildPrompt(input);

  // Try each configured provider in turn; failures are logged (a retired model or bad key
  // otherwise looks like "the AI isn't available" forever) and fall through.
  const attempts: { name: string; run: () => Promise<unknown> }[] = [];
  if (geminiKey) attempts.push({ name: GEMINI_MODEL(), run: () => callGemini(prompt, geminiKey) });
  if (openaiKey) attempts.push({ name: OPENAI_MODEL(), run: () => callOpenAI(prompt, openaiKey) });

  for (const attempt of attempts) {
    try {
      const parsed = DeckNarrativeSchema.safeParse(await attempt.run());
      if (parsed.success) return { narrative: parsed.data, provider: attempt.name };
      console.error(`[narrative] ${attempt.name} returned JSON that doesn't match the schema`);
    } catch (err) {
      console.error(`[narrative] ${attempt.name} failed:`, err instanceof Error ? err.message : err);
    }
  }

  return {
    narrative: generateDeterministicNarrative(input),
    provider: 'deterministic-fallback',
  };
}
