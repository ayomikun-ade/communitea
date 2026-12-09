'use client';

import { useState, useRef, type DragEvent, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Check, ChevronDown, FileText, Lock, Upload } from '@/components/ui/icons';
import { buildDeckFromWhatsAppText, type BuildDeckResult } from '@/lib/pipeline/build-deck';
import type { DateOrder } from '@/lib/parsers/types';
import type { RoastLevel } from '@/lib/schema/deck';
import { saveActiveDeck } from '@/lib/store/deck-session';
import { ChatFileError, readChatFile, type ChatFile } from '@/lib/parsers/chat-file';

const ROAST_OPTIONS: { value: RoastLevel; label: string; hint: string }[] = [
  { value: 'wholesome', label: 'Wholesome', hint: 'Warm & celebratory' },
  { value: 'unhinged', label: 'Unhinged', hint: 'Playful banter' },
  { value: 'chaos', label: 'Full chaos', hint: 'Zero mercy' },
];

export function UploadZone() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [roastLevel, setRoastLevel] = useState<RoastLevel>('unhinged');
  const [dateOrder, setDateOrder] = useState<DateOrder>('auto');
  const [stripPii, setStripPii] = useState(true);
  const [aliasNames, setAliasNames] = useState(false);

  const [status, setStatus] = useState<'idle' | 'parsing' | 'analyzing' | 'crafting' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  // If date order was ambiguous, let user confirm or continue immediately
  const [pendingAmbiguous, setPendingAmbiguous] = useState<{
    text: string;
    fileName: string;
    result: BuildDeckResult;
  } | null>(null);

  const runPipeline = async (
    text: string,
    fileName: string,
    overrideDateOrder: DateOrder = dateOrder
  ) => {
    setErrorMsg(null);
    setStatus('parsing');

    const runOnMainThread = (): Promise<BuildDeckResult> =>
      Promise.resolve(
        buildDeckFromWhatsAppText(
          {
            text,
            fileName,
            dateOrder: overrideDateOrder,
            roastLevel,
            privacy: { aliasNames, stripPii },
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
          });
        });
      } else {
        result = await runOnMainThread();
      }

      if (result.deck.telemetry.totalMessages === 0) {
        setStatus('error');
        setErrorMsg(
          'No WhatsApp messages were detected in this file. Export the chat again and choose "Without Media".'
        );
        return;
      }

      if (result.parseMeta.dateOrderAmbiguous && overrideDateOrder === 'auto') {
        setStatus('idle');
        setPendingAmbiguous({ text, fileName, result });
        return;
      }

      saveActiveDeck(result);
      router.push('/studio');
    } catch (err) {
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
      ? 'Parsing WhatsApp export locally…'
      : status === 'analyzing'
        ? 'Crunching telemetry, duos & emojis…'
        : status === 'crafting'
          ? 'Crafting awards & dossiers…'
          : null;

  return (
    <div className="rounded-3xl border border-cream/10 bg-navy p-5 shadow-2xl shadow-black/40 sm:p-6">
      {/* Pre-flight options */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-[11px] font-black uppercase tracking-widest text-peri">
            Roast intensity
          </label>
          <div className="grid grid-cols-3 gap-1 rounded-full border border-cream/15 p-1">
            {ROAST_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRoastLevel(opt.value)}
                className={`rounded-full px-2 py-1.5 text-[11px] font-bold transition-colors ${
                  roastLevel === opt.value ? 'bg-acid text-ink' : 'text-cream/60 hover:text-cream'
                }`}
                title={opt.hint}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-[11px] font-black uppercase tracking-widest text-peri">
            Privacy &amp; date format
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            <TogglePill on={stripPii} onClick={() => setStripPii((v) => !v)}>
              {stripPii ? 'Strip links & phones' : 'Keep links & phones'}
            </TogglePill>
            <TogglePill on={aliasNames} onClick={() => setAliasNames((v) => !v)}>
              {aliasNames ? 'Alias names' : 'Real names'}
            </TogglePill>
            <select
              value={dateOrder}
              onChange={(e) => setDateOrder(e.target.value as DateOrder)}
              aria-label="Date format"
              className="rounded-full border border-cream/15 bg-ink px-3 py-1.5 text-[11px] font-bold text-cream outline-none focus:border-acid"
            >
              <option value="auto">Date: auto</option>
              <option value="DMY">DD/MM/YYYY</option>
              <option value="MDY">MM/DD/YYYY</option>
            </select>
          </div>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
        className={`relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
          isDragging
            ? 'scale-[1.01] border-acid bg-acid/10'
            : 'border-cream/25 bg-ink/60 hover:border-acid/70'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".txt,.zip,text/plain,application/zip"
          onChange={onFileChange}
          className="hidden"
        />

        {statusLabel ? (
          <div className="flex flex-col items-center gap-3">
            <div className="h-11 w-11 animate-spin rounded-full border-4 border-acid/25 border-t-acid" />
            <p className="font-poster text-lg text-cream">{statusLabel}</p>
            <p className="text-xs text-cream/60">Running in a local Web Worker. Nothing is uploaded.</p>
          </div>
        ) : (
          <>
            <div className="mb-4 flex h-14 w-14 -rotate-6 items-center justify-center rounded-2xl bg-acid text-ink">
              <Upload className="h-7 w-7" strokeWidth={2.5} />
            </div>
            <p className="font-poster text-xl text-cream sm:text-2xl">
              Drop your <span className="text-acid">WhatsApp export</span> here
            </p>
            <p className="mt-1.5 max-w-md text-sm text-cream/60">
              Or click to browse. The .zip from iPhone or the .txt from Android: polls, stickers and
              huge chats all work.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-cream/15 px-3.5 py-1.5 text-xs font-semibold text-cream/80">
              <Lock className="h-3.5 w-3.5 text-acid" />
              <span>Your chat file is read here and never uploaded</span>
            </div>
          </>
        )}
      </div>

      {/* Ambiguous Date Confirmation Banner */}
      {pendingAmbiguous && (
        <div className="mt-4 rounded-2xl border border-peri/40 bg-cobalt/20 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-peri" />
            <div className="flex-1">
              <p className="text-sm font-bold text-cream">Date order looks ambiguous (all days ≤ 12)</p>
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
                    saveActiveDeck(pendingAmbiguous.result);
                    router.push('/studio');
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

      {/* Error */}
      {status === 'error' && errorMsg && (
        <div className="mt-4 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-100">
          {errorMsg}
        </div>
      )}

      {/* Collapsible Export Guide */}
      <div className="mt-4 border-t border-cream/10 pt-3">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-bold text-cream/60 hover:text-cream"
        >
          <span className="inline-flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-acid" />
            How do I export a WhatsApp group chat?
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${showGuide ? 'rotate-180' : ''}`} />
        </button>
        {showGuide && (
          <div className="mt-3 grid gap-3 rounded-2xl border border-cream/10 bg-ink/60 p-4 text-xs text-cream/80 sm:grid-cols-2">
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
      </div>
    </div>
  );
}

function TogglePill({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors ${
        on ? 'border-acid bg-acid/15 text-acid' : 'border-cream/15 text-cream/60 hover:text-cream'
      }`}
    >
      {on && <Check className="h-3 w-3" strokeWidth={3} />}
      {children}
    </button>
  );
}
