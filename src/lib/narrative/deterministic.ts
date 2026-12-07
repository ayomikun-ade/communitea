import type { DeckNarrative, RoastLevel } from '@/lib/schema/deck';
import type { NarrativeInput, NarrativeProvider } from './types';

function computeChaosScore(input: NarrativeInput): number {
  const { telemetry, slices } = input;
  if (telemetry.totalMessages === 0) return 15;

  const nightMsgs = telemetry.hourly.slice(0, 5).reduce((a, b) => a + b, 0);
  const nightRatio = nightMsgs / telemetry.totalMessages;
  const densityScore = Math.min(35, telemetry.avgMessagesPerDay * 0.9);
  const mediaScore = Math.min(20, telemetry.mediaPct * 0.55);
  const spikeScore = Math.min(20, (telemetry.loudestDay.count / Math.max(1, telemetry.avgMessagesPerDay)) * 2.2);
  const loreScore = Math.min(10, slices.renames.length * 2.5 + slices.polls.length * 2);
  const nightScore = Math.min(15, nightRatio * 65);

  return Math.max(18, Math.min(99, Math.round(densityScore + mediaScore + spikeScore + loreScore + nightScore)));
}

function pickChaosRank(score: number, roastLevel: RoastLevel): string {
  if (roastLevel === 'wholesome') {
    if (score >= 80) return 'Golden Tea Sanctuary';
    if (score >= 60) return 'Cozy Chaos Collective';
    return 'Warm Circle of Legends';
  }
  if (score >= 85) return 'Certified Tea Factory';
  if (score >= 70) return '3AM Menace Squad';
  if (score >= 50) return 'Unhinged Night-Shift';
  return 'Low-Key Lurker Lounge';
}

function buildTagline(input: NarrativeInput, roastLevel: RoastLevel): string {
  const { telemetry, leaderboard } = input;
  const members = telemetry.activeMembers;
  const departed = telemetry.departedMembers;
  const mvp = leaderboard[0]?.name ?? 'the group';
  const departedPart = departed > 0 ? `, ${departed} departed legend${departed > 1 ? 's' : ''}` : '';

  if (roastLevel === 'wholesome') {
    return `${members} friends${departedPart}, ${telemetry.totalMessages.toLocaleString()} moments shared — led by ${mvp}.`;
  }
  if (roastLevel === 'chaos') {
    return `${members} suspects${departedPart}, ${telemetry.totalMessages.toLocaleString()} receipts, and zero impulse control.`;
  }
  return `${members} talkers${departedPart}, ${telemetry.totalMessages.toLocaleString()} messages, and ${telemetry.totalStickers.toLocaleString()} questionable stickers.`;
}

function buildArchetype(
  idx: number,
  pct: number,
  stickerRate: number,
  avgLength: number,
  roastLevel: RoastLevel
): { archetype: string; badge: string } {
  if (idx === 0) {
    return roastLevel === 'wholesome'
      ? { archetype: 'The Heartbeat', badge: 'MVP' }
      : { archetype: 'Chief Yapper', badge: 'NO.1' };
  }
  if (stickerRate >= 18) {
    return { archetype: 'Sticker Sniper', badge: 'MEME' };
  }
  if (avgLength >= 75) {
    return roastLevel === 'chaos'
      ? { archetype: 'Essay Menace', badge: 'TL;DR' }
      : { archetype: 'The Storyteller', badge: 'LORE' };
  }
  if (pct < 8) {
    return { archetype: 'Stealth Observer', badge: 'GHOST' };
  }
  return { archetype: 'Chaos Catalyst', badge: 'VIBE' };
}

export function generateDeterministicNarrative(input: NarrativeInput): DeckNarrative {
  const { telemetry, leaderboard, duos, lexicon, slices, roastLevel } = input;
  const chaosScore = computeChaosScore(input);
  const chaosRank = pickChaosRank(chaosScore, roastLevel);
  const tagline = buildTagline(input, roastLevel);

  const awards: DeckNarrative['awards'] = [];
  const mvp = leaderboard[0];
  if (mvp) {
    awards.push({
      award: roastLevel === 'chaos' ? 'Unemployed / Chat MVP' : 'Chat MVP',
      emoji: '👑',
      winner: mvp.name,
      reason: `Carried ${mvp.pct}% of the entire chat with ${mvp.messages.toLocaleString()} messages.`,
    });
  }

  const stickerKing = [...leaderboard].sort((a, b) => b.stickers - a.stickers)[0];
  if (stickerKing && stickerKing.stickers > 0) {
    awards.push({
      award: 'Sticker Menace',
      emoji: '🎭',
      winner: stickerKing.name,
      reason: `Dropped ${stickerKing.stickers.toLocaleString()} stickers (${stickerKing.stickerRate}% of their messages).`,
    });
  }

  const novelist = [...leaderboard]
    .filter((m) => m.messages >= 5)
    .sort((a, b) => b.avgLength - a.avgLength)[0];
  if (novelist) {
    awards.push({
      award: roastLevel === 'wholesome' ? 'Deep Thinker' : 'Thinkpiece Author',
      emoji: '📜',
      winner: novelist.name,
      reason: `Averaged ${novelist.avgLength} characters per message — allergy to one-word replies.`,
    });
  }

  if (duos[0]) {
    awards.push({
      award: 'Inseparable Duo',
      emoji: '⚡',
      winner: `${duos[0].a} & ${duos[0].b}`,
      reason: `${duos[0].interactions.toLocaleString()} back-to-back replies within 5 minutes.`,
    });
  }

  const lurker = [...leaderboard]
    .filter((m) => m.messages > 0)
    .sort((a, b) => a.messages - b.messages)[0];
  if (lurker && leaderboard.length > 2 && lurker.name !== mvp?.name) {
    awards.push({
      award: roastLevel === 'chaos' ? 'Witness Protection' : 'Quiet Legend',
      emoji: '👻',
      winner: lurker.name,
      reason: `Only ${lurker.pct}% share (${lurker.messages} msgs), yet always watching.`,
    });
  }

  const topWord = lexicon.topWords[0]?.word;
  const topEmoji = lexicon.topEmojis[0]?.emoji ?? '☕';

  const dossiers: DeckNarrative['dossiers'] = leaderboard.slice(0, 6).map((member, idx) => {
    const { archetype, badge } = buildArchetype(
      idx,
      member.pct,
      member.stickerRate,
      member.avgLength,
      roastLevel
    );
    const bio =
      roastLevel === 'wholesome'
        ? `Showed up on ${member.activeDays} days with ${member.messages.toLocaleString()} messages and ${member.stickers} stickers.`
        : roastLevel === 'chaos'
          ? `${member.pct}% of the noise, ${member.stickers} stickers, and ${member.avgLength} chars/msg. Definitely fuels the "${topWord ?? 'tea'}" agenda ${topEmoji}.`
          : `Clocked ${member.messages.toLocaleString()} messages across ${member.activeDays} days (${member.stickerRate}% sticker rate).`;

    return {
      name: member.name,
      archetype,
      badge,
      bio,
    };
  });

  const chaosHighlights: DeckNarrative['chaosHighlights'] = [];
  if (telemetry.loudestDay.count > 0) {
    chaosHighlights.push({
      title: 'The Day the Chat Broke',
      description: `${telemetry.loudestDay.count.toLocaleString()} messages erupted on ${telemetry.loudestDay.date}.`,
      date: telemetry.loudestDay.date,
    });
  }
  if (telemetry.loudestHour.count > 0) {
    chaosHighlights.push({
      title: 'Peak Hourly Meltdown',
      description: `${telemetry.loudestHour.count} messages fired off in a single hour (${telemetry.loudestHour.hour}).`,
      date: telemetry.loudestHour.date,
    });
  }
  if (slices.renames.length > 0) {
    const lastRename = slices.renames[slices.renames.length - 1];
    chaosHighlights.push({
      title: `${slices.renames.length} Identity Crisis${slices.renames.length > 1 ? 'es' : ''}`,
      description: `${lastRename.actor} crowned the group "${lastRename.to}".`,
      date: lastRename.date,
    });
  }
  if (slices.polls.length > 0) {
    const topPoll = slices.polls[0];
    chaosHighlights.push({
      title: 'Peak Democracy',
      description: `"${topPoll.question}" pulled ${topPoll.totalVotes} votes.`,
      date: topPoll.date,
    });
  }

  // Grounded quotes from real snippets
  const quotePool = [...slices.longestMessages, ...slices.loudestDaysSnippets, ...slices.stratifiedSamples]
    .filter((s) => s.text.length >= 18 && s.text.length <= 160);
  const seenSenders = new Set<string>();
  const quotes: DeckNarrative['quotes'] = [];
  for (const q of quotePool) {
    if (quotes.length >= 4) break;
    if (seenSenders.has(q.sender) && quotePool.length > 4) continue;
    seenSenders.add(q.sender);
    quotes.push({ author: q.sender, text: q.text, date: q.date });
  }

  return {
    chaosRank,
    chaosScore,
    tagline,
    chaosHighlights,
    awards,
    dossiers,
    quotes,
  };
}

export const deterministicNarrativeProvider: NarrativeProvider = {
  name: 'deterministic-v1',
  async generate(input) {
    return generateDeterministicNarrative(input);
  },
};
