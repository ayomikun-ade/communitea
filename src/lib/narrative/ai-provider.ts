import { DeckNarrativeSchema, type DeckNarrative } from '@/lib/schema/deck';
import { generateDeterministicNarrative } from './deterministic';
import type { NarrativeInput } from './types';

export interface AiNarrativeResult {
  narrative: DeckNarrative;
  provider: 'gemini-2.0-flash' | 'gpt-4o-mini' | 'deterministic-fallback';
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
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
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
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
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
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      temperature: 0.7,
      messages: [
        { role: 'system', content: 'You return only valid JSON matching the requested schema.' },
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const raw = data.choices?.[0]?.message?.content;
  if (!raw) throw new Error('Empty OpenAI response');
  return JSON.parse(raw);
}

export async function generateAiNarrative(input: NarrativeInput): Promise<AiNarrativeResult> {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (geminiKey) {
    try {
      const json = await callGemini(buildPrompt(input), geminiKey);
      const parsed = DeckNarrativeSchema.safeParse(json);
      if (parsed.success) {
        return { narrative: parsed.data, provider: 'gemini-2.0-flash' };
      }
    } catch {
      // Fall through to deterministic fallback
    }
  } else if (openaiKey) {
    try {
      const json = await callOpenAI(buildPrompt(input), openaiKey);
      const parsed = DeckNarrativeSchema.safeParse(json);
      if (parsed.success) {
        return { narrative: parsed.data, provider: 'gpt-4o-mini' };
      }
    } catch {
      // Fall through to deterministic fallback
    }
  }

  return {
    narrative: generateDeterministicNarrative(input),
    provider: 'deterministic-fallback',
  };
}
