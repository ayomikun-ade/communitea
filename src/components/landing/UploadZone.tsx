'use client';

import { useState, useRef, type DragEvent, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ChevronDown, Lock, Upload } from '@/components/ui/icons';
import { buildDeckFromWhatsAppText, type BuildDeckResult } from '@/lib/pipeline/build-deck';
import type { DateOrder } from '@/lib/parsers/types';
import type { RoastLevel } from '@/lib/schema/deck';
import { saveActiveDeck } from '@/lib/store/deck-session';
import { ChatFileError, readChatFile, type ChatFile } from '@/lib/parsers/chat-file';
import {
  RewindLoader,
  BUBBLES_MS,
  pickBubbles,
  READY_MS,
  type LoaderPhase,
  type Bubble,
} from './RewindLoader';
import { WhosWho } from './WhosWho';
import type { NameMap } from '@/lib/people/names';
import type { Period } from '@/lib/pipeline/period';

/** Shortest time the rewind loader stays up, so a fast parse doesn't just flash it. */
const MIN_LOADER_MS = 900;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** How the story talks about the group. Stored as the existing roast levels. */
const TONE_OPTIONS: { value: RoastLevel; label: string; hint: string }[] = [
  { value: 'wholesome', label: 'Sweet', hint: 'Warm and celebratory.' },
  { value: 'unhinged', label: 'Banter', hint: 'Playful teasing, like the group chat itself.' },
  { value: 'chaos', label: 'Savage', hint: 'No mercy (but never cruel).' },
];

export function UploadZone() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [roastLevel, setRoastLevel] = useState<RoastLevel>('unhinged');
  const [stripPii, setStripPii] = useState(true);
  const [aliasNames, setAliasNames] = useState(false);

  const [status, setStatus] = useState<'idle' | 'parsing' | 'analyzing' | 'crafting' | 'error'>(
    'idle'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [loader, setLoader] = useState<LoaderPhase | null>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const loaderStartRef = useRef(0);

  /** Wind a few of the chat's messages onto the tape, then open the story. */
  const finish = async (result: BuildDeckResult) => {
    // The people list (original names, phone numbers) is only for Who's who: not stored.
    saveActiveDeck({ deck: result.deck, parseMeta: result.parseMeta, slices: result.slices });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      router.push('/studio');
      return;
    }
    if (!loaderStartRef.current) loaderStartRef.current = performance.now();
    setLoader('rewinding');
    await sleep(Math.max(0, MIN_LOADER_MS - (performance.now() - loaderStartRef.current)));
    const picked = pickBubbles(result.slices.stratifiedSamples);
    if (picked.length > 0) {
      setBubbles(picked);
      setLoader('bubbles');
      await sleep(BUBBLES_MS);
    }
    setLoader('ready');
    await sleep(READY_MS);
    router.push('/studio');
  };

  // If date order was ambiguous, let user confirm or continue immediately
  const [pendingAmbiguous, setPendingAmbiguous] = useState<{
    text: string;
    fileName: string;
    result: BuildDeckResult;
  } | null>(null);

  // "Who's who": names are fixed after the first read, then the chat is read again with
  // them, so every count and the AI story use the right names.
  const [whosWho, setWhosWho] = useState<{
    text: string;
    fileName: string;
    dateOrder: DateOrder;
    result: BuildDeckResult;
  } | null>(null);

  const askWhosWho = (pending: NonNullable<typeof whosWho>) => {
    setLoader(null);
    loaderStartRef.current = 0;
    setStatus('idle');
    setWhosWho(pending);
  };

  const runPipeline = async (
    text: string,
    fileName: string,
    overrideDateOrder: DateOrder = 'auto',
    names?: NameMap,
    period?: Period,
    kind?: 'group' | 'duo'
  ) => {
    setErrorMsg(null);
    setStatus('parsing');
    loaderStartRef.current = performance.now();
    setLoader('rewinding');

    const runOnMainThread = (): Promise<BuildDeckResult> =>
      Promise.resolve(
        buildDeckFromWhatsAppText(
          {
            text,
            fileName,
            dateOrder: overrideDateOrder,
            roastLevel,
            privacy: { aliasNames, stripPii },
            names,
            period,
            kind,
          },
          (stage) => setStatus(stage)
        )
      );

    let result: BuildDeckResult;
    try {
      if (typeof Worker !== 'undefined') {
        result = await new Promise<BuildDeckResult>((resolve, reject) => {
          const worker = new Worker(new URL('../../lib/parsers/worker.ts', import.meta.url), {
            type: 'module',
          });
          worker.onmessage = (e: MessageEvent) => {
            if (e.data.type === 'progress') {
              setStatus(e.data.stage);
            } else if (e.data.type === 'done') {
              worker.terminate();
              resolve(e.data.result as BuildDeckResult);
            } else if (e.data.type === 'error') {
              worker.terminate();
              reject(new Error(e.data.message));
            }
          };
          worker.onerror = () => {
            worker.terminate();
            // Fallback to main thread if worker fails to load
            runOnMainThread().then(resolve).catch(reject);
          };
          worker.postMessage({
            text,
            fileName,
            dateOrder: overrideDateOrder,
            roastLevel,
            privacy: { aliasNames, stripPii },
            names,
            period,
            kind,
          });
        });
      } else {
        result = await runOnMainThread();
      }

      if (result.deck.telemetry.totalMessages === 0) {
        setLoader(null);
        setStatus('error');
        setErrorMsg(
          'No WhatsApp messages were detected in this file. Export the chat again and choose "Without Media".'
        );
        return;
      }

      // Second read (names or period chosen): straight to the story.
      if (names) {
        await finish(result);
        return;
      }

      if (result.parseMeta.dateOrderAmbiguous && overrideDateOrder === 'auto') {
        setLoader(null);
        loaderStartRef.current = 0;
        setStatus('idle');
        setPendingAmbiguous({ text, fileName, result });
        return;
      }

      askWhosWho({ text, fileName, dateOrder: overrideDateOrder, result });
    } catch (err) {
      setLoader(null);
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong while parsing.');
    }
  };

  const handleFile = async (file: File) => {
    let chat: ChatFile;
    try {
      chat = await readChatFile(file);
    } catch (err) {
      setStatus('error');
      setErrorMsg(
        err instanceof ChatFileError ? err.message : "That file couldn't be read. Please try again."
      );
      return;
    }
    await runPipeline(chat.text, chat.fileName);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
  };

  const statusLabel =
    status === 'parsing'
      ? 'Reading the chat…'
      : status === 'analyzing'
        ? 'Counting everything…'
        : status === 'crafting'
          ? 'Writing your story…'
          : null;

  const tone = TONE_OPTIONS.find((t) => t.value === roastLevel) ?? TONE_OPTIONS[1];
  const busy = statusLabel !== null;

  return (
    <div>
      {/* Drop area: poster colours, but unmistakably a place to drop a file */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => !busy && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label="Upload your WhatsApp chat export"
        aria-busy={busy}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !busy) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`group cursor-pointer rounded-3xl p-3 text-ink shadow-[6px_6px_0_0_#2B3BFF] outline-none transition-all focus-visible:ring-4 focus-visible:ring-acid/60 ${
          isDragging ? 'bg-acid' : 'bg-cream'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".txt,.zip,text/plain,application/zip"
          onChange={onFileChange}
          className="hidden"
        />

        <div
          className={`flex flex-col items-center rounded-2xl border-[2.5px] border-dashed px-5 py-8 text-center transition-colors sm:py-10 ${
            isDragging ? 'border-ink bg-cream/30' : 'border-ink/30 group-hover:border-cobalt'
          }`}
        >
          {busy ? (
            <>
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-ink/15 border-t-cobalt" />
              <p className="font-poster mt-4 text-xl">{statusLabel}</p>
              <p className="mt-1 text-xs font-semibold text-ink/60">
                On your device. Nothing is uploaded.
              </p>
            </>
          ) : (
            <>
              <span
                className={`flex h-14 w-14 -rotate-6 items-center justify-center rounded-2xl transition-transform group-hover:-translate-y-0.5 ${
                  isDragging ? 'bg-ink text-acid' : 'bg-cobalt text-cream'
                }`}
              >
                <Upload className="h-7 w-7" strokeWidth={2} />
              </span>
              <p className="font-poster mt-4 text-2xl leading-tight sm:text-[28px]">
                {isDragging ? 'Let go to upload' : 'Drop your WhatsApp export here'}
              </p>
              <p className="mt-1 text-sm font-semibold text-ink/60">
                The .zip from iPhone or the .txt from Android
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm font-black text-cream transition-colors group-hover:bg-cobalt">
                Choose file
              </span>
              <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-ink/60">
                <Lock className="h-3.5 w-3.5" strokeWidth={2} />
                Read on your device. Never uploaded.
              </p>
            </>
          )}
        </div>
      </div>

      {/* Options, folded away: the defaults suit most people */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
        <button
          type="button"
          onClick={() => setShowOptions((v) => !v)}
          aria-expanded={showOptions}
          className="inline-flex items-center gap-1.5 font-semibold text-cream/60 hover:text-cream"
        >
          <span>
            {tone.label} tone · {stripPii ? 'links hidden' : 'links kept'} ·{' '}
            {aliasNames ? 'names aliased' : 'real names'}
          </span>
          <span className="font-bold text-acid">{showOptions ? 'Done' : 'Change'}</span>
        </button>
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          aria-expanded={showGuide}
          className="inline-flex items-center gap-1 font-semibold text-cream/60 hover:text-cream"
        >
          How do I export a chat?
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${showGuide ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {showOptions && (
        <div className="mt-3 grid gap-4 rounded-3xl border border-cream/10 bg-navy p-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-[11px] font-black uppercase tracking-widest text-peri">Tone</p>
            <div className="flex flex-wrap gap-1.5">
              {TONE_OPTIONS.map((opt) => (
                <ChipButton
                  key={opt.value}
                  on={roastLevel === opt.value}
                  onClick={() => setRoastLevel(opt.value)}
                  title={opt.hint}
                >
                  {opt.label}
                </ChipButton>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-cream/45">{tone.hint}</p>
          </div>
          <div>
            <p className="mb-2 text-[11px] font-black uppercase tracking-widest text-peri">
              Privacy
            </p>
            <div className="flex flex-wrap gap-1.5">
              <ChipButton on={stripPii} onClick={() => setStripPii((v) => !v)}>
                Hide links &amp; phones
              </ChipButton>
              <ChipButton on={aliasNames} onClick={() => setAliasNames((v) => !v)}>
                Alias names
              </ChipButton>
            </div>
          </div>
        </div>
      )}

      {showGuide && (
        <div className="mt-3 grid gap-3 rounded-3xl border border-cream/10 bg-navy p-4 text-xs text-cream/80 sm:grid-cols-2">
          <div>
            <p className="font-poster text-sm text-cream">iPhone</p>
            <p className="mt-1 text-cream/60">
              Open the group → tap the group name → <strong>Export Chat</strong> → choose{' '}
              <strong>Without Media</strong> → save to Files, then drop the <code>.zip</code> here
              as it is.
            </p>
          </div>
          <div>
            <p className="font-poster text-sm text-cream">Android</p>
            <p className="mt-1 text-cream/60">
              Open the group → ⋮ menu → <strong>More</strong> → <strong>Export chat</strong> →{' '}
              <strong>Without media</strong> → save and drop the <code>.txt</code> file.
            </p>
          </div>
        </div>
      )}

      {/* Ambiguous Date Confirmation Banner */}
      {pendingAmbiguous && (
        <div className="mt-4 rounded-2xl border border-peri/40 bg-cobalt/20 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-peri" />
            <div className="flex-1">
              <p className="text-sm font-bold text-cream">
                Date order looks ambiguous (all days ≤ 12)
              </p>
              <p className="mt-1 text-xs text-cream/70">
                We parsed{' '}
                <span className="font-mono-code font-bold">
                  {pendingAmbiguous.result.deck.telemetry.totalMessages}
                </span>{' '}
                messages assuming <strong>DD/MM/YYYY</strong>. Which format does your phone use?
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const { text, fileName, result } = pendingAmbiguous;
                    setPendingAmbiguous(null);
                    askWhosWho({ text, fileName, dateOrder: 'DMY', result });
                  }}
                  className="rounded-full bg-acid px-3.5 py-1.5 text-xs font-black text-ink"
                >
                  Keep DD/MM/YYYY &amp; launch
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const { text, fileName } = pendingAmbiguous;
                    setPendingAmbiguous(null);
                    void runPipeline(text, fileName, 'MDY');
                  }}
                  className="rounded-full border border-cream/30 px-3.5 py-1.5 text-xs font-bold text-cream hover:bg-cream/10"
                >
                  Switch to MM/DD/YYYY
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {whosWho && (
        <WhosWho
          groupName={whosWho.result.deck.meta.groupName}
          people={whosWho.result.people}
          periods={whosWho.result.periods}
          peopleByPeriod={whosWho.result.peopleByPeriod}
          aliasNames={aliasNames}
          kind={whosWho.result.deck.meta.kind ?? 'group'}
          canChooseKind={whosWho.result.twoPeople}
          onBack={() => setWhosWho(null)}
          onConfirm={(names, period, kind) => {
            const { text, fileName, dateOrder, result } = whosWho;
            setWhosWho(null);
            const kindChanged = kind !== (result.deck.meta.kind ?? 'group');
            if (Object.keys(names).length > 0 || period !== 'all' || kindChanged) {
              void runPipeline(text, fileName, dateOrder, names, period, kind);
            } else void finish(result);
          }}
        />
      )}

      {loader && (
        <RewindLoader phase={loader} status={statusLabel ?? 'Rewinding…'} bubbles={bubbles} />
      )}

      {/* Error */}
      {status === 'error' && errorMsg && (
        <div className="mt-4 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-100">
          {errorMsg}
        </div>
      )}
    </div>
  );
}

function ChipButton({
  on,
  onClick,
  title,
  children,
}: {
  on: boolean;
  onClick: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={on}
      className={`font-poster rounded-full px-3.5 py-1.5 text-xs uppercase transition-colors ${
        on ? 'bg-acid text-ink' : 'border border-cream/20 text-cream/70 hover:text-cream'
      }`}
    >
      {children}
    </button>
  );
}
