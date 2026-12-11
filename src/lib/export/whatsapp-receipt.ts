import type { DeckJSON } from '@/lib/schema/deck';
import { deckTitle, isDuoDeck } from '@/lib/deck/kind';

export function formatWhatsAppReceipt(deck: DeckJSON): string {
  const { meta, telemetry, leaderboard, duos, lexicon, narrative } = deck;
  const top3 = leaderboard
    .slice(0, 3)
    .map((m, i) => `${i + 1}. ${m.name} — ${m.messages.toLocaleString()} (${m.pct}%)`)
    .join('\n');

  const topDuo = duos[0] ? `${duos[0].a} & ${duos[0].b} (${duos[0].interactions} replies)` : 'N/A';
  const topWord = lexicon.topWords[0]
    ? `"${lexicon.topWords[0].word}" (${lexicon.topWords[0].count}x)`
    : 'N/A';
  const awardsList = narrative.awards
    .slice(0, 4)
    .map((a) => `- *${a.award}:* ${a.winner}`)
    .join('\n');

  return [
    `*LETSRECAP — ${deckTitle(deck).toUpperCase()}*`,
    `_${meta.dateRange.start} → ${meta.dateRange.end} (${meta.dateRange.days} days)_`,
    '',
    `*Chaos Rank:* ${narrative.chaosRank} (${narrative.chaosScore}/100)`,
    `*Total Messages:* ${telemetry.totalMessages.toLocaleString()} (${telemetry.avgMessagesPerDay}/day)`,
    `*Media & Stickers:* ${telemetry.totalMedia.toLocaleString()} (${telemetry.mediaPct}%)`,
    `*Loudest Day:* ${telemetry.loudestDay.date} (${telemetry.loudestDay.count} msgs)`,
    '',
    isDuoDeck(deck) ? `*Who talks more*` : `*Top Talkers*`,
    top3 || 'No members recorded',
    '',
    isDuoDeck(deck) ? undefined : `*Top Duo:* ${topDuo}`,
    `*Top Word:* ${topWord}`,
    '',
    awardsList ? `*Awards*\n${awardsList}\n` : '',
    `_Generated locally on LetsRecap_`,
  ]
    .filter((line) => line !== undefined)
    .join('\n');
}
