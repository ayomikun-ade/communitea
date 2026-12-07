import type { DeckJSON } from '@/lib/schema/deck';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateStandaloneHtml(deck: DeckJSON): string {
  const { meta, telemetry, leaderboard, duos, lexicon, narrative } = deck;
  const maxMonth = Math.max(1, ...telemetry.monthly.map((m) => m.count));

  const slides: string[] = [
    `<section class="slide active" style="background:#FACC15">
      <div class="pill">COMMUNITEA WRAPPED</div>
      <h1>${escapeHtml(meta.groupName)}</h1>
      <p class="sub">${escapeHtml(meta.dateRange.start)} → ${escapeHtml(meta.dateRange.end)} (${meta.dateRange.days} days)</p>
      <div class="big-badge">CHAOS RANK: ${escapeHtml(narrative.chaosRank.toUpperCase())} (${narrative.chaosScore}/100)</div>
      <p class="tagline">${escapeHtml(narrative.tagline)}</p>
    </section>`,

    `<section class="slide" style="background:#FB7185">
      <div class="pill">THE VOLUME RECEIPT</div>
      <h2>${telemetry.totalMessages.toLocaleString()} MESSAGES</h2>
      <div class="grid">
        <div class="box"><span>ACTIVE DAYS</span><strong>${telemetry.activeDays}</strong></div>
        <div class="box"><span>MSGS / DAY</span><strong>${telemetry.avgMessagesPerDay}</strong></div>
        <div class="box"><span>MEDIA SHARE</span><strong>${telemetry.mediaPct}%</strong></div>
        <div class="box"><span>STICKERS</span><strong>${telemetry.totalStickers.toLocaleString()}</strong></div>
      </div>
    </section>`,

    `<section class="slide" style="background:#34D399">
      <div class="pill">MONTHLY TIMELINE</div>
      <h2>PEAK CHAOS MONTHS</h2>
      <div class="bars">
        ${telemetry.monthly
          .map(
            (m) => `<div class="bar-row">
              <span>${escapeHtml(m.month)}</span>
              <div class="track"><div class="fill" style="width:${Math.round((m.count / maxMonth) * 100)}%"></div></div>
              <strong>${m.count}</strong>
            </div>`
          )
          .join('')}
      </div>
    </section>`,

    `<section class="slide" style="background:#A78BFA">
      <div class="pill">THE LEADERBOARD</div>
      <h2>TOP TALKERS</h2>
      <div class="bars">
        ${leaderboard
          .slice(0, 6)
          .map(
            (m, i) => `<div class="bar-row">
              <span>#${i + 1} ${escapeHtml(m.name)}</span>
              <div class="track"><div class="fill" style="width:${Math.min(100, Math.round(m.pct * 2.5))}%"></div></div>
              <strong>${m.messages.toLocaleString()} (${m.pct}%)</strong>
            </div>`
          )
          .join('')}
      </div>
    </section>`,

    `<section class="slide" style="background:#38BDF8">
      <div class="pill">DUOS & LEXICON</div>
      <h2>WHO TALKS TO WHOM</h2>
      <div class="list">
        ${duos
          .slice(0, 4)
          .map((d) => `<div class="item">⚡ <strong>${escapeHtml(d.a)} & ${escapeHtml(d.b)}</strong> — ${d.interactions} quick replies</div>`)
          .join('')}
      </div>
      <div class="chips">
        ${lexicon.topEmojis.slice(0, 6).map((e) => `<span class="chip">${e.emoji} ${e.count}</span>`).join('')}
        ${lexicon.topWords.slice(0, 6).map((w) => `<span class="chip">${escapeHtml(w.word)} (${w.count})</span>`).join('')}
      </div>
    </section>`,

    `<section class="slide" style="background:#FDBA74">
      <div class="pill">AWARDS CEREMONY</div>
      <h2>HALL OF FAME</h2>
      <div class="list">
        ${narrative.awards
          .map(
            (a) => `<div class="item"><strong>${a.emoji} ${escapeHtml(a.award)}: ${escapeHtml(a.winner)}</strong><br/><small>${escapeHtml(a.reason)}</small></div>`
          )
          .join('')}
      </div>
    </section>`,
  ];

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(meta.groupName)} — CommuniTea Wrapped</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: system-ui, -apple-system, sans-serif; background: #09090b; color: #111; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; padding: 16px; }
  .deck { width: 100%; max-width: 520px; border: 4px solid #000; box-shadow: 8px 8px 0 #000; border-radius: 16px; overflow: hidden; background: #fff; }
  .slide { display: none; padding: 28px; min-height: 540px; flex-direction: column; justify-content: space-between; gap: 16px; }
  .slide.active { display: flex; }
  .pill { display: inline-block; align-self: flex-start; background: #000; color: #fff; font-weight: 800; font-size: 12px; padding: 6px 12px; letter-spacing: 0.08em; }
  h1 { font-size: 42px; font-weight: 900; line-height: 1.05; text-transform: uppercase; }
  h2 { font-size: 30px; font-weight: 900; line-height: 1.1; text-transform: uppercase; }
  .sub { font-weight: 700; opacity: 0.85; }
  .big-badge { background: #fff; border: 3px solid #000; box-shadow: 4px 4px 0 #000; padding: 12px 16px; font-weight: 900; font-size: 16px; }
  .tagline { font-size: 18px; font-weight: 700; line-height: 1.4; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .box { background: #fff; border: 3px solid #000; box-shadow: 4px 4px 0 #000; padding: 14px; display: flex; flex-direction: column; gap: 4px; }
  .box span { font-size: 11px; font-weight: 800; opacity: 0.7; }
  .box strong { font-size: 26px; font-weight: 900; }
  .bars { display: flex; flex-direction: column; gap: 10px; }
  .bar-row { display: grid; grid-template-columns: 110px 1fr 90px; align-items: center; gap: 8px; font-size: 13px; font-weight: 800; }
  .track { height: 18px; background: #fff; border: 2px solid #000; }
  .fill { height: 100%; background: #000; }
  .list { display: flex; flex-direction: column; gap: 10px; }
  .item { background: #fff; border: 3px solid #000; padding: 10px 12px; font-size: 14px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { background: #fff; border: 2px solid #000; padding: 5px 10px; font-weight: 800; font-size: 13px; }
  .controls { display: flex; gap: 12px; margin-top: 16px; }
  button { background: #25D366; color: #000; border: 3px solid #000; box-shadow: 4px 4px 0 #000; padding: 10px 20px; font-weight: 900; cursor: pointer; border-radius: 10px; }
</style>
</head>
<body>
  <div class="deck">${slides.join('\n')}</div>
  <div class="controls">
    <button onclick="go(-1)">← Prev</button>
    <button onclick="go(1)">Next →</button>
  </div>
  <script>
    let idx = 0;
    const slides = document.querySelectorAll('.slide');
    function go(d) {
      slides[idx].classList.remove('active');
      idx = (idx + d + slides.length) % slides.length;
      slides[idx].classList.add('active');
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    });
  </script>
</body>
</html>`;
}
