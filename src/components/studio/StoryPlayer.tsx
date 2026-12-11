'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Moon,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Sun,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
} from '@/components/ui/icons';
import { RecapSynth } from '@/lib/audio/synth';
import { isDuoDeck } from '@/lib/deck/kind';
import type { DeckJSON, HighSignalSlices } from '@/lib/schema/deck';
import { chatFingerprint } from '@/lib/pro/fingerprint';
import { loadPass, savePass, takePendingCheckout, type ProPass } from '@/lib/pro/client';
import { clearActiveDeck, saveActiveDeck } from '@/lib/store/deck-session';
import { AnimateNumbersContext } from '@/components/poster/CountUp';
import { PlaybackContext } from '@/components/poster/SlidePosition';
import { StorySlide } from './StorySlide';
import { SLIDE_DURATIONS, storySlides } from './slides';
import { StoryStage } from './StoryStage';
import { SlideWipe, WIPE_IN_MS, WIPE_OUT_MS, type WipePhase } from './SlideWipe';
import { ShareStudio } from './ShareStudio';
import { PeopleEditor } from './PeopleEditor';
import { QuizDialog, loadBestScore } from './QuizDialog';
import { buildQuiz } from '@/lib/quiz/generate';
import { Logo } from '@/components/landing/Header';
import { SiteFooter } from '@/components/brand/SiteFooter';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

interface StoryPlayerProps {
  initialDeck: DeckJSON;
  slices?: HighSignalSlices;
  hostedId?: string;
  readOnly?: boolean;
  isDemo?: boolean;
}

/** Set when the visitor turns the music off, so it stays off next time. */
const MUSIC_OFF_KEY = 'communitea:music-off';

const CHECKOUT_PARAMS = ['reference', 'trxref', 'checkout_ref'];

export function StoryPlayer({
  initialDeck,
  slices: initialSlices,
  hostedId,
  readOnly = false,
  isDemo = false,
}: StoryPlayerProps) {
  const [deck, setDeck] = useState<DeckJSON>(initialDeck);
  const [slices, setSlices] = useState<HighSignalSlices | undefined>(initialSlices);
  const [pass, setPass] = useState<ProPass | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isAudioOn, setIsAudioOn] = useState(false);
  const [showFinale, setShowFinale] = useState(false);
  const [editing, setEditing] = useState(false);
  const [held, setHeld] = useState(false); // press-and-hold on the slide
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);
  const [confirmForget, setConfirmForget] = useState(false);
  // The group quiz lives on shared links (a Pro feature), for the friends who open them.
  const hasQuiz = useMemo(
    () => readOnly && !!hostedId && buildQuiz(deck).length >= 3,
    [readOnly, hostedId, deck]
  );
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizBest, setQuizBest] = useState<number | null>(null);
  const quizTotal = useMemo(() => (hasQuiz ? buildQuiz(deck).length : 0), [hasQuiz, deck]);
  useEffect(() => {
    if (hasQuiz) setQuizBest(loadBestScore(deck.meta.id));
  }, [hasQuiz, deck.meta.id]);
  const [reading, setReading] = useState(false); // a slide has something open to read
  // The slide on screen trails slideIdx by the first half of the stripe wipe, so the swap
  // happens while the stripes cover the stage.
  const [shownIdx, setShownIdx] = useState(0);
  const [wipe, setWipe] = useState<{ phase: WipePhase; dir: 1 | -1; run: number } | null>(null);

  const router = useRouter();
  const synthRef = useRef<RecapSynth | null>(null);
  const fingerprint = useMemo(() => chatFingerprint(deck.telemetry), [deck.telemetry]);
  // The AI roast can add a slide, so the list follows the deck.
  const slides = useMemo(() => storySlides(deck), [deck]);
  const totalSlides = slides.length;
  const duration = SLIDE_DURATIONS[slides[Math.min(slideIdx, totalSlides - 1)]];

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
    const synth = new RecapSynth();
    synthRef.current = synth;
    // Music is on by default, unless this visitor turned it off before.
    let musicOff = false;
    try {
      musicOff = localStorage.getItem(MUSIC_OFF_KEY) === '1';
    } catch {}
    if (!musicOff) {
      synth.start();
      setIsAudioOn(synth.isPlaying);
    }
    return () => {
      synth.dispose();
    };
  }, []);

  const toggleAudio = () => {
    if (!synthRef.current) return;
    const playing = synthRef.current.toggle();
    setIsAudioOn(playing);
    try {
      if (playing) localStorage.removeItem(MUSIC_OFF_KEY);
      else localStorage.setItem(MUSIC_OFF_KEY, '1');
    } catch {}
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

  // Dark/light is chosen while watching, not after: it applies to every slide at once.
  const isLight = deck.meta.theme === 'poster';
  const toggleTheme = () =>
    setDeck((prev) => ({
      ...prev,
      meta: { ...prev.meta, theme: prev.meta.theme === 'poster' ? 'poster-dark' : 'poster' },
    }));

  const forgetChat = () => {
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

  // Auto-advance. Pausing (button, hold, editing) keeps the time left on the slide
  // instead of restarting it, so it stays in step with the progress bar animation.
  const running =
    !isPaused && !held && !reading && !showFinale && !editing && !confirmForget && !quizOpen;
  const playback = useMemo(
    () => ({ paused: isPaused, togglePause: () => setIsPaused((p) => !p), setReading }),
    [isPaused]
  );
  const remainingRef = useRef(duration);
  useEffect(() => {
    remainingRef.current = duration; // new slide: full duration
  }, [slideIdx, duration, showFinale]);
  useEffect(() => {
    if (!running) return;
    const startedAt = performance.now();
    const timer = setTimeout(goNext, remainingRef.current);
    return () => {
      clearTimeout(timer);
      remainingRef.current = Math.max(0, remainingRef.current - (performance.now() - startedAt));
    };
  }, [running, slideIdx, goNext]);

  useEffect(() => {
    if (slideIdx === shownIdx) {
      // Back where we started before the swap (e.g. next then straight back): just clear.
      setWipe((w) => (w?.phase === 'in' ? { ...w, phase: 'out' } : w));
      const done = setTimeout(() => setWipe(null), WIPE_OUT_MS);
      return () => clearTimeout(done);
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShownIdx(slideIdx);
      return;
    }
    const dir = slideIdx > shownIdx ? 1 : -1;
    // Tapping again while the stripes are still closing keeps them closing, not restarting.
    setWipe((w) => (w?.phase === 'in' ? w : { phase: 'in', dir, run: (w?.run ?? 0) + 1 }));
    const swap = setTimeout(() => {
      setShownIdx(slideIdx);
      setWipe((w) => w && { ...w, phase: 'out' });
    }, WIPE_IN_MS);
    const done = setTimeout(() => setWipe(null), WIPE_IN_MS + WIPE_OUT_MS);
    return () => {
      clearTimeout(swap);
      clearTimeout(done);
    };
    // shownIdx is read, not tracked: only a new target slide starts a wipe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideIdx]);

  // Keyboard navigation (not while typing in the edit fields)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      // A dialog (the quiz) is open on top: space should press its buttons, not pause.
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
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
    <div
      className={
        showFinale ? 'flex min-h-screen flex-col' : 'flex h-[100svh] flex-col overflow-hidden'
      }
    >
      {/* Studio Top Bar */}
      <header className="border-b border-cream/10 bg-ink/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 transition-opacity hover:opacity-80"
          >
            <ArrowLeft className="h-4 w-4 text-cream/60" />
            <Logo size="sm" />
          </Link>

          <div className="flex items-center gap-2">
            {!readOnly && !isDemo && (
              <button
                type="button"
                onClick={() => setConfirmForget(true)}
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
              onClick={toggleTheme}
              aria-label={isLight ? 'Switch to dark slides' : 'Switch to light slides'}
              title={isLight ? 'Dark slides' : 'Light slides'}
              className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 px-3 py-1.5 text-xs font-bold text-cream/70 hover:bg-cream/10"
            >
              {isLight ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isLight ? 'Dark' : 'Light'}</span>
            </button>
            <button
              type="button"
              onClick={toggleAudio}
              aria-label={isAudioOn ? 'Turn music off' : 'Turn music on'}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                isAudioOn
                  ? 'border-acid bg-acid/15 text-acid'
                  : 'border-cream/20 text-cream/70 hover:bg-cream/10'
              }`}
            >
              {isAudioOn ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{isAudioOn ? 'Music on' : 'Music off'}</span>
            </button>

            {hasQuiz && (
              <button
                type="button"
                onClick={() => setQuizOpen(true)}
                aria-label="Take the group quiz"
                className="inline-flex items-center gap-1 rounded-full border border-acid/50 bg-acid/10 px-3 py-1.5 text-xs font-bold text-acid hover:bg-acid/20"
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Quiz</span>
              </button>
            )}
            {showFinale ? (
              <button
                type="button"
                onClick={replay}
                aria-label="Replay the story"
                className="inline-flex items-center gap-1 rounded-full border border-cream/20 px-3 py-1.5 text-xs font-bold text-cream/70 hover:bg-cream/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Replay</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowFinale(true)}
                aria-label="Skip to the share screen"
                className="inline-flex items-center gap-1 rounded-full border border-cream/20 px-3 py-1.5 text-xs font-bold text-cream/70 hover:bg-cream/10"
              >
                <FastForward className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Skip to share</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Stage */}
      <main
        className={`mx-auto flex w-full max-w-6xl flex-1 flex-col items-center px-4 sm:px-6 ${
          showFinale ? 'justify-center py-6' : 'min-h-0 py-3'
        }`}
      >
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
              quiz={
                hasQuiz
                  ? { total: quizTotal, best: quizBest, onOpen: () => setQuizOpen(true) }
                  : undefined
              }
            />
          </div>
        ) : (
          <div className="flex h-full w-full max-w-[460px] flex-col gap-3">
            {/* Segmented progress: past slides full, the current one fills over its duration */}
            <div
              className="grid shrink-0 gap-1.5"
              style={{ gridTemplateColumns: `repeat(${totalSlides}, minmax(0, 1fr))` }}
            >
              {slides.map((id, idx) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className="h-1.5 overflow-hidden rounded-full bg-cream/15"
                >
                  {idx < slideIdx && <div className="h-full w-full bg-acid" />}
                  {idx === slideIdx && (
                    <div
                      key={`${slideIdx}-${duration}`}
                      className="h-full bg-acid"
                      style={{
                        animation: `story-progress ${duration}ms linear forwards`,
                        animationPlayState: running ? 'running' : 'paused',
                      }}
                    />
                  )}
                </button>
              ))}
            </div>

            {/* The slide: tap / swipe / hold like a story */}
            <StoryStage onPrev={goPrev} onNext={goNext} onHoldChange={setHeld}>
              <div className="anim-live relative h-full w-full">
                <AnimateNumbersContext.Provider value>
                  <PlaybackContext.Provider value={playback}>
                    {/* Keyed so every slide mounts fresh and its entrances replay. */}
                    <StorySlide key={shownIdx} deck={deck} slideIndex={shownIdx} />
                  </PlaybackContext.Provider>
                </AnimateNumbersContext.Provider>
                {wipe && <SlideWipe phase={wipe.phase} dir={wipe.dir} run={wipe.run} />}
              </div>
            </StoryStage>

            <p
              className={`shrink-0 text-center text-[10px] font-bold text-cream/45 transition-opacity duration-500 ${
                slideIdx === 0 ? 'opacity-100' : 'opacity-0'
              }`}
              aria-hidden={slideIdx !== 0}
            >
              Tap right for next · left to go back · hold or ⏸ to pause
            </p>

            {/* Playback Controls */}
            {/* On phones the gestures replace these buttons, giving the slide the space back. */}
            <div className="hidden shrink-0 items-center justify-between rounded-full border border-cream/10 bg-navy px-2 py-2 sm:flex">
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
                  {running ? `${slideIdx + 1} / ${totalSlides}` : 'Paused'}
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
              <div className="flex shrink-0 flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-cream/50 hover:text-cream"
                >
                  <Pencil className="h-3 w-3" />
                  {editing ? 'Done editing' : 'Edit names & tagline'}
                </button>
                {editing && (
                  <div className="w-full space-y-2 rounded-3xl border border-cream/10 bg-navy p-4">
                    {/* A one-to-one chat is titled with the two names, set in the editor below. */}
                    {!isDuoDeck(deck) && (
                      <input
                        type="text"
                        value={deck.meta.groupName}
                        onChange={(e) =>
                          setDeck((prev) => ({
                            ...prev,
                            meta: { ...prev.meta, groupName: e.target.value },
                          }))
                        }
                        aria-label="Group name"
                        placeholder="Group name"
                        className="w-full rounded-full border border-cream/15 bg-ink px-4 py-2 text-xs text-cream outline-none focus:border-acid"
                      />
                    )}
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
                    <PeopleEditor
                      deck={deck}
                      slices={slices}
                      onApply={(d, s) => {
                        setDeck(d);
                        setSlices(s);
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
      {showFinale && <SiteFooter />}

      {quizOpen && hostedId && (
        <QuizDialog
          deck={deck}
          shareUrl={`${window.location.origin}/w/${hostedId}`}
          onClose={(best) => {
            setQuizOpen(false);
            setQuizBest(best);
          }}
        />
      )}

      <ConfirmDialog
        open={confirmForget}
        title="Forget this chat?"
        body="This removes the story and its message sample from this device. Your Pro Pass stays, and you can upload the chat again any time."
        confirmLabel="Forget chat"
        danger
        onConfirm={forgetChat}
        onCancel={() => setConfirmForget(false)}
      />
    </div>
  );
}
