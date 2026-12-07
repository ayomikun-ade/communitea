import type { DeckJSON } from '@/lib/schema/deck';

export const DEMO_DECKS: Record<string, DeckJSON> = {
  'gossip-zone': {
    meta: {
      id: 'gossip-zone',
      groupName: 'GOSSIP ZONE',
      platform: 'whatsapp',
      dateRange: { start: '2026-04-10', end: '2026-12-06', days: 241 },
      theme: 'neobrutalism',
      roastLevel: 'unhinged',
      generatedAt: '2026-12-06T20:00:00.000Z',
    },
    telemetry: {
      totalMessages: 5240,
      totalMedia: 1380,
      totalStickers: 790,
      mediaPct: 26.3,
      activeDays: 214,
      avgMessagesPerDay: 21.7,
      activeMembers: 6,
      departedMembers: 1,
      deletedCount: 84,
      monthly: [
        { month: "Apr '26", key: '2026-04', count: 410, hot: false },
        { month: "May '26", key: '2026-05', count: 520, hot: false },
        { month: "Jun '26", key: '2026-06', count: 890, hot: true },
        { month: "Jul '26", key: '2026-07', count: 610, hot: false },
        { month: "Aug '26", key: '2026-08', count: 480, hot: false },
        { month: "Sep '26", key: '2026-09', count: 640, hot: false },
        { month: "Oct '26", key: '2026-10', count: 920, hot: true },
        { month: "Nov '26", key: '2026-11', count: 510, hot: false },
        { month: "Dec '26", key: '2026-12', count: 260, hot: false },
      ],
      hourly: [
        180, 145, 92, 44, 18, 12, 25, 68, 140, 210, 245, 270,
        295, 310, 280, 265, 290, 320, 340, 395, 440, 485, 390, 286,
      ],
      dayOfWeek: [
        { day: 'Sun', count: 690 },
        { day: 'Mon', count: 620 },
        { day: 'Tue', count: 710 },
        { day: 'Wed', count: 740 },
        { day: 'Thu', count: 790 },
        { day: 'Fri', count: 950 },
        { day: 'Sat', count: 740 },
      ],
      loudestDay: {
        date: '2026-10-14',
        count: 318,
        sample: 'truella.: nobody move, I have screenshots from the standup 😭😭',
      },
      loudestHour: {
        date: '2026-10-14',
        hour: '21:00',
        count: 94,
      },
    },
    leaderboard: [
      { name: 'truella.', messages: 1420, pct: 27.1, stickers: 310, media: 420, stickerRate: 21.8, avgLength: 42, activeDays: 198 },
      { name: 'Vixs', messages: 1180, pct: 22.5, stickers: 185, media: 310, stickerRate: 15.7, avgLength: 56, activeDays: 186 },
      { name: 'Dami', messages: 940, pct: 17.9, stickers: 120, media: 240, stickerRate: 12.8, avgLength: 88, activeDays: 164 },
      { name: 'Kola', messages: 760, pct: 14.5, stickers: 95, media: 195, stickerRate: 12.5, avgLength: 39, activeDays: 151 },
      { name: 'Zainab', messages: 590, pct: 11.3, stickers: 60, media: 145, stickerRate: 10.2, avgLength: 64, activeDays: 128 },
      { name: 'Tobi', messages: 350, pct: 6.7, stickers: 20, media: 70, stickerRate: 5.7, avgLength: 31, activeDays: 74 },
    ],
    duos: [
      { a: 'Vixs', b: 'truella.', interactions: 412 },
      { a: 'Dami', b: 'truella.', interactions: 284 },
      { a: 'Kola', b: 'Vixs', interactions: 198 },
      { a: 'Dami', b: 'Zainab', interactions: 146 },
    ],
    lexicon: {
      topEmojis: [
        { emoji: '😭', count: 410 },
        { emoji: '💀', count: 295 },
        { emoji: '😂', count: 240 },
        { emoji: '🔥', count: 168 },
        { emoji: '☕', count: 132 },
        { emoji: '👀', count: 119 },
      ],
      topWords: [
        { word: 'omo', count: 195 },
        { word: 'abeg', count: 142 },
        { word: 'wahala', count: 118 },
        { word: 'deploy', count: 96 },
        { word: 'screenshots', count: 84 },
        { word: 'standup', count: 79 },
        { word: 'vibes', count: 71 },
        { word: 'chale', count: 63 },
      ],
      topBigrams: [
        { phrase: 'omo see', count: 44 },
        { phrase: 'prod down', count: 31 },
        { phrase: 'no dey', count: 28 },
      ],
    },
    polls: [
      {
        question: 'Who is buying amala after Friday sprint?',
        options: [
          { label: 'truella. (she broke prod)', votes: 4 },
          { label: 'Kola (just got paid)', votes: 2 },
        ],
        totalVotes: 6,
        sender: 'Vixs',
        date: '2026-09-18',
      },
    ],
    renames: [
      { date: '2026-05-02', actor: 'Vixs', from: 'Dev Standup', to: 'Zero Bugs Club' },
      { date: '2026-07-19', actor: 'truella.', from: 'Zero Bugs Club', to: 'Prod Is On Fire' },
      { date: '2026-10-14', actor: 'Dami', from: 'Prod Is On Fire', to: 'GOSSIP ZONE' },
    ],
    narrative: {
      chaosRank: 'Certified Tea Factory',
      chaosScore: 91,
      tagline: '6 devs, 1 departed legend, 5,240 receipts, and zero impulse control.',
      chaosHighlights: [
        {
          title: 'The October 14 Screenshot Incident',
          description: '318 messages dropped in a single day after standup went off the rails.',
          date: '2026-10-14',
        },
        {
          title: 'Peak 9PM Meltdown',
          description: '94 messages fired off in one hour while everyone pretended to debug.',
          date: '2026-10-14',
        },
        {
          title: '3 Group Identity Crises',
          description: 'Went from "Dev Standup" to "Prod Is On Fire" to "GOSSIP ZONE".',
          date: '2026-10-14',
        },
      ],
      awards: [
        { award: 'Chat MVP', emoji: '👑', winner: 'truella.', reason: 'Carried 27.1% of the entire chat with 1,420 messages.' },
        { award: 'Sticker Menace', emoji: '🎭', winner: 'truella.', reason: 'Dropped 310 stickers (21.8% sticker rate).' },
        { award: 'Thinkpiece Author', emoji: '📜', winner: 'Dami', reason: 'Averaged 88 characters per message — allergic to one-word replies.' },
        { award: 'Inseparable Duo', emoji: '⚡', winner: 'Vixs & truella.', reason: '412 back-to-back replies within 5 minutes.' },
        { award: 'Witness Protection', emoji: '👻', winner: 'Tobi', reason: '6.7% share, yet always online when drama starts.' },
      ],
      dossiers: [
        { name: 'truella.', archetype: 'Chief Yapper', badge: 'NO.1', bio: '27.1% of the noise, 310 stickers, and undefeated screenshot speed.' },
        { name: 'Vixs', archetype: 'Chaos Catalyst', badge: 'VIBE', bio: 'Clocked 1,180 messages across 186 days and started half the polls.' },
        { name: 'Dami', archetype: 'Essay Menace', badge: 'TL;DR', bio: 'Writes 88-char paragraphs while everyone else sends crying emojis.' },
        { name: 'Kola', archetype: 'Night-Shift Regular', badge: '2AM', bio: '760 messages, mostly after midnight when prod logs look suspicious.' },
        { name: 'Zainab', archetype: 'Voice of Reason', badge: 'CALM', bio: 'Tries to keep the group focused for 30 seconds before giving up.' },
        { name: 'Tobi', archetype: 'Stealth Observer', badge: 'GHOST', bio: 'Appears once a week, drops one devastating sentence, vanishes.' },
      ],
      quotes: [
        { author: 'truella.', text: 'nobody move, I have screenshots from the standup 😭😭', date: '2026-10-14' },
        { author: 'Dami', text: 'we are not pushing to main on a Friday unless you want to spend Sunday with AWS billing.', date: '2026-06-20' },
        { author: 'Vixs', text: 'omo see the PR comment Kola just left, we are finished 💀', date: '2026-09-18' },
      ],
    },
    privacy: { namesAliased: false, piiStripped: true },
  },

  'lagos-tech-bros': {
    meta: {
      id: 'lagos-tech-bros',
      groupName: 'LAGOS TECH BROS',
      platform: 'whatsapp',
      dateRange: { start: '2026-01-15', end: '2026-12-01', days: 321 },
      theme: 'neobrutalism',
      roastLevel: 'chaos',
      generatedAt: '2026-12-01T18:30:00.000Z',
    },
    telemetry: {
      totalMessages: 3890,
      totalMedia: 940,
      totalStickers: 410,
      mediaPct: 24.2,
      activeDays: 240,
      avgMessagesPerDay: 12.1,
      activeMembers: 5,
      departedMembers: 0,
      deletedCount: 41,
      monthly: [
        { month: "Feb '26", key: '2026-02', count: 310, hot: false },
        { month: "Apr '26", key: '2026-04', count: 480, hot: false },
        { month: "Jun '26", key: '2026-06', count: 690, hot: true },
        { month: "Aug '26", key: '2026-08', count: 510, hot: false },
        { month: "Oct '26", key: '2026-10', count: 740, hot: true },
        { month: "Nov '26", key: '2026-11', count: 420, hot: false },
      ],
      hourly: [
        210, 195, 130, 55, 20, 10, 18, 45, 95, 160, 210, 230,
        240, 225, 200, 190, 215, 245, 260, 290, 310, 285, 210, 180,
      ],
      dayOfWeek: [
        { day: 'Sun', count: 460 },
        { day: 'Mon', count: 520 },
        { day: 'Tue', count: 580 },
        { day: 'Wed', count: 540 },
        { day: 'Thu', count: 610 },
        { day: 'Fri', count: 690 },
        { day: 'Sat', count: 490 },
      ],
      loudestDay: {
        date: '2026-10-03',
        count: 248,
        sample: 'Chidi: we are pivoting to AI-powered suya logistics by Monday',
      },
      loudestHour: {
        date: '2026-10-03',
        hour: '20:00',
        count: 78,
      },
    },
    leaderboard: [
      { name: 'Chidi', messages: 1210, pct: 31.1, stickers: 150, media: 310, stickerRate: 12.4, avgLength: 74, activeDays: 215 },
      { name: 'Seyi', messages: 980, pct: 25.2, stickers: 125, media: 240, stickerRate: 12.8, avgLength: 52, activeDays: 198 },
      { name: 'Bola', messages: 790, pct: 20.3, stickers: 70, media: 185, stickerRate: 8.9, avgLength: 61, activeDays: 170 },
      { name: 'Femi', messages: 560, pct: 14.4, stickers: 45, media: 125, stickerRate: 8.0, avgLength: 48, activeDays: 142 },
      { name: 'Yemi', messages: 350, pct: 9.0, stickers: 20, media: 80, stickerRate: 5.7, avgLength: 36, activeDays: 96 },
    ],
    duos: [
      { a: 'Chidi', b: 'Seyi', interactions: 345 },
      { a: 'Bola', b: 'Chidi', interactions: 210 },
      { a: 'Femi', b: 'Seyi', interactions: 142 },
    ],
    lexicon: {
      topEmojis: [
        { emoji: '🚀', count: 290 },
        { emoji: '😭', count: 245 },
        { emoji: '💸', count: 180 },
        { emoji: '🔥', count: 164 },
        { emoji: '🤝', count: 112 },
      ],
      topWords: [
        { word: 'deck', count: 164 },
        { word: 'runway', count: 128 },
        { word: 'lekki', count: 115 },
        { word: 'pivot', count: 98 },
        { word: 'seed', count: 87 },
      ],
      topBigrams: [
        { phrase: 'pitch deck', count: 52 },
        { phrase: 'angel investor', count: 34 },
      ],
    },
    polls: [],
    renames: [
      { date: '2026-06-11', actor: 'Chidi', from: 'Founders Hangout', to: 'Series A Soon' },
      { date: '2026-10-03', actor: 'Seyi', from: 'Series A Soon', to: 'LAGOS TECH BROS' },
    ],
    narrative: {
      chaosRank: '3AM Menace Squad',
      chaosScore: 84,
      tagline: '5 suspects, 3,890 receipts, and 164 mentions of a pitch deck.',
      chaosHighlights: [
        {
          title: 'The Great Pivot of Oct 3',
          description: '248 messages debating AI-powered suya logistics at 8 PM.',
          date: '2026-10-03',
        },
        {
          title: '2 Group Identity Crises',
          description: 'Renamed from "Series A Soon" to "LAGOS TECH BROS".',
          date: '2026-10-03',
        },
      ],
      awards: [
        { award: 'Unemployed / Chat MVP', emoji: '👑', winner: 'Chidi', reason: '31.1% of all messages and 90% of the pivot ideas.' },
        { award: 'Sticker Menace', emoji: '🎭', winner: 'Seyi', reason: '12.8% sticker rate across 980 messages.' },
        { award: 'Inseparable Duo', emoji: '⚡', winner: 'Chidi & Seyi', reason: '345 back-to-back replies within 5 minutes.' },
      ],
      dossiers: [
        { name: 'Chidi', archetype: 'Chief Yapper', badge: 'NO.1', bio: '31.1% of the noise and never met a buzzword he didn’t love.' },
        { name: 'Seyi', archetype: 'Chaos Catalyst', badge: 'VIBE', bio: 'Always online to co-sign or roast Chidi’s latest deck.' },
        { name: 'Bola', archetype: 'The Realist', badge: 'CFO', bio: 'Keeps asking about actual revenue in a sea of rocket emojis.' },
      ],
      quotes: [
        { author: 'Chidi', text: 'we are pivoting to AI-powered suya logistics by Monday', date: '2026-10-03' },
        { author: 'Bola', text: 'bro just pay the AWS bill first before raising pre-seed 😭', date: '2026-08-19' },
      ],
    },
    privacy: { namesAliased: false, piiStripped: true },
  },
};

export function getDemoDeck(slug: string): DeckJSON | null {
  return DEMO_DECKS[slug] ?? null;
}
