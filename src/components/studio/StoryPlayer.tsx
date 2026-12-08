'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CommuniTeaSynth } from '@/lib/audio/synth';
import type { DeckJSON, HighSignalSlices } from '@/lib/schema/deck';
import { chatFingerprint } from '@/lib/pro/fingerprint';
import { loadPass, savePass, takePendingCheckout, type ProPass } from '@/lib/pro/client';
import { clearActiveDeck, saveActiveDeck } from '@/lib/store/deck-session';
import { StorySlide } from './StorySlide';
import { storySlides } from './slides';
import { ShareStudio } from './ShareStudio';
import { Logo } from '@/components/landing/Header';

interface StoryPlayerProps {
  initialDeck: DeckJSON;
  slices?: HighSignalSlices;
  hostedId?: string;
  readOnly?: boolean;
  isDemo?: boolean;
}

const SLIDE_DURATION_MS = 6500;
const CHECKOUT_PARAMS = ['reference', 'trxref', 'checkout_ref'];

export function StoryPlayer({
  initialDeck,
  slices,
  hostedId,
  readOnly = false,
  isDemo = false,
}: StoryPlayerProps) {
  const [deck, setDeck] = useState<DeckJSON>(initialDeck);
  const [pass, setPass] = useState<ProPass | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isAudioOn, setIsAudioOn] = useState(false);
  const [showFinale, setShowFinale] = useState(false);
  const [editing, setEditing] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  const router = useRouter();
  const synthRef = useRef<CommuniTeaSynth | null>(null);
  const fingerprint = useMemo(() => chatFingerprint(deck.telemetry), [deck.telemetry]);
  // The AI roast can add a slide, so the count follows the deck.
  const totalSlides = useMemo(() => storySlides(deck).length, [deck]);

  // Pro Pass bought earlier on this device for this chat.
  useEffect(() => {
    if (!readOnly && !isDemo) setPass(loadPass(fingerprint));
  }, [fingerprint, readOnly, isDemo]);

  // Keep edits (name, tagline, theme, AI roast) across reloads and the payment redirect.
  useEffect(() => {
    if (!readOnly && !isDemo) saveActiveDeck({ deck, slices });
  }, [deck, slices, readOnly, isDemo]);

  // Returning from the payment page: confirm the payment, then remember the pass.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = CHECKOUT_PARAMS.map((k) => params.get(k)).find(Boolean);
    if (!ref) return;
    CHECKOUT_PARAMS.forEach((k) => params.delete(k));
    const qs = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : ''));

    void fetch('/api/checkout/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: ref, deckId: hostedId }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { verified?: boolean } | null) => {
        setShowFinale(true);
        if (!data?.verified) {
          setCheckoutNotice(
            "We couldn't confirm that payment yet. If you were charged, refresh in a minute or contact support with your reference."
          );
          return;
        }
        const boughtFor = takePendingCheckout() ?? fingerprint;
        const newPass = { reference: ref, fingerprint: boughtFor };
        savePass(newPass);
        if (boughtFor === fingerprint) {
          setPass(newPass);
          setCheckoutNotice('Payment confirmed. Pro is unlocked for this chat.');
        }
      })
      .catch(() => {});
    // Runs once on load; fingerprint/hostedId are stable for the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const synth = new CommuniTeaSynth();
    synthRef.current = synth;
    return () => {
      synth.dispose();
    };
  }, []);

  const toggleAudio = () => {
    if (!synthRef.current) return;
    const playing = synthRef.current.toggle();
    setIsAudioOn(playing);
  };

  const goNext = useCallback(() => {
    setSlideIdx((prev) => {
      if (prev >= totalSlides - 1) {
        setShowFinale(true);
        return prev;
      }
      return prev + 1;
    });
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    if (showFinale) {
      setShowFinale(false);
      return;
    }
    setSlideIdx((prev) => Math.max(0, prev - 1));
  }, [showFinale]);

  const forgetChat = () => {
    if (!window.confirm('Remove this chat from this device? You can upload it again any time.')) return;
    synthRef.current?.stop();
    clearActiveDeck();
    router.push('/');
  };

  const replay = () => {
    setShowFinale(false);
    setSlideIdx(0);
    setIsPaused(false);
    setCheckoutNotice(null);
  };

  // Auto-advance timer
  useEffect(() => {
    if (isPaused || showFinale || editing) return;
    const timer = setTimeout(goNext, SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [slideIdx, isPaused, showFinale, editing, goNext]);

  // Keyboard navigation (not while typing in the edit fields)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Studio Top Bar */}
      <header className="border-b border-cream/10 bg-ink/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2 transition-opacity hover:opacity-80">
            <ArrowLeft className="h-4 w-4 text-cream/60" />
            <Logo size="sm" />
          </Link>

          <div className="flex items-center gap-2">
            {!readOnly && !isDemo && (
              <button
                type="button"
                onClick={forgetChat}
                aria-label="Forget this chat"
                title="Remove this chat from this device"
                className="inline-flex items-center gap-1 rounded-full border border-cream/20 px-3 py-1.5 text-xs font-bold text-cream/70 hover:border-rose-400/50 hover:text-rose-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Forget this chat</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleAudio}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                isAudioOn
                  ? 'border-acid bg-acid/15 text-acid'
                  : 'border-cream/20 text-cream/70 hover:bg-cream/10'
              }`}
            >
              {isAudioOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{isAudioOn ? 'Music on' : 'Music off'}</span>
            </button>

            {showFinale ? (
              <button
                type="button"
                onClick={replay}
                className="inline-flex items-center gap-1 rounded-full border border-cream/20 px-3 py-1.5 text-xs font-bold text-cream/70 hover:bg-cream/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowFinale(true)}
                className="inline-flex items-center gap-1 rounded-full border border-cream/20 px-3 py-1.5 text-xs font-bold text-cream/70 hover:bg-cream/10"
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>Skip to share</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Stage */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-6 sm:px-6">
        {showFinale ? (
          <div className="w-full space-y-4">
            {checkoutNotice && (
              <p className="rounded-2xl border border-acid/30 bg-acid/10 px-4 py-3 text-sm font-semibold text-cream">
                {checkoutNotice}
              </p>
            )}
            <ShareStudio
              deck={deck}
              slices={slices}
              readOnly={readOnly}
              isDemo={isDemo}
              pass={pass}
              onPassChange={setPass}
              onUpdateDeck={setDeck}
              onReplay={replay}
            />
          </div>
        ) : (
          <div className="flex w-full max-w-[500px] flex-col gap-3">
            {/* Segmented Story Progress Bars */}
            <div
              className="grid gap-1.5"
              style={{ gridTemplateColumns: `repeat(${totalSlides}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: totalSlides }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className="h-1.5 overflow-hidden rounded-full bg-cream/15"
                >
                  <div
                    className={`h-full transition-all duration-300 ${
                      idx <= slideIdx ? 'w-full bg-acid' : 'w-0'
                    }`}
                  />
                </button>
              ))}
            </div>

            {/* Story Card */}
            <div className="relative h-[580px] sm:h-[620px] w-full">
              <StorySlide deck={deck} slideIndex={slideIdx} />
            </div>

            {/* Playback Controls */}
            <div className="flex items-center justify-between rounded-full border border-cream/10 bg-navy px-2 py-2">
              <button
                type="button"
                onClick={goPrev}
                disabled={slideIdx === 0}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-cream hover:bg-cream/10 disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? 'Resume' : 'Pause'}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-cream/10 text-cream hover:bg-cream/20"
                >
                  {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
                <span className="font-mono-code text-xs text-cream/60">
                  {slideIdx + 1} / {totalSlides}
                </span>
              </div>

              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-1 rounded-full bg-acid px-4 py-1.5 text-xs font-black text-ink transition hover:brightness-110"
              >
                {slideIdx === totalSlides - 1 ? 'Share' : 'Next'}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {!readOnly && (
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-cream/50 hover:text-cream"
                >
                  <Pencil className="h-3 w-3" />
                  {editing ? 'Done editing' : 'Edit group name & tagline'}
                </button>
                {editing && (
                  <div className="w-full space-y-2 rounded-3xl border border-cream/10 bg-navy p-4">
                    <input
                      type="text"
                      value={deck.meta.groupName}
                      onChange={(e) =>
                        setDeck((prev) => ({ ...prev, meta: { ...prev.meta, groupName: e.target.value } }))
                      }
                      aria-label="Group name"
                      placeholder="Group name"
                      className="w-full rounded-full border border-cream/15 bg-ink px-4 py-2 text-xs text-cream outline-none focus:border-acid"
                    />
                    <textarea
                      value={deck.narrative.tagline}
                      onChange={(e) =>
                        setDeck((prev) => ({
                          ...prev,
                          narrative: { ...prev.narrative, tagline: e.target.value },
                        }))
                      }
                      aria-label="Tagline"
                      placeholder="Tagline"
                      rows={2}
                      className="w-full resize-none rounded-2xl border border-cream/15 bg-ink px-4 py-2 text-xs text-cream outline-none focus:border-acid"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
