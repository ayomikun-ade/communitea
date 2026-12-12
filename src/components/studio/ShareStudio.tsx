'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Globe,
  Images,
  Lock,
  Play,
  Sparkles,
  Trophy,
  Trash2,
  type IconComponent,
} from '@/components/ui/icons';
import type { DeckJSON, HighSignalSlices } from '@/lib/schema/deck';
import { stripEmoji } from '@/lib/text/emoji';
import { TipLink } from '@/components/brand/SiteFooter';
import { deckTitle, isDuoDeck } from '@/lib/deck/kind';
import { checkEmail } from '@/lib/email-check';
import { formatWhatsAppReceipt } from '@/lib/export/whatsapp-receipt';
import { exportNodeToPng, type ExportAspectRatio } from '@/lib/export/png-exporter';
import type { DeckTTL } from '@/lib/storage/types';
import { formatNaira, PRO_PASS_PRICE_KOBO } from '@/lib/payments/types';
import { chatFingerprint } from '@/lib/pro/fingerprint';
import {
  loadPublishedLink,
  savePass,
  savePendingCheckout,
  savePublishedLink,
  type ProPass,
  type PublishedLink,
} from '@/lib/pro/client';
import { PosterShareCard } from './PosterShareCard';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { StorySlide } from './StorySlide';
import { storySlides, type SlideId } from './slides';
import { SlideThumb } from '@/components/poster/SlideThumb';
import { getDemoDeck } from '@/lib/demo/demos';

interface ShareStudioProps {
  deck: DeckJSON;
  slices?: HighSignalSlices;
  /** Someone viewing a published /w/:id link (not the creator). */
  readOnly?: boolean;
  isDemo?: boolean;
  pass: ProPass | null;
  onPassChange: (pass: ProPass) => void;
  onUpdateDeck: (updater: (prev: DeckJSON) => DeckJSON) => void;
  onReplay: () => void;
  /** Shared links only: the group quiz (question count, best score on this device). */
  quiz?: { total: number; best: number | null; onOpen: () => void };
}

type AiStatus = 'idle' | 'loading' | 'done' | 'fallback' | 'error';

export function ShareStudio({
  deck,
  slices,
  readOnly = false,
  isDemo = false,
  pass,
  onPassChange,
  onUpdateDeck,
  onReplay,
  quiz,
}: ShareStudioProps) {
  const fingerprint = useMemo(() => chatFingerprint(deck.telemetry), [deck.telemetry]);
  const safeName =
    deckTitle(deck)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-') || 'letsrecap';
  // The PNG share card is free for everyone (it's what spreads the app). Free users can also
  // download FREE_SLIDES slides of their choice; the full story pack is Pro.
  const canStoryPack = !!pass;
  const slideIds = useMemo(() => storySlides(deck), [deck]);
  const slideCount = slideIds.length;

  const pngCardRef = useRef<HTMLDivElement>(null);
  const packRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [copied, setCopied] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<ExportAspectRatio>('story');
  const [exportingPng, setExportingPng] = useState(false);
  // Slide indexes being exported (the whole pack, or a free user's picks).
  const [exportList, setExportList] = useState<number[] | null>(null);
  const exportingPack = exportList !== null;
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<SlideId[]>([]);
  const [freeUsed, setFreeUsed] = useState<SlideId[]>([]);

  const [ttl, setTtl] = useState<DeckTTL>('30d');
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState<PublishedLink | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [aiStatus, setAiStatus] = useState<AiStatus>('idle');
  const [roastsLeft, setRoastsLeft] = useState<number | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const [checkoutEmail, setCheckoutEmail] = useState('');
  // A typo warning for the email ("Did you mean …?"), and an address the buyer chose to
  // keep anyway after seeing it.
  const [emailIssue, setEmailIssue] = useState<{ error: string; suggestion?: string } | null>(null);
  const [keptEmail, setKeptEmail] = useState<string | null>(null);

  /**
   * Checks the email; returns the address to use, or null after showing the problem.
   * Only a press of Pay (not leaving the field) counts towards "press again to keep it",
   * since clicking Pay blurs the field first.
   */
  const validEmail = (fromPay: boolean): string | null => {
    const result = checkEmail(checkoutEmail);
    if (result.ok) {
      setEmailIssue(null);
      return result.email;
    }
    const typed = checkoutEmail.trim();
    // Second press on the same flagged address: they've seen the suggestion, let it through.
    if (fromPay && result.suggestion && keptEmail === typed) return typed;
    setEmailIssue(result);
    if (fromPay && result.suggestion) setKeptEmail(typed);
    return null;
  };
  const [consent, setConsent] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutMsg, setCheckoutMsg] = useState<string | null>(null);

  const [showRestore, setShowRestore] = useState(false);
  const [restoreRef, setRestoreRef] = useState('');
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);

  // Restore a link published earlier from this device, so it can still be copied or deleted.
  useEffect(() => {
    if (!readOnly) setPublished(loadPublishedLink(fingerprint));
  }, [fingerprint, readOnly]);

  // Which free slides this chat has already used on this device.
  useEffect(() => {
    if (!readOnly) setFreeUsed(loadFreeSlides(fingerprint));
  }, [fingerprint, readOnly]);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatWhatsAppReceipt(deck));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleDownloadPng = async () => {
    if (!pngCardRef.current) return;
    setExportingPng(true);
    try {
      await exportNodeToPng(pngCardRef.current, safeName, aspectRatio);
    } finally {
      setExportingPng(false);
    }
  };

  // Story pack: the hidden slide stack at the bottom renders while exportList is set.
  useEffect(() => {
    if (!exportList) return;
    let cancelled = false;
    void (async () => {
      try {
        await document.fonts?.ready;
        for (const i of exportList) {
          if (cancelled) break;
          const node = packRefs.current[i];
          if (!node) continue;
          await exportNodeToPng(node, `${safeName}-${String(i + 1).padStart(2, '0')}`, 'story');
          await new Promise((r) => setTimeout(r, 300));
        }
      } finally {
        if (!cancelled) setExportList(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [exportList, safeName]);

  // Free picks: slides already used stay free to download again; new ones fill the rest.
  const freeLeft = FREE_SLIDES - freeUsed.length;
  const newPicks = picked.filter((id) => !freeUsed.includes(id));
  const togglePick = (id: SlideId) => {
    setPicked((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      const fresh = cur.filter((x) => !freeUsed.includes(x)).length;
      if (!freeUsed.includes(id) && fresh >= freeLeft) return cur;
      if (cur.length >= FREE_SLIDES) return cur;
      return [...cur, id];
    });
  };
  const downloadPicks = () => {
    if (picked.length === 0) return;
    const used = [...new Set([...freeUsed, ...picked])].slice(0, FREE_SLIDES);
    saveFreeSlides(fingerprint, used);
    setFreeUsed(used);
    setExportList(picked.map((id) => slideIds.indexOf(id)).filter((i) => i >= 0));
  };

  const handlePublish = async () => {
    if (!pass) return;
    setPublishing(true);
    setPublishError(null);
    try {
      const res = await fetch('/api/decks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deck, ttl, passRef: pass.reference }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<PublishedLink> & {
        error?: string;
      };
      if (!res.ok || !data.id || !data.url || !data.deleteToken) {
        setPublishError(data.error ?? 'Could not publish the link. Please try again.');
        return;
      }
      const link: PublishedLink = {
        id: data.id,
        url: data.url,
        deleteToken: data.deleteToken,
        expiresAt: data.expiresAt ?? null,
      };
      savePublishedLink(fingerprint, link);
      setPublished(link);
    } finally {
      setPublishing(false);
    }
  };

  const handleDeletePublished = async () => {
    if (!published) return;
    setDeleting(true);
    setPublishError(null);
    try {
      // In a header, not the URL, so the token never lands in server logs.
      const res = await fetch(`/api/decks/${published.id}`, {
        method: 'DELETE',
        headers: { 'x-delete-token': published.deleteToken },
      });
      if (res.ok || res.status === 404) {
        savePublishedLink(fingerprint, null);
        setPublished(null);
      } else {
        setPublishError("Couldn't delete the link. Please try again.");
      }
    } catch {
      setPublishError("Couldn't delete the link. Check your connection and try again.");
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleAiRoast = async () => {
    if (!pass) return;
    setAiStatus('loading');
    setAiError(null);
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
          passRef: pass.reference,
          groupName: deckTitle(deck),
          roastLevel: deck.meta.roastLevel,
          ...(isDuoDeck(deck) ? { kind: 'duo' } : {}),
          telemetry: deck.telemetry,
          leaderboard: deck.leaderboard,
          duos: deck.duos,
          lexicon: deck.lexicon,
          slices: payloadSlices,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        narrative?: DeckJSON['narrative'];
        provider?: string;
        error?: string;
        roastsLeft?: number;
      };
      if (typeof data.roastsLeft === 'number') setRoastsLeft(data.roastsLeft);
      if (res.status === 429 && /roasts/.test(data.error ?? '')) setRoastsLeft(0);
      if (!res.ok || !data.narrative) {
        setAiStatus('error');
        setAiError(data.error ?? 'The AI roast failed. Please try again.');
        return;
      }
      if (data.provider === 'deterministic-fallback') {
        // No AI key on the server (or the AI call failed): keep the deck as it is.
        setAiStatus('fallback');
        return;
      }
      const narrative = data.narrative;
      // Marking the source unlocks the bonus "Greatest hits" slide.
      onUpdateDeck((prev) => ({
        ...prev,
        narrative,
        meta: { ...prev.meta, narrativeSource: 'ai' },
      }));
      setAiStatus('done');
    } catch {
      setAiStatus('error');
      setAiError('The AI roast failed. Please try again.');
    }
  };

  const handleRestore = async () => {
    const reference = restoreRef.trim();
    if (reference.length < 4) {
      setRestoreMsg('Enter the payment reference from your receipt.');
      return;
    }
    setRestoreBusy(true);
    setRestoreMsg(null);
    try {
      const res = await fetch('/api/pro/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference, fingerprint }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setRestoreMsg(data.error ?? 'Could not restore right now. Please try again.');
        return;
      }
      const restored: ProPass = { reference, fingerprint };
      savePass(restored);
      onPassChange(restored);
    } finally {
      setRestoreBusy(false);
    }
  };

  const handleCheckout = async () => {
    if (!consent) {
      setCheckoutMsg('Please tick the notice above to continue.');
      return;
    }
    const email = validEmail(true);
    if (!email) return;
    setCheckoutBusy(true);
    setCheckoutMsg(null);
    try {
      const initRes = await fetch('/api/checkout/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, consent: true }),
      });
      if (!initRes.ok) {
        const errData = (await initRes.json().catch(() => ({}))) as { error?: string };
        setCheckoutMsg(
          (initRes.status === 400 || initRes.status === 429) && errData.error
            ? errData.error
            : 'Could not start checkout. Please try again in a moment.'
        );
        return;
      }
      const initData = (await initRes.json()) as {
        reference: string;
        authorizationUrl: string;
        provider: string;
      };

      if (initData.provider === 'crosspoint' && initData.authorizationUrl) {
        savePendingCheckout(fingerprint);
        window.location.href = initData.authorizationUrl;
        return;
      }

      // Sandbox provider: confirm straight away.
      const verifyRes = await fetch('/api/checkout/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: initData.reference }),
      });
      if (verifyRes.ok) {
        const newPass: ProPass = { reference: initData.reference, fingerprint };
        savePass(newPass);
        onPassChange(newPass);
      } else {
        setCheckoutMsg('Payment could not be verified.');
      }
    } finally {
      setCheckoutBusy(false);
    }
  };

  const scrollToPro = () =>
    document.getElementById('pro-pass')?.scrollIntoView({ behavior: 'smooth', block: 'center' });

  return (
    <div className="grid w-full items-start gap-6 lg:grid-cols-[1fr_400px]">
      {/* Left: the share card and its export controls */}
      <div className="flex flex-col items-center gap-4">
        <PosterShareCard
          ref={pngCardRef}
          deck={deck}
          dark={deck.meta.theme !== 'poster'}
          ratio={aspectRatio}
        />

        <div className="flex w-full max-w-[480px] flex-col gap-2.5">
          <div className="grid grid-cols-3 gap-1 rounded-full border border-cream/15 p-1">
            {(['story', 'square', 'wide'] as ExportAspectRatio[]).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => setAspectRatio(ratio)}
                className={`rounded-full px-2 py-1.5 text-[11px] font-bold capitalize transition-colors ${
                  aspectRatio === ratio ? 'bg-acid text-ink' : 'text-cream/60 hover:text-cream'
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={exportingPng}
              onClick={() => void handleDownloadPng()}
              className={`${BTN_PRIMARY} flex-1`}
            >
              <Download className="h-4 w-4" />
              {exportingPng ? 'Rendering…' : 'Download PNG'}
            </button>
            {!readOnly &&
              (canStoryPack ? (
                <button
                  type="button"
                  disabled={exportingPack}
                  onClick={() => setExportList(slideIds.map((_, i) => i))}
                  className={`${BTN_SECONDARY} flex-1`}
                  title={`All ${slideCount} slides as 1080×1920 PNGs`}
                >
                  <Images className="h-4 w-4" />
                  {exportingPack ? 'Exporting slides…' : `Story pack (${slideCount} PNGs)`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPicking((v) => !v)}
                  aria-expanded={picking}
                  className={`${BTN_SECONDARY} flex-1`}
                >
                  <Images className="h-4 w-4" />
                  {picking ? 'Hide slides' : `Pick ${FREE_SLIDES} slides`}
                </button>
              ))}
          </div>
          {!readOnly && !canStoryPack && picking && (
            <div className="rounded-3xl border border-cream/10 bg-navy p-4">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-black text-cream">
                  Pick up to {FREE_SLIDES} slides for your Status
                </p>
                <p className="shrink-0 text-[11px] font-bold text-cream/60">
                  {freeLeft <= 0
                    ? `${FREE_SLIDES} of ${FREE_SLIDES} used`
                    : freeUsed.length > 0
                      ? `${Math.max(0, freeLeft - newPicks.length)} free left`
                      : `${picked.length} of ${FREE_SLIDES}`}
                </p>
              </div>
              {freeLeft <= 0 && (
                <p className="mt-1 text-[11px] text-cream/60">
                  You can download your {FREE_SLIDES} free slides again any time. The rest come with
                  Pro.
                </p>
              )}
              <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
                {slideIds.map((id, i) => {
                  const on = picked.includes(id);
                  const used = freeUsed.includes(id);
                  const blocked =
                    !on && !used && (newPicks.length >= freeLeft || picked.length >= FREE_SLIDES);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => (blocked ? scrollToPro() : togglePick(id))}
                      aria-pressed={on}
                      aria-label={`Slide ${i + 1}${on ? ', picked' : blocked ? ', Pro only' : ''}`}
                      className={`relative overflow-hidden rounded-xl border-2 transition ${
                        on ? 'border-acid' : 'border-transparent hover:border-cream/30'
                      }`}
                    >
                      <div className={blocked ? 'opacity-35' : ''}>
                        <SlideThumb
                          deck={deck}
                          slideIndex={i}
                          scale={0.22}
                          className="rounded-lg"
                        />
                      </div>
                      {on && (
                        <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-acid text-ink">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                      )}
                      {blocked && (
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink/80 text-acid">
                            <Lock className="h-3 w-3" strokeWidth={2.75} />
                          </span>
                        </span>
                      )}
                      <span className="absolute bottom-1 left-1.5 text-[9px] font-black text-cream/80 drop-shadow">
                        {i + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={picked.length === 0 || exportingPack}
                onClick={downloadPicks}
                className={`${BTN_PRIMARY} mt-3 w-full`}
              >
                <Download className="h-4 w-4" />
                {exportingPack
                  ? 'Exporting slides…'
                  : picked.length === 0
                    ? 'Tap slides to pick them'
                    : `Download ${picked.length} ${picked.length === 1 ? 'slide' : 'slides'}`}
              </button>
              <button
                type="button"
                onClick={scrollToPro}
                className="mt-2 w-full text-center text-[11px] font-bold text-cream/60 hover:text-cream"
              >
                Get all {slideCount} slides, plus the AI bonus slides, with Pro
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right: share, look, Pro */}
      <div className="space-y-4">
        {readOnly && quiz && (
          <Panel title="The group quiz" icon={Trophy}>
            <p className="font-poster text-2xl leading-[0.95] text-cream">
              Think you know{' '}
              <span className="text-acid">{stripEmoji(deckTitle(deck)) || 'the group'}</span>?
            </p>
            <p className="mt-2 text-sm text-cream/70">
              {quiz.best !== null
                ? `Your best is ${quiz.best}/${quiz.total}. Go again, then send your score card to the group.`
                : `${quiz.total} questions about the chat, then a score card to send to the group.`}
            </p>
            <button type="button" onClick={quiz.onOpen} className={`${BTN_PRIMARY} mt-4 w-full`}>
              {quiz.best !== null ? 'Play again' : 'Take the quiz'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </Panel>
        )}
        {readOnly ? (
          <Panel title="Make your own" icon={Sparkles}>
            <p className="text-sm text-cream/70">
              Turn your own WhatsApp group chat into a story like this. The chat file is read in
              your browser and never uploaded.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link href="/" className={BTN_PRIMARY}>
                Make one for your group
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button type="button" onClick={() => void handleCopy()} className={BTN_SECONDARY}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy WhatsApp summary'}
              </button>
            </div>
          </Panel>
        ) : (
          <>
            <Panel
              title="Share"
              icon={Globe}
              right={
                pass && !published ? (
                  <select
                    value={ttl}
                    onChange={(e) => setTtl(e.target.value as DeckTTL)}
                    aria-label="Link expiration"
                    className="rounded-full border border-cream/15 bg-ink px-2.5 py-1 text-[11px] font-bold text-cream/80 outline-none focus:border-acid"
                  >
                    <option value="7d">Expires in 7 days</option>
                    <option value="30d">Expires in 30 days</option>
                    <option value="never">Never expires</option>
                  </select>
                ) : null
              }
            >
              {published ? (
                <div className="space-y-2.5 rounded-2xl border border-acid/30 bg-acid/10 p-3">
                  <p className="break-all font-mono-code text-xs text-acid">{`${origin}${published.url}`}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(`${origin}${published.url}`);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }}
                      className={`${BTN_PRIMARY} flex-1`}
                    >
                      {copiedLink ? 'Copied link!' : 'Copy link'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 px-3.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                  <p className="text-[11px] text-cream/60">
                    {published.expiresAt
                      ? `Expires ${new Date(published.expiresAt).toLocaleDateString()}.`
                      : 'Never expires.'}{' '}
                    You can delete it any time from this device.
                  </p>
                  {publishError && <p className="text-[11px] text-rose-200">{publishError}</p>}
                  <ConfirmDialog
                    open={confirmDelete}
                    title="Delete this link?"
                    body="Anyone who has it will see “This tape got taped over” instead. This can't be undone, but you can publish a new link afterwards."
                    confirmLabel={deleting ? 'Deleting…' : 'Delete link'}
                    danger
                    busy={deleting}
                    onConfirm={() => void handleDeletePublished()}
                    onCancel={() => setConfirmDelete(false)}
                  />
                </div>
              ) : pass ? (
                <>
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => void handlePublish()}
                    className={`${BTN_PRIMARY} w-full`}
                  >
                    <Globe className="h-4 w-4" />
                    {publishing ? 'Publishing…' : 'Publish shareable link'}
                  </button>
                  <p className="mt-2 text-[11px] leading-snug text-cream/55">
                    Friends who open it can watch the story and take a quiz about the group. Stores
                    this deck, including names and quoted messages, on our server until the link
                    expires or you delete it.
                  </p>
                  {publishError && <p className="mt-2 text-[11px] text-rose-200">{publishError}</p>}
                </>
              ) : (
                <LockedButton label="Publish shareable link" onClick={scrollToPro} wide />
              )}

              <div className="mt-4 border-t border-cream/10 pt-4">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className={`${BTN_SECONDARY} w-full`}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied!' : 'Copy WhatsApp summary'}
                </button>
              </div>
            </Panel>

            <section id="pro-pass" className="rounded-3xl border border-acid/40 bg-navy p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="font-poster flex items-center gap-2 text-lg text-cream">
                  <Sparkles className="h-4 w-4 text-acid" strokeWidth={2.5} />
                  Pro Pass
                </h3>
                {pass ? (
                  <span className="rounded-full bg-acid px-2.5 py-0.5 text-[10px] font-black text-ink">
                    UNLOCKED
                  </span>
                ) : (
                  <span className="font-poster text-lg text-acid">
                    {formatNaira(PRO_PASS_PRICE_KOBO)}
                  </span>
                )}
              </div>

              {pass ? (
                <>
                  <ProUnlocked
                    aiStatus={aiStatus}
                    aiError={aiError}
                    roastsLeft={roastsLeft}
                    onRoast={() => void handleAiRoast()}
                    onWatch={onReplay}
                  />
                  {!isDemo && <PassReference reference={pass.reference} />}
                </>
              ) : isDemo ? (
                <p className="text-sm text-cream/70">
                  This is a demo deck.{' '}
                  <Link href="/" className="font-bold text-acid hover:underline">
                    Upload your own chat
                  </Link>{' '}
                  to get Pro for your group.
                </p>
              ) : (
                <>
                  <ProPreview />
                  <p className="mt-4 text-sm text-cream/70">One payment, for this group chat:</p>
                  <ul className="mt-2 space-y-1.5 text-sm text-cream">
                    {PRO_FEATURES.map((f) => (
                      <li key={f} className="flex gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-acid" strokeWidth={3} />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <label className="mt-4 flex cursor-pointer gap-2.5 rounded-2xl border border-cream/15 bg-ink/60 p-3">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#2BD96B]"
                    />
                    <span className="text-[11px] leading-relaxed text-cream/75">
                      I understand Pro sends data off my device.{' '}
                      <strong className="text-cream">AI roast:</strong> a sample of messages from
                      this chat, including names unless I aliased them, is sent to an AI provider
                      (Anthropic Claude, with Google Gemini or OpenAI as backups) to write the
                      awards and highlights. <strong className="text-cream">Shareable link:</strong>{' '}
                      the finished deck, including names and quoted messages, is stored on
                      LetsRecap&apos;s servers until the link expires or I delete it. My raw chat
                      file is never uploaded. I agree to the{' '}
                      <a
                        href="/terms"
                        target="_blank"
                        className="font-bold text-acid hover:underline"
                      >
                        terms and refund policy
                      </a>{' '}
                      and{' '}
                      <a
                        href="/privacy"
                        target="_blank"
                        className="font-bold text-acid hover:underline"
                      >
                        privacy policy
                      </a>
                      .
                    </span>
                  </label>

                  <div className="mt-3 flex gap-2">
                    <input
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      value={checkoutEmail}
                      onChange={(e) => {
                        setCheckoutEmail(e.target.value);
                        setEmailIssue(null);
                        setKeptEmail(null);
                      }}
                      onBlur={() => {
                        if (checkoutEmail.trim()) validEmail(false);
                      }}
                      placeholder="you@example.com"
                      aria-label="Email for the Pro Pass receipt"
                      aria-invalid={emailIssue ? true : undefined}
                      aria-describedby={emailIssue ? 'checkout-email-issue' : undefined}
                      className={`${INPUT} flex-1 ${emailIssue ? 'border-rose-300/70' : ''}`}
                    />
                    <button
                      type="button"
                      disabled={checkoutBusy || !consent}
                      onClick={() => void handleCheckout()}
                      className={BTN_PRIMARY}
                    >
                      {checkoutBusy ? 'Processing…' : `Pay ${formatNaira(PRO_PASS_PRICE_KOBO)}`}
                    </button>
                  </div>
                  {emailIssue && (
                    <div
                      id="checkout-email-issue"
                      role="alert"
                      className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-rose-200"
                    >
                      <span>{emailIssue.error}</span>
                      {emailIssue.suggestion && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setCheckoutEmail(emailIssue.suggestion!);
                              setEmailIssue(null);
                              setKeptEmail(null);
                            }}
                            className="font-bold text-acid hover:underline"
                          >
                            Use {emailIssue.suggestion.split('@')[1]}
                          </button>
                          <span className="text-cream/50">or press Pay again to keep yours.</span>
                        </>
                      )}
                    </div>
                  )}
                  {checkoutMsg && <p className="mt-2 text-[11px] text-cream/70">{checkoutMsg}</p>}

                  <div className="mt-4 border-t border-cream/10 pt-3">
                    {showRestore ? (
                      <>
                        <p className="text-[11px] text-cream/60">
                          Paid on another device? Enter the payment reference from your receipt.
                        </p>
                        <div className="mt-2 flex gap-2">
                          <input
                            type="text"
                            value={restoreRef}
                            onChange={(e) => setRestoreRef(e.target.value)}
                            placeholder="Payment reference"
                            aria-label="Payment reference"
                            className={`${INPUT} flex-1 font-mono-code`}
                          />
                          <button
                            type="button"
                            disabled={restoreBusy}
                            onClick={() => void handleRestore()}
                            className={BTN_SECONDARY}
                          >
                            {restoreBusy ? 'Checking…' : 'Restore'}
                          </button>
                        </div>
                        {restoreMsg && (
                          <p className="mt-2 text-[11px] text-rose-200">{restoreMsg}</p>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowRestore(true)}
                        className="text-[11px] font-bold text-cream/50 underline-offset-2 hover:text-cream hover:underline"
                      >
                        Already paid on another device? Restore Pro
                      </button>
                    )}
                  </div>
                </>
              )}
            </section>
          </>
        )}
        <TipLink card />
      </div>

      {/* Off-screen slides for the story pack export */}
      {exportList && (
        <div aria-hidden style={{ position: 'fixed', left: -20000, top: 0 }}>
          {Array.from({ length: slideCount }, (_, i) =>
            !exportList.includes(i) ? null : (
              <div
                key={i}
                ref={(el) => {
                  packRefs.current[i] = el;
                }}
                style={{
                  width: 360,
                  height: 640,
                  background: deck.meta.theme === 'poster' ? '#0B1033' : '#0B0B12',
                }}
              >
                <StorySlide deck={deck} slideIndex={i} />
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

/** Slides a free user can download per chat, on this device. */
const FREE_SLIDES = 3;
const freeKey = (fingerprint: string) => `communitea:free-slides:${fingerprint}`;

function loadFreeSlides(fingerprint: string): SlideId[] {
  try {
    const v = JSON.parse(localStorage.getItem(freeKey(fingerprint)) ?? '[]');
    return Array.isArray(v) ? (v as SlideId[]).slice(0, FREE_SLIDES) : [];
  } catch {
    return [];
  }
}

function saveFreeSlides(fingerprint: string, ids: SlideId[]) {
  try {
    localStorage.setItem(freeKey(fingerprint), JSON.stringify(ids));
  } catch {
    /* private mode: the limit just isn't remembered */
  }
}

const PRO_FEATURES = [
  'The story behind every stat: AI captions written from your actual messages',
  '4 bonus slides: loudest days, MVP spotlight, The Chaos Files and the full awards night',
  'Duo nicknames, signature quotes and a sharper roast all round',
  'Shareable link with its own preview card and a quiz for the group',
  `Story pack: every slide as a PNG for WhatsApp Status (free gets ${FREE_SLIDES})`,
];

const PREVIEW_SLIDES: { id: SlideId; label: string }[] = [
  { id: 'days', label: 'Loudest days' },
  { id: 'mvp', label: 'MVP' },
  { id: 'highlights', label: 'Chaos Files' },
  { id: 'awardsMore', label: 'Awards night' },
];

/** The Pro-only slides, blurred: showing what's locked sells better than describing it. */
function ProPreview() {
  const demo = useMemo(() => getDemoDeck('the-backchannel'), []);
  const order = useMemo(() => (demo ? storySlides(demo) : []), [demo]);
  if (!demo) return null;
  return (
    <div>
      <div className="grid grid-cols-4 gap-2">
        {PREVIEW_SLIDES.map(({ id, label }) => {
          const index = order.indexOf(id);
          if (index < 0) return null;
          return (
            <div key={id} className="min-w-0">
              <div className="relative overflow-hidden rounded-xl">
                <div style={{ filter: 'blur(3px)' }} className="pointer-events-none select-none">
                  <SlideThumb deck={demo} slideIndex={index} scale={0.2} />
                </div>
                <div className="absolute inset-0 flex items-center justify-center bg-ink/30">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-acid text-ink">
                    <Lock className="h-3.5 w-3.5" strokeWidth={2.75} />
                  </span>
                </div>
              </div>
              <p className="mt-1 truncate text-center text-[10px] font-bold text-cream/70">
                {label}
              </p>
            </div>
          );
        })}
      </div>
      <p className="mt-1.5 text-center text-[10px] text-cream/40">
        Bonus slides from a demo chat. Yours are written from your messages.
      </p>
    </div>
  );
}

function ProUnlocked({
  aiStatus,
  aiError,
  roastsLeft,
  onRoast,
  onWatch,
}: {
  aiStatus: AiStatus;
  aiError: string | null;
  roastsLeft: number | null;
  onRoast: () => void;
  onWatch: () => void;
}) {
  return (
    <div>
      <p className="text-sm text-cream/70">
        Publishing and the story pack are unlocked. Now let the AI tell the story behind your stats.
      </p>
      {aiStatus === 'done' ? (
        <div className="mt-3 rounded-2xl border border-acid/30 bg-acid/10 p-3">
          <p className="text-sm font-bold text-acid">
            Your story is in: captions and 4 new slides.
          </p>
          <button type="button" onClick={onWatch} className={`${BTN_PRIMARY} mt-2 w-full`}>
            <Play className="h-4 w-4" />
            Watch the new story
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={aiStatus === 'loading'}
          onClick={onRoast}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-cobalt px-4 py-2.5 text-xs font-black text-cream transition hover:brightness-110 disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {aiStatus === 'loading' ? 'Reading your chat…' : 'Write my story'}
        </button>
      )}
      {aiStatus === 'fallback' && (
        <p className="mt-2 text-[11px] text-cream/70">
          The AI didn&apos;t answer in time, so your deck wasn&apos;t changed and this try
          wasn&apos;t counted. Please try again in a minute.
        </p>
      )}
      {aiStatus === 'error' && aiError && (
        <p className="mt-2 text-[11px] text-rose-200">{aiError}</p>
      )}
      <p className="mt-2 text-[11px] text-cream/45">
        Sends a sample of messages to an AI provider (Anthropic, Google or OpenAI), as agreed at
        checkout.
        {roastsLeft !== null &&
          ` ${roastsLeft} AI ${roastsLeft === 1 ? 'roast' : 'roasts'} left on this pass.`}
      </p>
    </div>
  );
}

/**
 * The payment reference this Pro Pass runs on. It's what "Restore Pro" asks for on another
 * device or after clearing the browser, and what support needs, so it's shown with a
 * copy button rather than living only in browser storage.
 */
function PassReference({ reference }: { reference: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="mt-4 border-t border-cream/10 pt-3">
      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cream/50">
        Your payment reference
      </p>
      <div className="mt-1.5 flex items-center gap-2">
        <code className="font-mono-code min-w-0 flex-1 select-all break-all rounded-xl bg-ink px-3 py-2 text-xs text-cream">
          {reference}
        </code>
        <button
          type="button"
          onClick={() => void copy()}
          className={BTN_SECONDARY}
          aria-label="Copy payment reference"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className="mt-1.5 text-[11px] leading-snug text-cream/50">
        Keep it (a screenshot works). You need it to restore Pro on another device or after clearing
        your browser, and for any refund or support question.
      </p>
    </div>
  );
}

function LockedButton({
  label,
  onClick,
  wide,
}: {
  label: string;
  onClick: () => void;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-dashed border-cream/30 px-4 py-2.5 text-xs font-bold text-cream/70 transition-colors hover:border-acid hover:text-cream ${
        wide ? 'w-full' : 'flex-1'
      }`}
    >
      <Lock className="h-3.5 w-3.5" />
      {label}
      <span className="rounded-full bg-acid px-1.5 py-px text-[9px] font-black text-ink">PRO</span>
    </button>
  );
}

const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-1.5 rounded-full bg-acid px-4 py-2.5 text-xs font-black text-ink transition hover:brightness-110 disabled:opacity-50';
const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-cream/25 px-4 py-2.5 text-xs font-bold text-cream transition-colors hover:bg-cream/10 disabled:opacity-50';
const INPUT =
  'w-full rounded-full border border-cream/15 bg-ink px-4 py-2 text-xs text-cream outline-none placeholder:text-cream/35 focus:border-acid';

function Panel({
  title,
  icon: Icon,
  right,
  children,
}: {
  title: string;
  icon: IconComponent;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-cream/10 bg-navy p-5">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <h3 className="font-poster flex items-center gap-2 text-lg text-cream">
          <Icon className="h-4 w-4 text-acid" strokeWidth={2.5} />
          {title}
        </h3>
        {right}
      </div>
      {children}
    </section>
  );
}
