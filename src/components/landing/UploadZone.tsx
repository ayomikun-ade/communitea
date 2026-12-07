'use client';

import { useState, useRef, type DragEvent, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ChevronDown,
  FileText,
  Flame,
  Lock,
  Sparkles,
  Upload,
} from 'lucide-react';
import { buildDeckFromWhatsAppText, type BuildDeckResult } from '@/lib/pipeline/build-deck';
import type { DateOrder } from '@/lib/parsers/types';
import type { RoastLevel } from '@/lib/schema/deck';
import { saveActiveDeck } from '@/lib/store/deck-session';

const ROAST_OPTIONS: { value: RoastLevel; label: string; hint: string }[] = [
  { value: 'wholesome', label: 'Wholesome', hint: 'Warm & celebratory' },
  { value: 'unhinged', label: 'Mildly Unhinged', hint: 'Playful banter' },
  { value: 'chaos', label: 'Full Chaos', hint: 'Zero mercy' },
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
          'No WhatsApp messages were detected in this file. Make sure you exported a chat .txt file without media.'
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
    if (!file.name.toLowerCase().endsWith('.txt')) {
      setStatus('error');
      setErrorMsg('Please upload a WhatsApp .txt chat export.');
      return;
    }
    const text = await file.text();
    await runPipeline(text, file.name);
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
    <div className="glass-panel rounded-3xl p-5 sm:p-7 shadow-2xl shadow-black/50">
      {/* Pre-flight options */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            Roast Intensity
          </label>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-zinc-950/70 p-1 border border-white/10">
            {ROAST_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRoastLevel(opt.value)}
                className={`rounded-lg px-2 py-2 text-xs font-semibold transition-all ${
                  roastLevel === opt.value
                    ? 'bg-[#25D366] text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
                title={opt.hint}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Lock className="h-3.5 w-3.5 text-[#25D366]" />
            Privacy & Date Format
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStripPii((v) => !v)}
              className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                stripPii
                  ? 'border-[#25D366]/40 bg-[#25D366]/15 text-[#25D366]'
                  : 'border-white/10 bg-zinc-900/60 text-zinc-400'
              }`}
            >
              {stripPii ? '✓ Strip Links & Phones' : 'Keep Links & Phones'}
            </button>
            <button
              type="button"
              onClick={() => setAliasNames((v) => !v)}
              className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                aliasNames
                  ? 'border-amber-400/40 bg-amber-400/15 text-amber-300'
                  : 'border-white/10 bg-zinc-900/60 text-zinc-400'
              }`}
            >
              {aliasNames ? '✓ Alias Names' : 'Real Names'}
            </button>
            <select
              value={dateOrder}
              onChange={(e) => setDateOrder(e.target.value as DateOrder)}
              aria-label="Date format"
              className="rounded-lg border border-white/10 bg-zinc-900/80 px-2.5 py-2 text-xs font-medium text-zinc-200 outline-none focus:border-[#25D366]"
            >
              <option value="auto">Date: Auto</option>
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
        className={`relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all ${
          isDragging
            ? 'border-[#25D366] bg-[#25D366]/10 scale-[1.01]'
            : 'border-white/15 bg-zinc-950/50 hover:border-[#25D366]/60 hover:bg-zinc-900/50'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".txt,text/plain"
          onChange={onFileChange}
          className="hidden"
        />

        {statusLabel ? (
          <div className="flex flex-col items-center gap-3">
            <div className="h-11 w-11 animate-spin rounded-full border-4 border-[#25D366]/30 border-t-[#25D366]" />
            <p className="font-display text-base font-semibold text-white">{statusLabel}</p>
            <p className="text-xs text-zinc-400">Running in a local Web Worker — nothing is uploaded.</p>
          </div>
        ) : (
          <>
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#25D366]/15 text-[#25D366] ring-1 ring-[#25D366]/30">
              <Upload className="h-7 w-7" />
            </div>
            <p className="font-display text-lg font-bold text-white sm:text-xl">
              Drop your WhatsApp <span className="text-[#25D366]">.txt</span> export here
            </p>
            <p className="mt-1.5 max-w-md text-sm text-zinc-400">
              Or click to browse. Handles iOS &amp; Android exports, polls, stickers, and 50MB+ chats in milliseconds.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-zinc-300">
              <FileText className="h-3.5 w-3.5 text-amber-400" />
              <span>Your raw chat file never leaves your browser</span>
            </div>
          </>
        )}
      </div>

      {/* Ambiguous Date Confirmation Banner */}
      {pendingAmbiguous && (
        <div className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-200">
                Date order looks ambiguous (all days ≤ 12)
              </p>
              <p className="mt-1 text-xs text-amber-200/80">
                We parsed <span className="font-mono-code font-bold">{pendingAmbiguous.result.deck.telemetry.totalMessages}</span> messages assuming{' '}
                <strong>DD/MM/YYYY</strong>. Which format does your phone use?
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    saveActiveDeck(pendingAmbiguous.result);
                    router.push('/studio');
                  }}
                  className="rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-bold text-zinc-950"
                >
                  Keep DD/MM/YYYY &amp; Launch →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const { text, fileName } = pendingAmbiguous;
                    setPendingAmbiguous(null);
                    void runPipeline(text, fileName, 'MDY');
                  }}
                  className="rounded-lg border border-white/20 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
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
        <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Collapsible Export Guide */}
      <div className="mt-4 border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-medium text-zinc-400 hover:text-white"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#25D366]" />
            How do I export a WhatsApp group chat?
          </span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${showGuide ? 'rotate-180' : ''}`}
          />
        </button>
        {showGuide && (
          <div className="mt-3 grid gap-3 rounded-xl bg-zinc-950/60 p-3.5 text-xs text-zinc-300 sm:grid-cols-2 border border-white/5">
            <div>
              <p className="font-semibold text-white">iPhone (iOS)</p>
              <p className="mt-1 text-zinc-400">
                Open Group Chat → Tap Group Name → <strong>Export Chat</strong> → Choose{' '}
                <strong>Without Media</strong> → Unzip if needed and drop the <code>.txt</code> file.
              </p>
            </div>
            <div>
              <p className="font-semibold text-white">Android</p>
              <p className="mt-1 text-zinc-400">
                Open Group Chat → ⋮ Menu → <strong>More</strong> → <strong>Export chat</strong> →{' '}
                <strong>Without media</strong> → Save &amp; drop the <code>.txt</code> file.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
