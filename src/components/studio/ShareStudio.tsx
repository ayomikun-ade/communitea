'use client';

import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Flame,
  Globe,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { DeckJSON, DeckTheme, HighSignalSlices, RoastLevel } from '@/lib/schema/deck';
import { formatWhatsAppReceipt } from '@/lib/export/whatsapp-receipt';
import { generateStandaloneHtml } from '@/lib/export/html-exporter';
import {
  ASPECT_RATIO_DIMENSIONS,
  exportNodeToPng,
  type ExportAspectRatio,
} from '@/lib/export/png-exporter';
import { THEME_LIST, THEME_REGISTRY } from '@/lib/themes/registry';
import type { DeckTTL } from '@/lib/storage/types';
import { formatNaira, PRO_PASS_PRICE_KOBO } from '@/lib/payments/types';

interface ShareStudioProps {
  deck: DeckJSON;
  slices?: HighSignalSlices;
  hostedId?: string;
  readOnly?: boolean;
  proUnlocked: boolean;
  onUpdateDeck: (updater: (prev: DeckJSON) => DeckJSON) => void;
  onChangeRoastLevel: (level: RoastLevel) => void;
  onUnlockPro: () => void;
  onReplay: () => void;
}

const ROAST_LEVELS: { value: RoastLevel; label: string }[] = [
  { value: 'wholesome', label: 'Wholesome' },
  { value: 'unhinged', label: 'Mildly Unhinged' },
  { value: 'chaos', label: 'Full Chaos' },
];

export function ShareStudio({
  deck,
  slices,
  hostedId,
  readOnly = false,
  proUnlocked,
  onUpdateDeck,
  onChangeRoastLevel,
  onUnlockPro,
  onReplay,
}: ShareStudioProps) {
  const pngCardRef = useRef<HTMLDivElement>(null);

  const [copied, setCopied] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<ExportAspectRatio>('story');
  const [exportingPng, setExportingPng] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiProviderLabel, setAiProviderLabel] = useState<string | null>(null);

  const [ttl, setTtl] = useState<DeckTTL>('30d');
  const [publishing, setPublishing] = useState(false);
  const [publishedInfo, setPublishedInfo] = useState<{
    id: string;
    url: string;
    deleteToken: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [checkoutEmail, setCheckoutEmail] = useState('');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutMsg, setCheckoutMsg] = useState<string | null>(null);

  const receiptText = formatWhatsAppReceipt(deck);
  const theme = THEME_REGISTRY[deck.meta.theme] ?? THEME_REGISTRY.neobrutalism;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(receiptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleDownloadHtml = () => {
    const html = generateStandaloneHtml(deck);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = deck.meta.groupName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `${safeName || 'communitea'}-wrapped.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = async () => {
    if (!pngCardRef.current) return;
    setExportingPng(true);
    try {
      const safeName = deck.meta.groupName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await exportNodeToPng(pngCardRef.current, safeName || 'communitea', aspectRatio);
    } finally {
      setExportingPng(false);
    }
  };

  const handleAiDeepRoast = async () => {
    setAiLoading(true);
    try {
      const payloadSlices: HighSignalSlices = slices ?? {
        loudestDaysSnippets: [],
        loudestHoursSnippets: [],
        renames: deck.renames,
        polls: deck.polls,
        stratifiedSamples: [],
        longestMessages: deck.narrative.quotes.map((q) => ({
          date: q.date ?? deck.meta.dateRange.start,
          sender: q.author,
          text: q.text,
        })),
      };

      const res = await fetch('/api/narrative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupName: deck.meta.groupName,
          roastLevel: deck.meta.roastLevel,
          telemetry: deck.telemetry,
          leaderboard: deck.leaderboard,
          duos: deck.duos,
          lexicon: deck.lexicon,
          slices: payloadSlices,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          narrative: DeckJSON['narrative'];
          provider: string;
        };
        onUpdateDeck((prev) => ({ ...prev, narrative: data.narrative }));
        setAiProviderLabel(data.provider);
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const res = await fetch('/api/decks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deck, ttl }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          id: string;
          url: string;
          deleteToken: string;
        };
        setPublishedInfo(data);
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleDeletePublished = async () => {
    if (!publishedInfo) return;
    const res = await fetch(
      `/api/decks/${publishedInfo.id}?token=${encodeURIComponent(publishedInfo.deleteToken)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      setPublishedInfo(null);
    }
  };

  const handleNairaCheckout = async () => {
    if (!checkoutEmail.includes('@')) {
      setCheckoutMsg('Enter a valid email to continue.');
      return;
    }
    setCheckoutBusy(true);
    setCheckoutMsg(null);
    try {
      const targetDeckId = publishedInfo?.id ?? hostedId;
      const initRes = await fetch('/api/checkout/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: checkoutEmail, deckId: targetDeckId }),
      });
      if (!initRes.ok) {
        setCheckoutMsg('Could not initialize NGN checkout.');
        return;
      }
      const initData = (await initRes.json()) as {
        reference: string;
        authorizationUrl: string;
        provider: string;
      };

      if (initData.provider === 'crosspoint' && initData.authorizationUrl) {
        window.location.href = initData.authorizationUrl;
        return;
      }

      const verifyRes = await fetch('/api/checkout/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: initData.reference, deckId: targetDeckId }),
      });
      if (verifyRes.ok) {
        onUnlockPro();
        setCheckoutMsg(`Pro Pass unlocked! Ref: ${initData.reference}`);
      } else {
        setCheckoutMsg('Verification failed.');
      }
    } finally {
      setCheckoutBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] items-start w-full">
      {/* Left: Exportable Share Card + Receipt */}
      <div className="space-y-4">
        <div
          ref={pngCardRef}
          className={`${theme.cardClass} ${theme.slideColors[0]} ${theme.textClass} rounded-2xl p-6`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`${theme.pillClass} px-3 py-1 text-[11px] font-black uppercase tracking-widest`}>
              COMMUNITEA RECEIPT
            </span>
            <span className={`${theme.innerCardClass} px-2.5 py-1 font-mono-code text-xs font-bold`}>
              CHAOS {deck.narrative.chaosScore}/100
            </span>
          </div>

          <h2 className="font-display mt-4 text-3xl font-black uppercase">{deck.meta.groupName}</h2>
          <p className="mt-1 text-sm font-bold opacity-85">{deck.narrative.tagline}</p>

          <pre className={`${theme.innerCardClass} mt-4 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl p-4 font-mono-code text-xs leading-relaxed`}>
            {receiptText}
          </pre>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="neo-btn inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-xs font-black text-zinc-950"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="neo-btn inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-black text-zinc-950"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied!' : 'Copy WhatsApp Summary'}
          </button>

          <button
            type="button"
            onClick={handleDownloadHtml}
            className="neo-btn inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-black text-zinc-950"
          >
            <Download className="h-4 w-4" />
            .html
          </button>
        </div>
      </div>

      {/* Right: Functional Studio Controls */}
      <div className="space-y-4">
        {/* Theme & PNG Export */}
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300">
              <Palette className="h-4 w-4 text-[#25D366]" />
              <span>Deck Theme</span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {THEME_LIST.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    onUpdateDeck((prev) => ({
                      ...prev,
                      meta: { ...prev.meta, theme: t.id as DeckTheme },
                    }))
                  }
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all ${
                    deck.meta.theme === t.id
                      ? 'border-[#25D366] bg-[#25D366]/15 text-[#25D366]'
                      : 'border-white/10 bg-zinc-950/60 text-zinc-300 hover:border-white/25'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 pt-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300">
              <ImageIcon className="h-4 w-4 text-amber-400" />
              <span>PNG Story Card</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {(Object.keys(ASPECT_RATIO_DIMENSIONS) as ExportAspectRatio[]).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspectRatio(ratio)}
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                    aspectRatio === ratio
                      ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                      : 'border-white/10 bg-zinc-950/60 text-zinc-400'
                  }`}
                >
                  {ASPECT_RATIO_DIMENSIONS[ratio].label}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={exportingPng}
              onClick={() => void handleDownloadPng()}
              className="mt-2.5 w-full rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-50"
            >
              {exportingPng ? 'Rendering PNG…' : 'Download PNG Card'}
            </button>
          </div>
        </div>

        {/* Roast & Pre-Publish Editor */}
        {!readOnly && (
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                <Flame className="h-4 w-4 text-amber-400" />
                <span>Roast &amp; Edit Narrative</span>
              </span>
              {aiProviderLabel && (
                <span className="font-mono-code text-[10px] text-[#25D366]">{aiProviderLabel}</span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-zinc-950/70 p-1">
              {ROAST_LEVELS.map((lvl) => (
                <button
                  key={lvl.value}
                  type="button"
                  onClick={() => onChangeRoastLevel(lvl.value)}
                  className={`rounded-lg px-2 py-1.5 text-xs font-semibold ${
                    deck.meta.roastLevel === lvl.value
                      ? 'bg-[#25D366] text-zinc-950'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <input
                type="text"
                value={deck.meta.groupName}
                onChange={(e) =>
                  onUpdateDeck((prev) => ({
                    ...prev,
                    meta: { ...prev.meta, groupName: e.target.value },
                  }))
                }
                aria-label="Edit group name"
                className="w-full rounded-lg border border-white/10 bg-zinc-950/70 px-3 py-1.5 text-xs text-white outline-none focus:border-[#25D366]"
                placeholder="Group Name"
              />
              <input
                type="text"
                value={deck.narrative.tagline}
                onChange={(e) =>
                  onUpdateDeck((prev) => ({
                    ...prev,
                    narrative: { ...prev.narrative, tagline: e.target.value },
                  }))
                }
                aria-label="Edit tagline"
                className="w-full rounded-lg border border-white/10 bg-zinc-950/70 px-3 py-1.5 text-xs text-white outline-none focus:border-[#25D366]"
                placeholder="Tagline"
              />
            </div>

            <button
              type="button"
              disabled={aiLoading}
              onClick={() => void handleAiDeepRoast()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-zinc-950 hover:bg-amber-300 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiLoading ? 'Generating AI Roast…' : 'Generate AI Deep Roast'}
            </button>
          </div>
        )}

        {/* Hosted Link (/w/:id) */}
        {!readOnly && (
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                <Globe className="h-4 w-4 text-[#25D366]" />
                <span>Shareable Hosted Link</span>
              </span>
              <select
                value={ttl}
                onChange={(e) => setTtl(e.target.value as DeckTTL)}
                aria-label="Link expiration"
                className="rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-300"
              >
                <option value="7d">Expires: 7 days</option>
                <option value="30d">Expires: 30 days</option>
                <option value="never">Never expires</option>
              </select>
            </div>

            {!publishedInfo ? (
              <button
                type="button"
                disabled={publishing}
                onClick={() => void handlePublish()}
                className="w-full rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-black text-zinc-950 hover:bg-[#22c55e] disabled:opacity-50"
              >
                {publishing ? 'Publishing…' : 'Publish /w/:id Link'}
              </button>
            ) : (
              <div className="space-y-2 rounded-xl border border-[#25D366]/30 bg-[#25D366]/10 p-3">
                <p className="font-mono-code text-xs text-[#25D366] break-all">
                  {typeof window !== 'undefined' ? `${window.location.origin}${publishedInfo.url}` : publishedInfo.url}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const fullUrl = `${window.location.origin}${publishedInfo.url}`;
                      void navigator.clipboard.writeText(fullUrl);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2000);
                    }}
                    className="flex-1 rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-bold text-zinc-950"
                  >
                    {copiedLink ? 'Copied Link!' : 'Copy Link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeletePublished()}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Naira Pro Pass Checkout */}
        <div className="glass-panel rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
              <Unlock className="h-4 w-4 text-amber-400" />
              <span>Pro Pass ({formatNaira(PRO_PASS_PRICE_KOBO)})</span>
            </span>
            {proUnlocked && (
              <span className="rounded-full bg-[#25D366]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#25D366]">
                UNLOCKED
              </span>
            )}
          </div>
          {!proUnlocked && (
            <div className="flex gap-2">
              <input
                type="email"
                value={checkoutEmail}
                onChange={(e) => setCheckoutEmail(e.target.value)}
                placeholder="you@example.com"
                className="flex-1 rounded-lg border border-white/10 bg-zinc-950/70 px-3 py-1.5 text-xs text-white outline-none focus:border-[#25D366]"
              />
              <button
                type="button"
                disabled={checkoutBusy}
                onClick={() => void handleNairaCheckout()}
                className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-black text-zinc-950 hover:bg-amber-300 disabled:opacity-50"
              >
                {checkoutBusy ? 'Processing…' : `Pay ${formatNaira(PRO_PASS_PRICE_KOBO)}`}
              </button>
            </div>
          )}
          {checkoutMsg && <p className="text-[11px] text-zinc-300">{checkoutMsg}</p>}
        </div>
      </div>
    </div>
  );
}
