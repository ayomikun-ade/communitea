import type { DeckNarrative, RoastLevel } from '@/lib/schema/deck';
import type { NarrativeInput, NarrativeProvider } from './types';

function computeChaosScore(input: NarrativeInput): number {
  const { telemetry, slices } = input;
  if (telemetry.totalMessages === 0) return 15;

  const nightMsgs = telemetry.hourly.slice(0, 5).reduce((a, b) => a + b, 0);
  const nightRatio = nightMsgs / telemetry.totalMessages;
  const densityScore = Math.min(35, telemetry.avgMessagesPerDay * 0.9);
  const mediaScore = Math.min(20, telemetry.mediaPct * 0.55);
  const spikeScore = Math.min(
    20,
    (telemetry.loudestDay.count / Math.max(1, telemetry.avgMessagesPerDay)) * 2.2
  );
  const loreScore = Math.min(10, slices.renames.length * 2.5 + slices.polls.length * 2);
  const nightScore = Math.min(15, nightRatio * 65);

  return Math.max(
    18,
    Math.min(99, Math.round(densityScore + mediaScore + spikeScore + loreScore + nightScore))
  );
}

function pickChaosRank(score: number, roastLevel: RoastLevel, duo = false): string {
  if (duo) {
    if (roastLevel === 'wholesome') {
      if (score >= 75) return 'Ride-or-Die Duo';
      if (score >= 50) return 'Cozy Two-Person Club';
      return 'Steady Pen Pals';
    }
    if (score >= 85) return 'Certified Yap Duo';
    if (score >= 70) return '3AM Co-Conspirators';
    if (score >= 50) return 'Two-Person Chaos Club';
    return 'Low-Key Pen Pals';
  }
  if (roastLevel === 'wholesome') {
    if (score >= 80) return 'Peak Rewind Material';
    if (score >= 60) return 'Cozy Chaos Collective';
    return 'Warm Circle of Legends';
  }
  if (score >= 85) return 'Certified Chaos Factory';
  if (score >= 70) return '3AM Menace Squad';
  if (score >= 50) return 'Unhinged Night-Shift';
  return 'Low-Key Lurker Lounge';
}

function buildTagline(input: NarrativeInput, roastLevel: RoastLevel): string {
  const { telemetry, leaderboard } = input;
  if (input.kind === 'duo' && leaderboard.length === 2) {
    const [a, b] = leaderboard.map((m) => m.name);
    const total = telemetry.totalMessages.toLocaleString();
    if (roastLevel === 'wholesome') {
      return `${a} and ${b}: ${total} messages and ${telemetry.activeDays} days of showing up for each other.`;
    }
    if (roastLevel === 'chaos') return `${a} vs ${b}: ${total} receipts and zero impulse control.`;
    return `${a} and ${b}: ${total} messages, ${telemetry.activeDays} days, no off switch.`;
  }
  const members = telemetry.activeMembers;
  const departed = telemetry.departedMembers;
  const mvp = leaderboard[0]?.name ?? 'the group';
  const departedPart =
    departed > 0 ? `, ${departed} departed legend${departed > 1 ? 's' : ''}` : '';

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

/**
 * Head-to-head awards for a one-to-one chat: each goes to one of the two, for something
 * the numbers can settle (no "Inseparable Duo" for the only possible pair).
 */
function duoAwards(input: NarrativeInput): DeckNarrative['awards'] {
  const [a, b] = input.leaderboard;
  const wholesome = input.roastLevel === 'wholesome';
  const awards: DeckNarrative['awards'] = [];
  const more = (pick: (m: typeof a) => number | undefined) => {
    const x = pick(a) ?? 0;
    const y = pick(b) ?? 0;
    return x === y ? null : x > y ? { win: a, lose: b, x, y } : { win: b, lose: a, x: y, y: x };
  };

  const starts = more((m) => m.starts);
  if (starts && starts.x > 0) {
    const total = starts.x + starts.y;
    awards.push({
      award: wholesome ? 'Always Reaches Out' : 'Texts First',
      emoji: '📲',
      winner: starts.win.name,
      reason: `Started ${starts.x.toLocaleString()} of ${total.toLocaleString()} conversations.`,
    });
  }

  if (a.replyMins !== undefined && b.replyMins !== undefined && a.replyMins !== b.replyMins) {
    const [fast, slow] = a.replyMins < b.replyMins ? [a, b] : [b, a];
    awards.push({
      award: wholesome ? 'Always There' : 'Fastest Thumbs',
      emoji: '⚡',
      winner: fast.name,
      reason: `Replies in ${formatMins(fast.replyMins!)}, against ${formatMins(slow.replyMins!)} from ${slow.name}.`,
    });
  }

  const doubles = more((m) => m.doubleTexts);
  if (doubles && doubles.x > 0) {
    awards.push({
      award: wholesome ? 'Never Gives Up' : 'Double Texter',
      emoji: '🔁',
      winner: doubles.win.name,
      reason: `Followed up on their own message ${doubles.x.toLocaleString()} times with no reply.`,
    });
  }

  const night = more((m) => m.night);
  if (night && night.x > 0) {
    awards.push({
      award: 'Night Owl',
      emoji: '🦉',
      winner: night.win.name,
      reason: `${night.x.toLocaleString()} messages between midnight and 5am.`,
    });
  }

  if (awards.length < 4) {
    const essays = more((m) => m.avgLength);
    if (essays) {
      awards.push({
        award: wholesome ? 'Deep Thinker' : 'Thinkpiece Author',
        emoji: '📜',
        winner: essays.win.name,
        reason: `Averages ${essays.x} characters a message, against ${essays.y} from ${essays.lose.name}.`,
      });
    }
  }
  return awards.slice(0, 4);
}

/**
 * Group award for whoever answers fastest. Only people with a real share of the chat
 * count (someone who replied twice, instantly, shouldn't win), and it needs at least
 * three of them so it means something.
 */
function fastestReplier(input: NarrativeInput): DeckNarrative['awards'][number] | null {
  const minMessages = Math.max(20, Math.round(input.telemetry.totalMessages * 0.03));
  const ranked = input.leaderboard
    .filter((m) => m.replyMins !== undefined && m.messages >= minMessages)
    .sort((a, b) => a.replyMins! - b.replyMins!);
  if (ranked.length < 3) return null;
  const [first, second] = ranked;
  if (first.replyMins === second.replyMins) return null;
  return {
    award: input.roastLevel === 'wholesome' ? 'Always There' : 'Fastest Thumbs',
    emoji: '⚡',
    winner: first.name,
    reason: `Usually replies in ${formatMins(first.replyMins!)}. Next fastest: ${second.name}, at ${formatMins(second.replyMins!)}.`,
  };
}

/** "under a minute" / "4 min" / "2 hours". */
export function formatMins(mins: number): string {
  if (mins < 1) return 'under a minute';
  if (mins < 60) return `${Math.round(mins)} min`;
  const h = Math.round(mins / 6) / 10;
  return `${h} ${h === 1 ? 'hour' : 'hours'}`;
}

export function generateDeterministicNarrative(input: NarrativeInput): DeckNarrative {
  const { telemetry, leaderboard, duos, lexicon, slices, roastLevel } = input;
  const chaosScore = computeChaosScore(input);
  const duo = input.kind === 'duo' && leaderboard.length === 2;
  const chaosRank = pickChaosRank(chaosScore, roastLevel, duo);
  const tagline = buildTagline(input, roastLevel);

  const awards: DeckNarrative['awards'] = duo ? duoAwards(input) : [];
  const mvp = leaderboard[0];
  if (mvp && !duo) {
    awards.push({
      award: roastLevel === 'chaos' ? 'Unemployed / Chat MVP' : 'Chat MVP',
      emoji: '👑',
      winner: mvp.name,
      reason: `Carried ${mvp.pct}% of the entire chat with ${mvp.messages.toLocaleString()} messages.`,
    });
  }

  // Fastest replier: shown second, since the duo and the lurker have their own slides.
  if (!duo) {
    const fast = fastestReplier(input);
    if (fast) awards.push(fast);
  }

  const stickerKing = [...leaderboard].sort((a, b) => b.stickers - a.stickers)[0];
  if (!duo && stickerKing && stickerKing.stickers > 0) {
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
  if (novelist && !duo) {
    awards.push({
      award: roastLevel === 'wholesome' ? 'Deep Thinker' : 'Thinkpiece Author',
      emoji: '📜',
      winner: novelist.name,
      reason: `Averaged ${novelist.avgLength} characters per message — allergy to one-word replies.`,
    });
  }

  if (duos[0] && !duo) {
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
          ? `${member.pct}% of the noise, ${member.stickers} stickers, and ${member.avgLength} chars/msg. Definitely fuels the "${topWord ?? 'chaos'}" agenda.`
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
  const quotePool = [
    ...slices.longestMessages,
    ...slices.loudestDaysSnippets,
    ...slices.stratifiedSamples,
  ].filter((s) => s.text.length >= 18 && s.text.length <= 160);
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
