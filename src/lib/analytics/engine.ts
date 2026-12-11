import type { ParseResult, ParsedMessage } from '@/lib/parsers/types';
import type {
  DayOfWeekVolumeSchema,
  DeckLexicon,
  DeckTelemetry,
  DuoEntry,
  HighSignalSlices,
  HighSignalSnippet,
  LeaderboardEntry,
  MonthlyVolumeSchema,
} from '@/lib/schema/deck';
import type { z } from 'zod';

type MonthlyVolume = z.infer<typeof MonthlyVolumeSchema>;
type DayOfWeekVolume = z.infer<typeof DayOfWeekVolumeSchema>;

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one',
  'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now', 'old', 'see',
  'two', 'way', 'who', 'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use', 'that', 'with',
  'have', 'this', 'will', 'your', 'from', 'they', 'know', 'want', 'been', 'good', 'much',
  'some', 'time', 'very', 'when', 'come', 'here', 'just', 'like', 'long', 'make', 'many',
  'more', 'only', 'over', 'such', 'take', 'than', 'them', 'well', 'were', 'what', 'there',
  'their', 'about', 'would', 'these', 'other', 'which', 'could', 'after', 'first', 'never',
  'think', 'where', 'being', 'every', 'great', 'might', 'shall', 'still', 'those', 'while',
  'because', 'before', 'should', 'through', 'really', 'going', 'right', 'thing', 'things',
  'yeah', 'okay', 'dont', "don't", "i'm", 'ive', "i've", "it's", 'thats', "that's", 'cant',
  "can't", 'didnt', "didn't", 'wont', "won't", 'youre', "you're", 'theyre', 'hes', 'shes',
  'media', 'omitted', 'image', 'video', 'audio', 'sticker', 'deleted', 'message', 'link', 'phone',
  'http', 'https', 'www', 'com',
]);

const EMOJI_RE = /\p{Extended_Pictographic}/gu;

const HOUR = 3_600_000;
/** A message after this much quiet starts a new conversation. */
const NEW_CONVERSATION_MS = 6 * HOUR;
/** Answers slower than this aren't counted as replies. */
const MAX_REPLY_MS = 12 * HOUR;
/** A follow-up to your own message after this long, with no answer, is a double text. */
const DOUBLE_TEXT_MS = 30 * 60_000;

function median(values: number[]): number | undefined {
  if (values.length === 0) return undefined;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export interface AnalyticsOutput {
  dateRange: { start: string; end: string; days: number };
  telemetry: DeckTelemetry;
  leaderboard: LeaderboardEntry[];
  duos: DuoEntry[];
  lexicon: DeckLexicon;
  slices: HighSignalSlices;
}

export function computeAnalytics(parseResult: ParseResult): AnalyticsOutput {
  const msgs = parseResult.messages;
  if (msgs.length === 0) {
    const today = new Date().toISOString().slice(0, 10);
    return {
      dateRange: { start: today, end: today, days: 0 },
      telemetry: {
        totalMessages: 0,
        totalMedia: 0,
        totalStickers: 0,
        mediaPct: 0,
        activeDays: 0,
        avgMessagesPerDay: 0,
        activeMembers: 0,
        departedMembers: parseResult.departedMembers.length,
        deletedCount: 0,
        monthly: [],
        hourly: Array(24).fill(0),
        dayOfWeek: DAY_NAMES.map((day) => ({ day, count: 0 })),
        loudestDay: { date: today, count: 0, sample: '' },
        loudestHour: { date: today, hour: '00:00', count: 0 },
      },
      leaderboard: [],
      duos: [],
      lexicon: { topEmojis: [], topWords: [], topBigrams: [] },
      slices: {
        loudestDaysSnippets: [],
        loudestHoursSnippets: [],
        renames: parseResult.renames,
        polls: parseResult.polls,
        stratifiedSamples: [],
        longestMessages: [],
      },
    };
  }

  const sorted = [...msgs].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  const start = sorted[0].isoDate;
  const end = sorted[sorted.length - 1].isoDate;
  const startMs = new Date(start).getTime();
  const endMs = new Date(end).getTime();
  const spanDays = Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1);

  let totalMedia = 0;
  let totalStickers = 0;
  let deletedCount = 0;

  const activeDaySet = new Set<string>();
  const monthCounts = new Map<string, { month: string; count: number }>();
  const hourly = Array<number>(24).fill(0);
  const dowCounts = Array<number>(7).fill(0);
  const dayCounts = new Map<string, ParsedMessage[]>();
  const hourBucketCounts = new Map<string, ParsedMessage[]>();

  interface MemberAcc {
    messages: number;
    stickers: number;
    media: number;
    textChars: number;
    textCount: number;
    days: Set<string>;
    starts: number;
    replyMs: number[];
    doubleTexts: number;
    night: number;
  }
  const memberMap = new Map<string, MemberAcc>();

  const emojiCounts = new Map<string, number>();
  const wordCounts = new Map<string, number>();
  const bigramCounts = new Map<string, number>();

  for (let idx = 0; idx < sorted.length; idx++) {
    const m = sorted[idx];
    const prev = idx > 0 ? sorted[idx - 1] : undefined;
    activeDaySet.add(m.isoDate);
    hourly[m.hour] += 1;
    dowCounts[m.timestamp.getDay()] += 1;

    const monthKey = m.isoDate.slice(0, 7);
    const monthIdx = parseInt(m.isoDate.slice(5, 7), 10) - 1;
    const monthLabel = `${MONTH_NAMES[monthIdx] ?? monthKey} '${m.isoDate.slice(2, 4)}`;
    const prevMonth = monthCounts.get(monthKey);
    if (prevMonth) {
      prevMonth.count += 1;
    } else {
      monthCounts.set(monthKey, { month: monthLabel, count: 1 });
    }

    const dayList = dayCounts.get(m.isoDate);
    if (dayList) dayList.push(m);
    else dayCounts.set(m.isoDate, [m]);

    const hourStr = `${String(m.hour).padStart(2, '0')}:00`;
    const hourKey = `${m.isoDate}|${hourStr}`;
    const hourList = hourBucketCounts.get(hourKey);
    if (hourList) hourList.push(m);
    else hourBucketCounts.set(hourKey, [m]);

    if (m.type === 'sticker') totalStickers += 1;
    if (m.type === 'media' || m.type === 'sticker') totalMedia += 1;
    if (m.type === 'deleted') deletedCount += 1;

    let acc = memberMap.get(m.sender);
    if (!acc) {
      acc = {
        messages: 0,
        stickers: 0,
        media: 0,
        textChars: 0,
        textCount: 0,
        days: new Set(),
        starts: 0,
        replyMs: [],
        doubleTexts: 0,
        night: 0,
      };
      memberMap.set(m.sender, acc);
    }
    // Who starts conversations, how fast they answer, and who double-texts.
    const gap = prev ? m.timestamp.getTime() - prev.timestamp.getTime() : Infinity;
    if (gap >= NEW_CONVERSATION_MS) acc.starts += 1;
    else if (prev && prev.sender !== m.sender && gap <= MAX_REPLY_MS) acc.replyMs.push(gap);
    else if (prev && prev.sender === m.sender && gap >= DOUBLE_TEXT_MS) acc.doubleTexts += 1;
    if (m.hour < 5) acc.night += 1;
    acc.messages += 1;
    acc.days.add(m.isoDate);
    if (m.type === 'sticker') acc.stickers += 1;
    if (m.type === 'media' || m.type === 'sticker') acc.media += 1;

    if (m.type === 'text') {
      acc.textChars += m.text.length;
      acc.textCount += 1;

      // Emojis
      const emojis = m.text.match(EMOJI_RE);
      if (emojis) {
        for (const e of emojis) {
          emojiCounts.set(e, (emojiCounts.get(e) ?? 0) + 1);
        }
      }

      // Words & Bigrams
      const cleaned = m.text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s']/gu, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

      for (const w of cleaned) {
        wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1);
      }
      for (let i = 0; i < cleaned.length - 1; i++) {
        const bg = `${cleaned[i]} ${cleaned[i + 1]}`;
        bigramCounts.set(bg, (bigramCounts.get(bg) ?? 0) + 1);
      }
    }
  }

  // Monthly with hot peak flag
  const monthEntries = Array.from(monthCounts.entries()).sort(([a], [b]) => a.localeCompare(b));
  const maxMonthCount = Math.max(0, ...monthEntries.map(([, v]) => v.count));
  const monthly: MonthlyVolume[] = monthEntries.map(([key, v]) => ({
    month: v.month,
    key,
    count: v.count,
    hot: v.count >= maxMonthCount * 0.85 && v.count > 0,
  }));

  const dayOfWeek: DayOfWeekVolume[] = DAY_NAMES.map((day, idx) => ({
    day,
    count: dowCounts[idx],
  }));

  // Loudest day & hour
  const sortedDays = Array.from(dayCounts.entries()).sort((a, b) => b[1].length - a[1].length);
  const topDayEntry = sortedDays[0];
  const topDaySampleMsg =
    topDayEntry?.[1].find((m) => m.type === 'text' && m.text.length > 12) ?? topDayEntry?.[1][0];
  const loudestDay = {
    date: topDayEntry?.[0] ?? start,
    count: topDayEntry?.[1].length ?? 0,
    sample: topDaySampleMsg
      ? `${topDaySampleMsg.sender}: ${topDaySampleMsg.text.slice(0, 120)}`
      : '',
  };

  const sortedHours = Array.from(hourBucketCounts.entries()).sort(
    (a, b) => b[1].length - a[1].length
  );
  const topHourEntry = sortedHours[0];
  const [loudHourDate = start, loudHourStr = '00:00'] = topHourEntry
    ? topHourEntry[0].split('|')
    : [];
  const loudestHour = {
    date: loudHourDate,
    hour: loudHourStr,
    count: topHourEntry?.[1].length ?? 0,
  };

  // Longest silence: the biggest gap between two consecutive messages
  let longestSilence: DeckTelemetry['longestSilence'];
  for (let i = 1; i < sorted.length; i++) {
    const gap = sorted[i].timestamp.getTime() - sorted[i - 1].timestamp.getTime();
    if (!longestSilence || gap > longestSilence.hours * 3_600_000) {
      longestSilence = {
        hours: Math.round((gap / 3_600_000) * 10) / 10,
        from: sorted[i - 1].isoDate,
        to: sorted[i].isoDate,
        brokenBy: sorted[i].sender,
      };
    }
  }

  // Leaderboard
  const totalMessages = sorted.length;
  const leaderboard: LeaderboardEntry[] = Array.from(memberMap.entries())
    .map(([name, acc]) => ({
      name,
      messages: acc.messages,
      pct: Math.round((acc.messages / totalMessages) * 1000) / 10,
      stickers: acc.stickers,
      media: acc.media,
      stickerRate: acc.messages > 0 ? Math.round((acc.stickers / acc.messages) * 1000) / 10 : 0,
      avgLength: acc.textCount > 0 ? Math.round(acc.textChars / acc.textCount) : 0,
      activeDays: acc.days.size,
      starts: acc.starts,
      ...(acc.replyMs.length > 0
        ? { replyMins: Math.round((median(acc.replyMs)! / 60_000) * 10) / 10 }
        : {}),
      doubleTexts: acc.doubleTexts,
      night: acc.night,
    }))
    .sort((a, b) => b.messages - a.messages);

  // Top Duos: reply adjacency within <= 5 minutes
  const duoMap = new Map<string, number>();
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (prev.sender === curr.sender) continue;
    const diffMs = curr.timestamp.getTime() - prev.timestamp.getTime();
    if (diffMs >= 0 && diffMs <= 5 * 60 * 1000) {
      const [a, b] = [prev.sender, curr.sender].sort((x, y) => x.localeCompare(y));
      const key = `${a}|||${b}`;
      duoMap.set(key, (duoMap.get(key) ?? 0) + 1);
    }
  }
  const duos: DuoEntry[] = Array.from(duoMap.entries())
    .map(([key, interactions]) => {
      const [a, b] = key.split('|||');
      return { a, b, interactions };
    })
    .sort((x, y) => y.interactions - x.interactions)
    .slice(0, 8);

  const topEmojis = Array.from(emojiCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([emoji, count]) => ({ emoji, count }));

  const topWords = Array.from(wordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 16)
    .map(([word, count]) => ({ word, count }));

  const topBigrams = Array.from(bigramCounts.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([phrase, count]) => ({ phrase, count }));

  // High-signal slices for Stage 3
  const toSnippet = (m: ParsedMessage): HighSignalSnippet => ({
    date: m.isoDate,
    sender: m.sender,
    text: m.text.slice(0, 220),
  });

  const loudestDaysSnippets = sortedDays
    .slice(0, 5)
    .flatMap(([, list]) => list.filter((m) => m.type === 'text').slice(0, 8))
    .map(toSnippet);

  const loudestHoursSnippets = sortedHours
    .slice(0, 3)
    .flatMap(([, list]) => list.filter((m) => m.type === 'text').slice(0, 8))
    .map(toSnippet);

  const stratifiedSamples: HighSignalSnippet[] = [];
  for (const member of leaderboard.slice(0, 10)) {
    const memberMsgs = sorted.filter((m) => m.sender === member.name && m.type === 'text');
    const step = Math.max(1, Math.floor(memberMsgs.length / 25));
    for (let i = 0; i < memberMsgs.length && stratifiedSamples.length < 250; i += step) {
      stratifiedSamples.push(toSnippet(memberMsgs[i]));
    }
  }

  const longestMessages = sorted
    .filter((m) => m.type === 'text')
    .sort((a, b) => b.text.length - a.text.length)
    .slice(0, 10)
    .map(toSnippet);

  const activeDays = activeDaySet.size;
  const telemetry: DeckTelemetry = {
    totalMessages,
    totalMedia,
    totalStickers,
    mediaPct: Math.round((totalMedia / totalMessages) * 1000) / 10,
    activeDays,
    avgMessagesPerDay: Math.round((totalMessages / spanDays) * 10) / 10,
    activeMembers: leaderboard.length,
    departedMembers: parseResult.departedMembers.length,
    deletedCount,
    monthly,
    hourly,
    dayOfWeek,
    loudestDay,
    loudestHour,
    topDays: sortedDays.slice(0, 5).map(([date, list]) => ({ date, count: list.length })),
    longestSilence,
  };

  return {
    dateRange: { start, end, days: spanDays },
    telemetry,
    leaderboard,
    duos,
    lexicon: { topEmojis, topWords, topBigrams },
    slices: {
      loudestDaysSnippets,
      loudestHoursSnippets,
      renames: parseResult.renames,
      polls: parseResult.polls,
      stratifiedSamples,
      longestMessages,
    },
  };
}
