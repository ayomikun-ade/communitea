'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Check, Copy, Download, RotateCcw, Send, Trophy } from '@/components/ui/icons';
import { C, Starburst, TapeBand } from '@/components/poster/motifs';
import type { DeckJSON } from '@/lib/schema/deck';
import { buildQuiz, scoreTitle } from '@/lib/quiz/generate';
import { stripEmoji } from '@/lib/text/emoji';
import { deckTitle, isDuoDeck } from '@/lib/deck/kind';
import { SITE } from '@/lib/site';

const bestKey = (id: string) => `communitea:quiz:${id}`;
const NAME_KEY = 'communitea:quiz-name';

function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeLocal(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode: just not remembered */
  }
}

export function loadBestScore(deckId: string): number | null {
  const v = readLocal(bestKey(deckId));
  return v === null ? null : Number(v);
}

type Stage = 'intro' | 'play' | 'done';

interface QuizDialogProps {
  deck: DeckJSON;
  /** The link friends should open to play, used when sending a score. */
  shareUrl: string;
  onClose: (best: number | null) => void;
}

/** "How well do you know the group?" A Pro share-link extra, played one question at a time. */
export function QuizDialog({ deck, shareUrl, onClose }: QuizDialogProps) {
  const questions = useMemo(() => buildQuiz(deck), [deck]);
  const groupName = stripEmoji(deckTitle(deck)) || 'the group';
  // Where the score goes: "the group", or "the chat" for a one-to-one chat.
  const duo = isDuoDeck(deck);
  const where = duo ? 'the chat' : 'the group';
  const [stage, setStage] = useState<Stage>('intro');
  const [name, setName] = useState('');
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [best, setBest] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    setBest(loadBestScore(deck.meta.id));
    setName(readLocal(NAME_KEY) ?? '');
  }, [deck.meta.id]);

  useEffect(() => {
    if (stage !== 'intro') headingRef.current?.focus();
  }, [idx, stage, mounted]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(best);
    };
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, best]);

  const q = questions[idx];
  const total = questions.length;
  const score = results.filter(Boolean).length;
  const player = name.trim();

  function start() {
    if (!player) return;
    writeLocal(NAME_KEY, player);
    setIdx(0);
    setPicked(null);
    setResults([]);
    setNotice(null);
    setStage('play');
  }

  function pick(i: number) {
    if (picked !== null) return;
    setPicked(i);
    setResults((r) => [...r, i === q.answer]);
  }

  function next() {
    if (idx < total - 1) {
      setIdx(idx + 1);
      setPicked(null);
      return;
    }
    const nextBest = Math.max(best ?? 0, score);
    writeLocal(bestKey(deck.meta.id), String(nextBest));
    setBest(nextBest);
    setStage('done');
  }

  const shareText = `${player} scored ${score}/${total} on ${quizOf(groupName)}. ${duo ? 'Think you know us better?' : 'Think you know the group better?'} ${shareUrl}`;
  const fileName = `${groupName}-quiz-${player}`.replace(/[^\w-]+/g, '-').toLowerCase();

  async function cardPng(): Promise<string | null> {
    if (!cardRef.current) return null;
    const { toPng } = await import('html-to-image');
    const rect = cardRef.current.getBoundingClientRect();
    return toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio: Math.max(1, 1080 / Math.max(1, rect.width)),
      width: rect.width,
      height: rect.height,
    });
  }

  async function saveImage() {
    setBusy(true);
    try {
      const url = await cardPng();
      if (!url) return;
      const a = document.createElement('a');
      a.download = `${fileName}.png`;
      a.href = url;
      a.click();
      setNotice(`Image saved. Post it in ${where}.`);
    } catch {
      setNotice('Couldn’t make the image. Try again, or copy the text instead.');
    } finally {
      setBusy(false);
    }
  }

  async function copyText(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(shareText);
      return true;
    } catch {
      return false;
    }
  }

  async function sendToGroup() {
    setBusy(true);
    setNotice(null);
    try {
      // Phones: the share sheet, with the score card attached when the browser allows it.
      const touch = window.matchMedia('(pointer: coarse)').matches;
      if (touch && navigator.share) {
        try {
          const url = await cardPng();
          const blob = url ? await (await fetch(url)).blob() : null;
          const file = blob && new File([blob], `${fileName}.png`, { type: 'image/png' });
          const data: ShareData =
            file && navigator.canShare?.({ files: [file] })
              ? { files: [file], text: shareText }
              : { text: shareText };
          await navigator.share(data);
          return;
        } catch (err) {
          if ((err as Error)?.name === 'AbortError') return;
          // Fall through to the WhatsApp link.
        }
      }
      // Computers (and phones without a share sheet): copy, then open WhatsApp.
      const copied = await copyText();
      // No 'noopener' feature string: with it, window.open always returns null, so we
      // couldn't tell whether the tab opened. Cut the link back to us by hand instead.
      const win = window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank');
      if (win) win.opener = null;
      setNotice(
        copied
          ? win
            ? `Copied your score. WhatsApp opened in a new tab: pick ${where} and send.`
            : `Copied your score. Paste it in ${where}.`
          : `WhatsApp opened in a new tab: pick ${where} and send.`
      );
    } finally {
      setBusy(false);
    }
  }

  if (!mounted || total === 0) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-title"
      className="anim-live fixed inset-0 z-60 flex flex-col bg-navy text-cream"
    >
      <div className="mx-auto flex w-full max-w-xl items-center gap-3 px-5 pt-6">
        <div className="flex flex-1 gap-1" aria-hidden>
          {stage === 'play' &&
            questions.map((x, i) => (
              <span
                key={x.id}
                className={`h-1 flex-1 rounded-full ${
                  i < idx || (i === idx && picked !== null) ? 'bg-acid' : 'bg-cream/15'
                }`}
              />
            ))}
        </div>
        <button
          type="button"
          onClick={() => onClose(best)}
          className="rounded-full px-3 py-1.5 text-xs font-bold text-cream/60 hover:text-cream"
        >
          Close
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col overflow-y-auto px-5 pt-4 pb-8">
        {stage === 'intro' && (
          <form
            key="intro"
            onSubmit={(e) => {
              e.preventDefault();
              start();
            }}
            className="flex flex-1 flex-col"
          >
            <p className="text-[11px] font-black tracking-[0.2em] text-peri uppercase">
              {duo ? 'The quiz' : 'The group quiz'}
            </p>
            <h2
              id="quiz-title"
              data-anim="rise"
              className="font-poster mt-2 text-4xl leading-[0.95] sm:text-5xl"
            >
              How well do you know <span className="text-acid">{groupName}</span>?
            </h2>
            <p
              data-anim="fade"
              style={{ animationDelay: '120ms' }}
              className="mt-3 text-sm text-cream/70"
            >
              {total} questions about the chat. At the end you get a score card to send to {where}.
            </p>
            {best !== null && (
              <p className="mt-2 text-sm font-semibold text-peri">
                Your best so far: {best}/{total}
              </p>
            )}
            <label
              htmlFor="quiz-name"
              data-anim="rise"
              style={{ animationDelay: '180ms' }}
              className="mt-8 text-xs font-black tracking-wider text-cream/60 uppercase"
            >
              Your name
            </label>
            <input
              id="quiz-name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={24}
              autoComplete="given-name"
              placeholder={duo ? 'What do they call you?' : 'What does the group call you?'}
              className="mt-2 w-full rounded-2xl border border-cream/15 bg-ink px-4 py-3.5 text-lg font-bold text-cream outline-none placeholder:font-semibold placeholder:text-cream/30 focus:border-acid"
            />
            <button
              type="submit"
              disabled={!player}
              className="mt-4 inline-flex items-center justify-center gap-2 self-start rounded-full bg-acid px-7 py-3.5 text-sm font-black text-ink transition hover:brightness-110 disabled:opacity-40"
            >
              Start the quiz
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {stage === 'play' && (
          <div key={q.id} className="flex flex-1 flex-col">
            <p className="text-[11px] font-black tracking-[0.2em] text-peri uppercase">
              Question {idx + 1} of {total}
            </p>
            <h2
              id="quiz-title"
              ref={headingRef}
              tabIndex={-1}
              data-anim="rise"
              className="font-poster mt-2 text-3xl leading-tight outline-none sm:text-4xl"
            >
              {q.prompt}
            </h2>
            {q.quote && (
              <blockquote
                data-anim="pop"
                style={{ animationDelay: '80ms' }}
                className="mt-4 rounded-3xl rounded-bl-md bg-cream px-5 py-4 text-lg font-semibold leading-snug text-ink"
              >
                &ldquo;{q.quote}&rdquo;
              </blockquote>
            )}

            <ul className="mt-6 space-y-2">
              {q.options.map((opt, i) => {
                const answered = picked !== null;
                const right = answered && i === q.answer;
                const wrong = answered && i === picked && i !== q.answer;
                return (
                  <li key={opt} data-anim="rise" style={{ animationDelay: `${140 + i * 60}ms` }}>
                    <button
                      type="button"
                      onClick={() => pick(i)}
                      disabled={answered}
                      aria-pressed={picked === i}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-base font-bold transition ${
                        right
                          ? 'border-acid bg-acid text-ink'
                          : wrong
                            ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                            : answered
                              ? 'border-cream/10 text-cream/40'
                              : 'border-cream/15 bg-ink/40 hover:border-acid/60 hover:bg-ink'
                      }`}
                    >
                      <span>{opt}</span>
                      {right && <Check className="h-5 w-5 shrink-0" />}
                    </button>
                  </li>
                );
              })}
            </ul>

            {picked !== null && (
              <div data-anim="rise" className="mt-5" aria-live="polite">
                <p className="text-sm font-black text-cream">
                  {picked === q.answer ? 'Correct!' : 'Not quite.'}
                </p>
                <p className="mt-1 text-sm text-cream/70">{q.reveal}</p>
                <button
                  type="button"
                  onClick={next}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-acid px-6 py-3 text-sm font-black text-ink transition hover:brightness-110"
                >
                  {idx < total - 1 ? 'Next question' : 'See my score'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {stage === 'done' && (
          <div key="done" className="flex flex-1 flex-col items-center">
            <h2 id="quiz-title" ref={headingRef} tabIndex={-1} className="sr-only">
              {player} scored {score} out of {total}. {scoreTitle(score, total)}
            </h2>
            <div data-anim="pop" className="w-full max-w-105">
              <ScoreCard
                ref={cardRef}
                groupName={groupName}
                player={player}
                score={score}
                total={total}
                results={results}
              />
            </div>
            {best !== null && best > score && (
              <p className="mt-3 text-sm text-cream/60">
                Your best on this device: {best}/{total}
              </p>
            )}

            <div className="mt-5 grid w-full max-w-105 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void sendToGroup()}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-acid px-6 py-3.5 text-sm font-black text-ink transition hover:brightness-110 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                Send my score to {where}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void saveImage()}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-cream/20 px-4 py-3 text-sm font-bold text-cream/85 hover:bg-cream/10 disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  Save image
                </button>
                <button
                  type="button"
                  onClick={async () =>
                    setNotice(
                      (await copyText())
                        ? `Copied. Paste it in ${where}.`
                        : 'Couldn’t copy. Try Save image instead.'
                    )
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-cream/20 px-4 py-3 text-sm font-bold text-cream/85 hover:bg-cream/10"
                >
                  <Copy className="h-4 w-4" />
                  Copy text
                </button>
              </div>
              {notice && (
                <p role="status" className="px-1 pt-1 text-center text-xs font-semibold text-acid">
                  {notice}
                </p>
              )}
              <div className="mt-2 flex items-center justify-center gap-5 text-sm font-bold text-cream/60">
                <button
                  type="button"
                  onClick={start}
                  className="inline-flex items-center gap-1.5 hover:text-cream"
                >
                  <RotateCcw className="h-4 w-4" />
                  Play again
                </button>
                <button type="button" onClick={() => onClose(best)} className="hover:text-cream">
                  Back to the story
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

/** "the Squad quiz", and "the BACKCHANNEL quiz" rather than "the THE BACKCHANNEL quiz". */
function quizOf(groupName: string): string {
  return `the ${groupName.replace(/^the\s+/i, '')} quiz`;
}

/**
 * Font size (in container width units) that fits the longest word of `text` into `width`.
 * The poster face runs about 0.85em per capital, with a little room to spare.
 */
function fitSize(text: string, width: number, max: number, min: number): number {
  const longest = Math.max(1, ...text.split(/\s+/).map((w) => w.length));
  return Math.max(min, Math.min(max, width / (longest * 0.85)));
}

/** The shareable result, drawn like a story poster. Square, so it exports at 1080×1080. */
function ScoreCard({
  ref,
  groupName,
  player,
  score,
  total,
  results,
}: {
  ref: React.Ref<HTMLDivElement>;
  groupName: string;
  player: string;
  score: number;
  total: number;
  results: boolean[];
}) {
  const cq = (n: number): CSSProperties => ({ fontSize: `${n}cqw` });
  return (
    <div
      ref={ref}
      className="relative aspect-square w-full overflow-hidden rounded-[28px]"
      style={{ background: C.cobalt, color: C.cream, containerType: 'inline-size' }}
    >
      <TapeBand
        text={`${groupName} quiz •`}
        bg={C.green}
        fg={C.ink}
        rotate={-6}
        top="50%"
        fontSize="4cqw"
      />
      <TapeBand
        text={`${scoreTitle(score, total)} •`}
        bg={C.cream}
        fg={C.cobalt}
        rotate={4}
        top="61%"
        fontSize="3.2cqw"
      />

      <Starburst
        fill={C.green}
        className="top-[6%] right-[5%] aspect-square w-[36%]"
        anim="pop"
        delay={200}
      >
        <span className="font-poster leading-none" style={{ ...cq(12), color: C.ink }}>
          {score}
          <span style={{ ...cq(6.5), opacity: 0.55 }}>/{total}</span>
        </span>
        <span
          className="mt-[0.8cqw] font-black uppercase"
          style={{ ...cq(2.2), color: C.ink, letterSpacing: '0.14em' }}
        >
          right
        </span>
      </Starburst>

      {/* Top: who and which group. Kept left of the starburst. */}
      <div className="absolute top-[7%] left-[7%] w-[52%]">
        <p
          className="flex items-center gap-[1.4cqw] font-black uppercase"
          style={{ ...cq(2.6), color: C.peri, letterSpacing: '0.2em' }}
        >
          <Trophy className="h-[3cqw] w-[3cqw]" />
          Quiz result
        </p>
        <p
          className="font-poster mt-[2.4cqw] uppercase leading-[0.92]"
          style={cq(fitSize(player, 52, 11, 5))}
        >
          {player}
        </p>
        <p className="mt-[2cqw] font-bold leading-snug" style={{ ...cq(3.4), opacity: 0.85 }}>
          took {quizOf(groupName)}
        </p>
      </div>

      {/* Bottom: the answer trail and sign-off. */}
      <div className="absolute right-[7%] bottom-[6%] left-[7%]">
        <div className="flex gap-[1.6cqw]" aria-hidden>
          {results.map((ok, i) => (
            <span
              key={i}
              className="flex aspect-square items-center justify-center rounded-[1.6cqw] font-black"
              style={{
                width: '6.2cqw',
                ...cq(3.6),
                background: ok ? C.green : 'transparent',
                color: ok ? C.ink : C.cream,
                border: ok ? 'none' : `0.45cqw solid ${C.cream}66`,
              }}
            >
              {ok ? <Check className="h-[3.6cqw] w-[3.6cqw]" strokeWidth={3} /> : '×'}
            </span>
          ))}
        </div>
        <div className="mt-[3.5cqw] flex items-end justify-between gap-[3cqw]">
          <p className="font-black leading-tight" style={cq(3.4)}>
            Think you can beat that?
          </p>
          <p className="font-poster shrink-0" style={cq(3.8)}>
            {SITE.name}
          </p>
        </div>
      </div>
    </div>
  );
}
