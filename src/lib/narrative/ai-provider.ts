import { DeckNarrativeSchema, type DeckNarrative } from '@/lib/schema/deck';
import { generateDeterministicNarrative } from './deterministic';
import type { NarrativeInput } from './types';
import { callClaude, CLAUDE_MODEL } from './claude';

/**
 * Model IDs. Providers retire models on a schedule (gemini-2.0-flash shut down on
 * 1 Jun 2026; gpt-4o-mini retires 14 Jan 2027), so these can be overridden per deploy
 * with GEMINI_MODEL / OPENAI_MODEL / ANTHROPIC_MODEL without a code change.
 * Defaults checked against the providers' model pages on 8 Dec 2026.
 */
const GEMINI_MODEL = () => process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
const OPENAI_MODEL = () => process.env.OPENAI_MODEL?.trim() || 'gpt-6-luna';

export interface AiNarrativeResult {
  narrative: DeckNarrative;
  /** The model that wrote it, or 'deterministic-fallback' when no AI was used. */
  provider: string;
}

/** Evenly thins a list to at most `max` items (keeps the spread across members/time). */
function spread<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items;
  const step = items.length / max;
  return Array.from({ length: max }, (_, i) => items[Math.floor(i * step)]);
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text);

/** Caps every free-text field, so an oversized request can't run up the AI bill. */
function clipInput(input: NarrativeInput): NarrativeInput {
  const snip = <T extends { sender: string; text: string }>(m: T): T => ({
    ...m,
    sender: clip(m.sender, 60),
    text: clip(m.text, 500),
  });
  const s = input.slices;
  return {
    ...input,
    groupName: clip(input.groupName, 80),
    slices: {
      ...s,
      loudestDaysSnippets: s.loudestDaysSnippets.map(snip),
      loudestHoursSnippets: s.loudestHoursSnippets.map(snip),
      stratifiedSamples: s.stratifiedSamples.map(snip),
      longestMessages: s.longestMessages.map((m) => ({ ...snip(m), text: clip(m.text, 1200) })),
    },
  };
}

function buildPrompt(raw: NarrativeInput): string {
  const input = clipInput(raw);
  const toneGuide =
    input.roastLevel === 'wholesome'
      ? 'Warm, celebratory, affectionate, and hype-filled.'
      : input.roastLevel === 'chaos'
        ? 'Unfiltered, dramatic, hilarious, and playfully ruthless (never hateful or cruel).'
        : 'Witty, chaotic, and playful group-chat banter.';

  const t = input.telemetry;
  const peakHour = t.hourly.indexOf(Math.max(...t.hourly));
  const night = t.hourly.slice(0, 5).reduce((a, b) => a + b, 0);

  const payload = {
    groupName: input.groupName,
    roastLevel: input.roastLevel,
    telemetry: {
      totalMessages: t.totalMessages,
      totalMedia: t.totalMedia,
      totalStickers: t.totalStickers,
      deletedMessages: t.deletedCount,
      activeDays: t.activeDays,
      avgMessagesPerDay: t.avgMessagesPerDay,
      activeMembers: t.activeMembers,
      departedMembers: t.departedMembers,
      monthly: t.monthly.map((m) => ({ month: m.key, count: m.count, peak: m.hot })),
      peakHour: `${String(peakHour).padStart(2, '0')}:00`,
      midnightTo5amShare: t.totalMessages
        ? Math.round((night / t.totalMessages) * 100) + '%'
        : '0%',
      busiestWeekday: [...t.dayOfWeek].sort((a, b) => b.count - a.count)[0]?.day,
      loudestDay: t.loudestDay,
      loudestHour: t.loudestHour,
      topDays: t.topDays ?? [{ date: t.loudestDay.date, count: t.loudestDay.count }],
    },
    leaderboard: input.leaderboard.slice(0, 8),
    duos: input.duos.slice(0, 6),
    lexicon: {
      topEmojis: input.lexicon.topEmojis.slice(0, 6),
      topWords: input.lexicon.topWords.slice(0, 12),
      topPhrases: input.lexicon.topBigrams.slice(0, 6),
    },
    renames: input.slices.renames.slice(-6),
    polls: input.slices.polls.slice(0, 4),
    // Real messages to ground the story in (date, sender, text).
    messagesFromLoudestDays: input.slices.loudestDaysSnippets.slice(0, 40),
    messagesFromLoudestHours: input.slices.loudestHoursSnippets.slice(0, 24),
    messagesSampledAcrossMembers: spread(input.slices.stratifiedSamples, 150),
    longestMessages: input.slices.longestMessages.slice(0, 10),
  };

  // One-to-one chats get a story about two people, with head-to-head verdicts.
  const duo = input.kind === 'duo' && input.leaderboard.length === 2;
  const [p1, p2] = input.leaderboard.map((m) => m.name);
  const intro = duo
    ? `You are writing a playful year-in-review recap of a WhatsApp chat between two people, ${p1} and ${p2}. Don't assume how they know each other: they could be best friends, siblings, partners, colleagues or anything else, so write about how they talk, not what they are to each other.`
    : `You are writing a playful year-in-review recap for a WhatsApp group chat called "${input.groupName}".`;

  return [
    intro,
    `Tone: ${toneGuide} Casual, the way friends in this chat talk; light Nigerian/West African slang is welcome where the chat itself uses it.`,
    ``,
    `RULES (follow all of them):`,
    `1. Ground everything in the data and messages provided. Never invent events, numbers, dates or quotes. If you are not sure something happened, leave it out.`,
    `2. Every "quote" must be copied exactly from a message in the data, by the person it is attributed to.`,
    `3. Never mention or guess anyone's romantic or sex life, sexuality, religion, health, money or appearance, and never reveal phone numbers, emails or addresses, even if the messages discuss them.`,
    `4. Roast behaviour in the chat (lateness, sticker spam, essays, vanishing), never who someone is. Nothing hateful, nothing that could genuinely hurt.`,
    `5. No emoji anywhere except the single "emoji" value on each award.`,
    `6. Keep every caption to one sentence of at most 120 characters.`,
    ``,
    `Return ONLY valid JSON with exactly this shape:`,
    `{`,
    `  "chaosRank": "short 2-4 word rank title",`,
    `  "chaosScore": integer 0-100,`,
    duo
      ? `  "tagline": "1 punchy sentence about the two of them",`
      : `  "tagline": "1 punchy sentence summarizing the group",`,
    `  "chaosHighlights": [5 to 7 of the year's most memorable moments, as { "title": "3-6 word title", "description": "1-2 sentences on what happened", "date": "YYYY-MM-DD" }],`,
    duo
      ? `  "awards": [4 to 5 head-to-head awards, each won by exactly one of the two (never both), as { "award": "...", "emoji": "one emoji", "winner": "one name", "reason": "1 sentence" }],`
      : `  "awards": [6 to 8 awards, as { "award": "...", "emoji": "one emoji", "winner": "member name (or two names joined with &)", "reason": "1 sentence" }; one of them is for the fastest replier: the lowest replyMins (median minutes to reply) among members with plenty of messages],`,
    `  "dossiers": [one per member in the leaderboard (max 6), as { "name": "...", "archetype": "2-4 words", "badge": "SHORT TAG, max 8 chars", "bio": "1 sentence", "quote": "a line they actually sent", "words": ["2-3 words or phrases they use a lot"] }],`,
    `  "quotes": [3 to 5 of the funniest lines, as { "author": "...", "text": "exact quote", "date": "YYYY-MM-DD" }],`,
    `  "story": {`,
    `    "captions": {`,
    `      "volume": "what kept the chat this busy",`,
    `      "months": "why the peak month(s) went off",`,
    `      "clock": "what the chat is like at its peak hour or late at night",`,
    `      "loudest": "what happened on the loudest day",`,
    duo
      ? `      "leaderboard": "who carries this chat between the two of them",`
      : `      "leaderboard": "the story of who carried the chat",`,
    duo
      ? `      "duos": "what the two of them go back and forth about most",`
      : `      "duos": "what the top duo is always going back and forth about",`,
    duo
      ? `      "emoji": "what their favourite emoji and words say about them",`
      : `      "emoji": "what the group's favourite emoji and words say about it",`,
    `      "lore": "the story behind the renames or the top poll"`,
    `    },`,
    `    "loudestDays": [for each entry in telemetry.topDays, in that order: { "date": "same date", "title": "3-6 words", "summary": "what happened, max 110 characters" }],`,
    ...(duo
      ? [
          `    "mvp": { "name": "whichever of the two is the main character of this chat", "headline": "1-2 sentences on why" },`,
          `    "duoNicknames": [exactly one entry: { "a": "${p1}", "b": "${p2}", "nickname": "2-5 word nickname for the two of them" }],`,
          `    "versus": [one per head-to-head stat, as { "id": "...", "line": "a funny one-line verdict naming who wins, max 70 characters" }, for these ids, using each person's leaderboard numbers: "first" (starts: conversations they started), "reply" (replyMins: median minutes to reply, lower is faster), "double" (doubleTexts: follow-ups with no reply), "night" (night: messages between midnight and 5am), "length" (avgLength: characters per message), "media" (media: photos, videos and stickers)]`,
        ]
      : [
          `    "mvp": { "name": "the #1 member in the leaderboard", "headline": "1-2 sentences on why they are the MVP" },`,
          `    "duoNicknames": [for each duo: { "a": "...", "b": "...", "nickname": "2-5 word nickname for the pair" }]`,
        ]),
    `  }`,
    `}`,
    ``,
    `Data:`,
    JSON.stringify(payload),
  ].join('\n');
}

/** Give up on a provider after this long, so a hung AI call fails fast with a clear message. */
const AI_TIMEOUT_MS = 45_000;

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
    signal: AbortSignal.timeout(AI_TIMEOUT_MS),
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
    signal: AbortSignal.timeout(AI_TIMEOUT_MS),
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

const normalize = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/**
 * Drops anything the AI couldn't have got from the data: quotes that don't appear in
 * the messages we sent, "loudest days" that aren't real top days, and MVP / duo entries
 * for people who aren't in the chat. Exported for tests.
 */
export function groundNarrative(narrative: DeckNarrative, input: NarrativeInput): DeckNarrative {
  const corpus = [
    ...input.slices.loudestDaysSnippets,
    ...input.slices.loudestHoursSnippets,
    ...input.slices.stratifiedSamples,
    ...input.slices.longestMessages,
  ].map((m) => ({ sender: normalize(m.sender), text: normalize(m.text) }));
  const said = (author: string | undefined, quote: string) => {
    const q = normalize(quote);
    if (q.length < 4) return false;
    const who = author ? normalize(author) : null;
    return corpus.some((m) => m.text.includes(q) && (!who || m.sender === who));
  };

  const members = new Set(input.leaderboard.map((m) => normalize(m.name)));
  const isMember = (n: string) => members.has(normalize(n));
  const topDays = new Set(
    (input.telemetry.topDays ?? [{ date: input.telemetry.loudestDay.date }]).map((d) => d.date)
  );
  const story = narrative.story;

  return {
    ...narrative,
    quotes: narrative.quotes.filter((q) => said(q.author, q.text)),
    // In a one-to-one chat an award goes to one person, never "both of you".
    awards:
      input.kind === 'duo' ? narrative.awards.filter((a) => isMember(a.winner)) : narrative.awards,
    dossiers: narrative.dossiers.map((d) => ({
      ...d,
      quote: d.quote && said(d.name, d.quote) ? d.quote : undefined,
    })),
    story: story && {
      ...story,
      loudestDays: story.loudestDays?.filter((d) => topDays.has(d.date)),
      mvp: story.mvp && isMember(story.mvp.name) ? story.mvp : undefined,
      duoNicknames: story.duoNicknames?.filter((d) => isMember(d.a) && isMember(d.b)),
      // Head-to-head verdicts only make sense for a one-to-one chat.
      versus: input.kind === 'duo' ? story.versus : undefined,
    },
  };
}

export async function generateAiNarrative(input: NarrativeInput): Promise<AiNarrativeResult> {
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const prompt = buildPrompt(input);

  // Try each configured provider in turn; failures are logged (a retired model or bad key
  // otherwise looks like "the AI isn't available" forever) and fall through.
  // Claude goes first when its key is set; Gemini and OpenAI stay as backups.
  const attempts: { name: string; run: () => Promise<unknown> }[] = [];
  if (anthropicKey) {
    attempts.push({
      name: CLAUDE_MODEL(),
      run: () => callClaude(prompt, anthropicKey, AI_TIMEOUT_MS),
    });
  }
  if (geminiKey) attempts.push({ name: GEMINI_MODEL(), run: () => callGemini(prompt, geminiKey) });
  if (openaiKey) attempts.push({ name: OPENAI_MODEL(), run: () => callOpenAI(prompt, openaiKey) });

  for (const attempt of attempts) {
    try {
      const parsed = DeckNarrativeSchema.safeParse(await attempt.run());
      if (parsed.success) {
        return { narrative: groundNarrative(parsed.data, input), provider: attempt.name };
      }
      console.error(`[narrative] ${attempt.name} returned JSON that doesn't match the schema`);
    } catch (err) {
      console.error(
        `[narrative] ${attempt.name} failed:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  return {
    narrative: generateDeterministicNarrative(input),
    provider: 'deterministic-fallback',
  };
}
