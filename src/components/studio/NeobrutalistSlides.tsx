'use client';

import type { DeckJSON } from '@/lib/schema/deck';
import { THEME_REGISTRY } from '@/lib/themes/registry';

interface SlideProps {
  deck: DeckJSON;
  slideIndex: number;
}

export const TOTAL_STORY_SLIDES = 10;

export function NeobrutalistSlide({ deck, slideIndex }: SlideProps) {
  const theme = THEME_REGISTRY[deck.meta.theme] ?? THEME_REGISTRY.neobrutalism;
  const bg = theme.slideColors[slideIndex % theme.slideColors.length];
  const { meta, telemetry, leaderboard, duos, lexicon, polls, renames, narrative } = deck;

  const maxMonth = Math.max(1, ...telemetry.monthly.map((m) => m.count));
  const maxHour = Math.max(1, ...telemetry.hourly);
  const peakHourIdx = telemetry.hourly.indexOf(Math.max(...telemetry.hourly));
  const nightCount = telemetry.hourly.slice(0, 5).reduce((a, b) => a + b, 0);
  const nightPct = telemetry.totalMessages > 0 ? Math.round((nightCount / telemetry.totalMessages) * 100) : 0;

  return (
    <div
      className={`${theme.cardClass} ${bg} ${theme.textClass} flex h-full w-full flex-col justify-between rounded-2xl p-6 sm:p-8 overflow-y-auto`}
    >
      {/* 0: Cover & Chaos Rank */}
      {slideIndex === 0 && (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="bg-zinc-950 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">
              COMMUNITEA WRAPPED
            </span>
            <span className="neo-card-sm bg-white px-2.5 py-1 font-mono-code text-xs font-bold">
              {meta.dateRange.days} DAYS
            </span>
          </div>

          <div className="my-auto py-4">
            <p className="text-xs font-black uppercase tracking-widest text-zinc-800">
              {meta.dateRange.start} → {meta.dateRange.end}
            </p>
            <h1 className="font-display mt-2 text-4xl font-black uppercase leading-[0.98] tracking-tight sm:text-5xl break-words">
              {meta.groupName}
            </h1>
            <div className="neo-card-sm mt-5 inline-flex items-center gap-3 bg-white px-4 py-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-zinc-600">
                CHAOS RANK
              </span>
              <span className="font-display text-lg font-black">{narrative.chaosRank}</span>
              <span className="bg-zinc-950 px-2 py-0.5 font-mono-code text-xs font-bold text-[#FACC15]">
                {narrative.chaosScore}/100
              </span>
            </div>
          </div>

          <p className="neo-card-sm bg-white/90 p-3.5 text-sm font-bold leading-snug">
            {narrative.tagline}
          </p>
        </>
      )}

      {/* 1: The Receipt of Volume */}
      {slideIndex === 1 && (
        <>
          <span className="self-start bg-zinc-950 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">
            THE VOLUME RECEIPT
          </span>
          <div>
            <p className="text-xs font-black uppercase tracking-wider">TOTAL MESSAGES SENT</p>
            <h2 className="font-display mt-1 text-5xl font-black tracking-tight sm:text-6xl">
              {telemetry.totalMessages.toLocaleString()}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="neo-card-sm bg-white p-3.5">
              <p className="text-[11px] font-black uppercase text-zinc-500">ACTIVE DAYS</p>
              <p className="font-display mt-1 text-2xl font-black">{telemetry.activeDays}</p>
            </div>
            <div className="neo-card-sm bg-white p-3.5">
              <p className="text-[11px] font-black uppercase text-zinc-500">MSGS / DAY</p>
              <p className="font-display mt-1 text-2xl font-black">{telemetry.avgMessagesPerDay}</p>
            </div>
            <div className="neo-card-sm bg-white p-3.5">
              <p className="text-[11px] font-black uppercase text-zinc-500">MEDIA SHARE</p>
              <p className="font-display mt-1 text-2xl font-black">{telemetry.mediaPct}%</p>
            </div>
            <div className="neo-card-sm bg-white p-3.5">
              <p className="text-[11px] font-black uppercase text-zinc-500">STICKERS</p>
              <p className="font-display mt-1 text-2xl font-black">
                {telemetry.totalStickers.toLocaleString()}
              </p>
            </div>
          </div>
          <p className="text-xs font-bold uppercase tracking-wide">
            {telemetry.activeMembers} active members • {telemetry.deletedCount} deleted receipts
          </p>
        </>
      )}

      {/* 2: Peak Chaos Months */}
      {slideIndex === 2 && (
        <>
          <div>
            <span className="bg-zinc-950 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">
              MONTHLY TIMELINE
            </span>
            <h2 className="font-display mt-3 text-3xl font-black uppercase leading-tight">
              PEAK CHAOS MONTHS
            </h2>
          </div>
          <div className="my-auto flex flex-col gap-2.5 py-2">
            {telemetry.monthly.slice(-8).map((m) => (
              <div key={m.key} className="grid grid-cols-[72px_1fr_56px] items-center gap-2 text-xs font-black">
                <span className="truncate">{m.month}</span>
                <div className="h-6 border-2 border-zinc-950 bg-white p-0.5">
                  <div
                    className={`h-full transition-all ${m.hot ? 'bg-[#FB7185]' : 'bg-zinc-950'}`}
                    style={{ width: `${Math.max(4, Math.round((m.count / maxMonth) * 100))}%` }}
                  />
                </div>
                <span className="text-right font-mono-code">
                  {m.count}
                  {m.hot ? ' 🔥' : ''}
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs font-bold">
            Highlighted bars mark months hitting ≥ 85% of your all-time monthly peak.
          </p>
        </>
      )}

      {/* 3: 24-Hour Clock */}
      {slideIndex === 3 && (
        <>
          <div>
            <span className="bg-zinc-950 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">
              THE 24-HOUR CLOCK
            </span>
            <h2 className="font-display mt-3 text-3xl font-black uppercase leading-tight">
              WHEN THE TEA SPILLS
            </h2>
          </div>
          <div className="neo-card-sm bg-white p-4">
            <div className="flex h-36 items-end gap-1">
              {telemetry.hourly.map((val, hr) => (
                <div key={hr} className="flex flex-1 flex-col items-center justify-end h-full">
                  <div
                    className={`w-full border border-zinc-950 ${
                      hr === peakHourIdx ? 'bg-[#FB7185]' : hr < 5 ? 'bg-[#A78BFA]' : 'bg-zinc-950'
                    }`}
                    style={{ height: `${Math.max(4, Math.round((val / maxHour) * 100))}%` }}
                    title={`${String(hr).padStart(2, '0')}:00 — ${val} msgs`}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between font-mono-code text-[10px] font-bold text-zinc-600">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>23:00</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="neo-card-sm bg-white p-3">
              <p className="text-[10px] font-black uppercase text-zinc-500">PEAK HOUR</p>
              <p className="font-display text-xl font-black">
                {String(peakHourIdx).padStart(2, '0')}:00
              </p>
            </div>
            <div className="neo-card-sm bg-white p-3">
              <p className="text-[10px] font-black uppercase text-zinc-500">12AM–5AM SHARE</p>
              <p className="font-display text-xl font-black">{nightPct}%</p>
            </div>
          </div>
        </>
      )}

      {/* 4: Loudest Day & Hour */}
      {slideIndex === 4 && (
        <>
          <span className="self-start bg-zinc-950 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">
            SEISMIC ACTIVITY
          </span>
          <div className="space-y-4 my-auto">
            <div className="neo-card-sm bg-white p-4">
              <p className="text-[11px] font-black uppercase text-zinc-500">LOUDEST SINGLE DAY</p>
              <p className="font-display mt-1 text-3xl font-black">{telemetry.loudestDay.date}</p>
              <p className="mt-0.5 font-mono-code text-sm font-bold text-rose-600">
                {telemetry.loudestDay.count.toLocaleString()} messages in 24h
              </p>
              {telemetry.loudestDay.sample && (
                <p className="mt-2 border-t-2 border-zinc-950 pt-2 text-xs font-semibold italic text-zinc-700">
                  &ldquo;{telemetry.loudestDay.sample}&rdquo;
                </p>
              )}
            </div>
            <div className="neo-card-sm bg-white p-4">
              <p className="text-[11px] font-black uppercase text-zinc-500">LOUDEST SINGLE HOUR</p>
              <p className="font-display mt-1 text-2xl font-black">
                {telemetry.loudestHour.date} @ {telemetry.loudestHour.hour}
              </p>
              <p className="font-mono-code text-sm font-bold text-emerald-700">
                {telemetry.loudestHour.count} messages in 60 minutes
              </p>
            </div>
          </div>
          <p className="text-xs font-bold uppercase">Certified group-chat emergency.</p>
        </>
      )}

      {/* 5: Leaderboard */}
      {slideIndex === 5 && (
        <>
          <div>
            <span className="bg-zinc-950 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">
              THE LEADERBOARD
            </span>
            <h2 className="font-display mt-3 text-3xl font-black uppercase">TOP TALKERS</h2>
          </div>
          <div className="my-auto space-y-2.5">
            {leaderboard.slice(0, 6).map((m, i) => (
              <div key={m.name} className="neo-card-sm bg-white p-3">
                <div className="flex items-center justify-between text-sm font-black">
                  <span className="truncate">
                    #{i + 1} {m.name}
                  </span>
                  <span className="font-mono-code text-xs">
                    {m.messages.toLocaleString()} ({m.pct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full border border-zinc-950 bg-zinc-100">
                  <div
                    className="h-full bg-zinc-950"
                    style={{ width: `${Math.min(100, Math.round((m.messages / (leaderboard[0]?.messages || 1)) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs font-bold">Sorted by total messages across {telemetry.activeDays} active days.</p>
        </>
      )}

      {/* 6: Top Duos */}
      {slideIndex === 6 && (
        <>
          <div>
            <span className="bg-zinc-950 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">
              REPLY ADJACENCY (&lt; 5 MIN)
            </span>
            <h2 className="font-display mt-3 text-3xl font-black uppercase">DYNAMIC DUOS</h2>
          </div>
          <div className="my-auto space-y-3">
            {duos.length > 0 ? (
              duos.slice(0, 5).map((d, idx) => (
                <div key={`${d.a}-${d.b}`} className="neo-card-sm flex items-center justify-between bg-white p-3.5">
                  <div>
                    <span className="mr-2 font-mono-code text-xs font-black text-zinc-500">
                      0{idx + 1}
                    </span>
                    <span className="font-display text-base font-black">
                      {d.a} ⚡ {d.b}
                    </span>
                  </div>
                  <span className="bg-zinc-950 px-2.5 py-1 font-mono-code text-xs font-bold text-[#FDE047]">
                    {d.interactions} replies
                  </span>
                </div>
              ))
            ) : (
              <div className="neo-card-sm bg-white p-4 text-sm font-bold">
                Not enough rapid back-and-forth replies to rank duos yet.
              </div>
            )}
          </div>
          <p className="text-xs font-bold">Measured by consecutive messages within 5 minutes.</p>
        </>
      )}

      {/* 7: Emojis & Lexicon */}
      {slideIndex === 7 && (
        <>
          <div>
            <span className="bg-zinc-950 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">
              GROUP VOCABULARY
            </span>
            <h2 className="font-display mt-3 text-3xl font-black uppercase">EMOJIS &amp; LEXICON</h2>
          </div>
          <div className="my-auto space-y-4">
            <div className="neo-card-sm bg-white p-4">
              <p className="mb-2 text-[11px] font-black uppercase text-zinc-500">TOP EMOJIS</p>
              <div className="flex flex-wrap gap-2">
                {lexicon.topEmojis.slice(0, 8).map((e) => (
                  <span
                    key={e.emoji}
                    className="border-2 border-zinc-950 bg-[#FACC15] px-2.5 py-1 text-sm font-black"
                  >
                    {e.emoji} {e.count}
                  </span>
                ))}
                {lexicon.topEmojis.length === 0 && (
                  <span className="text-xs font-bold text-zinc-500">No emojis detected</span>
                )}
              </div>
            </div>
            <div className="neo-card-sm bg-white p-4">
              <p className="mb-2 text-[11px] font-black uppercase text-zinc-500">SIGNATURE WORDS</p>
              <div className="flex flex-wrap gap-2">
                {lexicon.topWords.slice(0, 10).map((w) => (
                  <span
                    key={w.word}
                    className="border-2 border-zinc-950 bg-zinc-100 px-2.5 py-1 font-mono-code text-xs font-bold"
                  >
                    {w.word} ({w.count})
                  </span>
                ))}
              </div>
            </div>
          </div>
          <p className="text-xs font-bold">Filtered for meaningful group slang &amp; catchphrases.</p>
        </>
      )}

      {/* 8: Group Lore */}
      {slideIndex === 8 && (
        <>
          <div>
            <span className="bg-zinc-950 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">
              GROUP LORE
            </span>
            <h2 className="font-display mt-3 text-3xl font-black uppercase">
              RENAMES, POLLS &amp; QUOTES
            </h2>
          </div>
          <div className="my-auto space-y-3">
            {renames.length > 0 && (
              <div className="neo-card-sm bg-white p-3.5">
                <p className="text-[10px] font-black uppercase text-zinc-500">
                  NAME HISTORY ({renames.length} CHANGES)
                </p>
                <div className="mt-1.5 space-y-1 text-xs font-bold">
                  {renames.slice(-3).map((r, i) => (
                    <p key={i}>
                      {r.date}: {r.actor} → &ldquo;{r.to}&rdquo;
                    </p>
                  ))}
                </div>
              </div>
            )}
            {polls.length > 0 && (
              <div className="neo-card-sm bg-white p-3.5">
                <p className="text-[10px] font-black uppercase text-zinc-500">TOP POLL</p>
                <p className="mt-1 text-xs font-black">{polls[0].question}</p>
                <p className="mt-1 font-mono-code text-[11px] text-zinc-600">
                  {polls[0].options.map((o) => `${o.label} (${o.votes})`).join(' • ')}
                </p>
              </div>
            )}
            {narrative.quotes.slice(0, 2).map((q, i) => (
              <div key={i} className="neo-card-sm bg-white p-3.5">
                <p className="text-xs font-bold italic">&ldquo;{q.text}&rdquo;</p>
                <p className="mt-1 text-[11px] font-black uppercase text-zinc-600">
                  — {q.author} {q.date ? `(${q.date})` : ''}
                </p>
              </div>
            ))}
          </div>
          <p className="text-xs font-bold">100% grounded in actual messages from your export.</p>
        </>
      )}

      {/* 9: Awards & Dossiers */}
      {slideIndex === 9 && (
        <>
          <div>
            <span className="bg-zinc-950 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">
              HALL OF FAME
            </span>
            <h2 className="font-display mt-3 text-3xl font-black uppercase">AWARDS &amp; DOSSIERS</h2>
          </div>
          <div className="my-auto space-y-2.5">
            {narrative.awards.slice(0, 4).map((a) => (
              <div key={a.award} className="neo-card-sm bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black">
                    {a.emoji} {a.award}
                  </span>
                  <span className="bg-zinc-950 px-2 py-0.5 text-xs font-black text-[#FACC15]">
                    {a.winner}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-zinc-700">{a.reason}</p>
              </div>
            ))}
          </div>
          <p className="text-xs font-bold">Tap Next for your shareable receipt &amp; offline export →</p>
        </>
      )}
    </div>
  );
}
