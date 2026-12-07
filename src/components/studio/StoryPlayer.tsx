'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CommuniTeaSynth } from '@/lib/audio/synth';
import { generateDeterministicNarrative } from '@/lib/narrative/deterministic';
import type { DeckJSON, HighSignalSlices, RoastLevel } from '@/lib/schema/deck';
import { NeobrutalistSlide, TOTAL_STORY_SLIDES } from './NeobrutalistSlides';
import { ShareStudio } from './ShareStudio';

interface StoryPlayerProps {
  initialDeck: DeckJSON;
  slices?: HighSignalSlices;
  hostedId?: string;
  initialProUnlocked?: boolean;
  readOnly?: boolean;
}

const SLIDE_DURATION_MS = 6500;

export function StoryPlayer({
  initialDeck,
  slices,
  hostedId,
  initialProUnlocked = false,
  readOnly = false,
}: StoryPlayerProps) {
  const [deck, setDeck] = useState<DeckJSON>(initialDeck);
  const [proUnlocked, setProUnlocked] = useState<boolean>(initialProUnlocked);
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isAudioOn, setIsAudioOn] = useState(false);
  const [showFinale, setShowFinale] = useState(false);

  const synthRef = useRef<CommuniTeaSynth | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('reference') ?? params.get('checkout_ref') ?? params.get('trxref');
    if (!ref) return;

    void fetch('/api/checkout/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: ref, deckId: hostedId }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { verified?: boolean } | null) => {
        if (data?.verified) {
          setProUnlocked(true);
          setShowFinale(true);
        }
      })
      .catch(() => {});
  }, [hostedId]);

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
      if (prev >= TOTAL_STORY_SLIDES - 1) {
        setShowFinale(true);
        return prev;
      }
      return prev + 1;
    });
  }, []);

  const goPrev = useCallback(() => {
    if (showFinale) {
      setShowFinale(false);
      return;
    }
    setSlideIdx((prev) => Math.max(0, prev - 1));
  }, [showFinale]);

  // Auto-advance timer
  useEffect(() => {
    if (isPaused || showFinale) return;
    const timer = setTimeout(goNext, SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [slideIdx, isPaused, showFinale, goNext]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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

  const handleChangeRoastLevel = (roastLevel: RoastLevel) => {
    const fallbackSlices: HighSignalSlices = slices ?? {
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

    const nextNarrative = generateDeterministicNarrative({
      groupName: deck.meta.groupName,
      telemetry: deck.telemetry,
      leaderboard: deck.leaderboard,
      duos: deck.duos,
      lexicon: deck.lexicon,
      slices: fallbackSlices,
      roastLevel,
    });

    setDeck((prev) => ({
      ...prev,
      meta: { ...prev.meta, roastLevel },
      narrative: {
        ...nextNarrative,
        quotes: prev.narrative.quotes.length > 0 ? prev.narrative.quotes : nextNarrative.quotes,
      },
    }));
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Studio Top Bar */}
      <header className="border-b border-white/10 bg-[#09090B]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to CommuniTea</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleAudio}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isAudioOn
                  ? 'border-[#25D366]/50 bg-[#25D366]/15 text-[#25D366]'
                  : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
              }`}
            >
              {isAudioOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{isAudioOn ? 'Synth On' : 'Synth Muted'}</span>
            </button>

            {!showFinale && (
              <button
                type="button"
                onClick={() => setShowFinale(true)}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-white/10"
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>Skip to Finale</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Stage */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-6 sm:px-6">
        {showFinale ? (
          <ShareStudio
            deck={deck}
            slices={slices}
            hostedId={hostedId}
            readOnly={readOnly}
            proUnlocked={proUnlocked}
            onUpdateDeck={setDeck}
            onChangeRoastLevel={handleChangeRoastLevel}
            onUnlockPro={() => setProUnlocked(true)}
            onReplay={() => {
              setShowFinale(false);
              setSlideIdx(0);
              setIsPaused(false);
            }}
          />
        ) : (
          <div className="flex w-full max-w-[500px] flex-col gap-3">
            {/* Segmented Story Progress Bars */}
            <div className="grid grid-cols-10 gap-1.5">
              {Array.from({ length: TOTAL_STORY_SLIDES }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className="h-1.5 overflow-hidden rounded-full bg-white/15"
                >
                  <div
                    className={`h-full transition-all duration-300 ${
                      idx <= slideIdx ? 'w-full bg-[#25D366]' : 'w-0'
                    }`}
                  />
                </button>
              ))}
            </div>

            {/* Story Card */}
            <div className="relative h-[580px] sm:h-[620px] w-full">
              <NeobrutalistSlide deck={deck} slideIndex={slideIdx} />
            </div>

            {/* Playback Controls */}
            <div className="glass-panel flex items-center justify-between rounded-2xl px-4 py-2.5">
              <button
                type="button"
                onClick={goPrev}
                disabled={slideIdx === 0}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? 'Resume' : 'Pause'}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                >
                  {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
                <span className="font-mono-code text-xs text-zinc-400">
                  {slideIdx + 1} / {TOTAL_STORY_SLIDES}
                </span>
              </div>

              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-1 rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-[#22c55e]"
              >
                {slideIdx === TOTAL_STORY_SLIDES - 1 ? 'Finale' : 'Next'}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
