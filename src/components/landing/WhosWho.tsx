'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight } from '@/components/ui/icons';
import type { NameMap, PersonSummary } from '@/lib/people/names';
import type { Period, PeriodOption } from '@/lib/pipeline/period';

const key = (name: string) => name.trim().toLowerCase();

/**
 * "Who's who": after the chat is read and before anything is counted for the story.
 * Fix names, mark yourself (WhatsApp writes your own actions as "You"), and give two
 * entries the same name to merge them. Phone numbers arrive pre-labelled "Member N".
 */
export function WhosWho({
  groupName,
  people: allTimePeople,
  periods = [],
  peopleByPeriod = {},
  aliasNames,
  kind: detectedKind = 'group',
  canChooseKind = false,
  onConfirm,
  onBack,
}: {
  groupName: string;
  people: PersonSummary[];
  /** Stretches of the chat to choose from ("All time" first); hidden when there's one. */
  periods?: PeriodOption[];
  peopleByPeriod?: Record<string, PersonSummary[]>;
  aliasNames: boolean;
  /** What the app guessed this chat is. */
  kind?: 'group' | 'duo';
  /** Only two people talk, so offer "group chat" or "just the two of us". */
  canChooseKind?: boolean;
  /** `names` holds only the entries that differ from the defaults. */
  onConfirm: (names: NameMap, period: Period, kind: 'group' | 'duo') => void;
  onBack: () => void;
}) {
  const [period, setPeriod] = useState<Period>('all');
  const [kind, setKind] = useState<'group' | 'duo'>(detectedKind);
  const people = peopleByPeriod[period] ?? allTimePeople;
  const you = people.find((p) => p.isYou && p.messages === 0);
  const rows = people.filter((p) => p !== you);
  const [names, setNames] = useState<Record<string, string>>(() =>
    Object.fromEntries(rows.map((p) => [p.raw, p.label]))
  );
  const [me, setMe] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (mounted) headingRef.current?.focus();
  }, [mounted]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Names given to more than one entry: those people will be merged.
  const merged = useMemo(() => {
    const seen = new Map<string, number>();
    for (const p of rows) {
      const k = key(names[p.raw] || p.label);
      seen.set(k, (seen.get(k) ?? 0) + 1);
    }
    return new Set([...seen.entries()].filter(([, n]) => n > 1).map(([k]) => k));
  }, [names, rows]);

  const confirm = () => {
    const out: NameMap = {};
    // One spelling per merged name, so "ada" and "Ada" become the same person.
    const canonical = new Map<string, string>();
    for (const p of rows) {
      const typed = (names[p.raw] ?? '').trim() || p.label;
      const k = key(typed);
      if (!canonical.has(k)) canonical.set(k, typed);
      const name = canonical.get(k)!;
      if (name !== p.label || p.label !== p.raw) out[p.raw] = name;
    }
    const mine = rows.find((p) => p.raw === me);
    if (you && mine) {
      const typed = (names[mine.raw] ?? '').trim() || mine.label;
      out[you.raw] = canonical.get(key(typed)) ?? typed;
    }
    onConfirm(out, period, canChooseKind ? kind : 'group');
  };

  if (!mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="whos-who-title"
      className="fixed inset-0 z-60 flex flex-col bg-navy text-cream"
    >
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col overflow-hidden px-5 pt-8 sm:pt-12">
        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-peri">
          {canChooseKind && kind === 'duo'
            ? rows.map((p) => (names[p.raw] ?? '').trim() || p.label).join(' & ')
            : groupName}
        </p>
        <h2
          id="whos-who-title"
          ref={headingRef}
          tabIndex={-1}
          className="font-poster mt-1 text-4xl leading-none outline-none sm:text-5xl"
        >
          Who&apos;s <span className="text-acid">who?</span>
        </h2>
        <p className="mt-3 text-sm text-cream/70">
          Fix any names, and tap <strong className="text-cream">Me</strong> next to yours. Give two
          entries the same name to merge them.
        </p>
        {periods.length > 1 && (
          <div className="mt-4">
            <p
              id="period-label"
              className="text-[11px] font-black uppercase tracking-[0.2em] text-cream/50"
            >
              Recap
            </p>
            <div
              role="radiogroup"
              aria-labelledby="period-label"
              className="mt-2 flex flex-wrap gap-2"
            >
              {periods.map((p) => {
                const on = p.id === period;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setPeriod(p.id)}
                    className={`rounded-full px-4 py-2 text-left transition-colors ${
                      on
                        ? 'bg-acid text-ink'
                        : 'border border-cream/20 text-cream/80 hover:border-cream/50'
                    }`}
                  >
                    <span className="block text-sm font-black leading-tight">{p.label}</span>
                    <span
                      className={`block text-[10px] font-bold ${on ? 'text-ink/70' : 'text-cream/50'}`}
                    >
                      {p.messages.toLocaleString()} messages
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {canChooseKind && (
          <div className="mt-4">
            <p
              id="kind-label"
              className="text-[11px] font-black uppercase tracking-[0.2em] text-cream/50"
            >
              This chat is
            </p>
            <div
              role="radiogroup"
              aria-labelledby="kind-label"
              className="mt-2 flex flex-wrap gap-2"
            >
              {(
                [
                  ['duo', 'Just the two of us', 'A head-to-head story'],
                  ['group', 'A group chat', 'The group story'],
                ] as const
              ).map(([id, label, hint]) => {
                const on = kind === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setKind(id)}
                    className={`rounded-full px-4 py-2 text-left transition-colors ${
                      on
                        ? 'bg-acid text-ink'
                        : 'border border-cream/20 text-cream/80 hover:border-cream/50'
                    }`}
                  >
                    <span className="block text-sm font-black leading-tight">{label}</span>
                    <span
                      className={`block text-[10px] font-bold ${on ? 'text-ink/70' : 'text-cream/50'}`}
                    >
                      {hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {aliasNames && (
          <p className="mt-2 text-xs font-semibold text-peri">
            Alias names is on, so the story will still show aliases. Merging still works.
          </p>
        )}
        {you && (
          <p className="mt-3 rounded-2xl bg-cobalt/30 px-4 py-3 text-xs font-semibold leading-snug text-cream/85">
            WhatsApp writes your own actions as &ldquo;You&rdquo;, like renaming the group. Tap{' '}
            <strong className="text-cream">Me</strong> next to your name so they count as yours.
          </p>
        )}

        <ul className="-mx-1 mt-5 flex-1 space-y-2 overflow-y-auto px-1 pb-6">
          {rows.map((p) => {
            const value = names[p.raw] ?? '';
            const isMerged = merged.has(key(value || p.label));
            const isMe = me === p.raw;
            const id = `who-${p.raw}`;
            return (
              <li
                key={p.raw}
                className={`rounded-2xl border px-3 py-2.5 transition-colors ${
                  isMe ? 'border-acid bg-acid/10' : 'border-cream/10 bg-ink/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  <label htmlFor={id} className="sr-only">
                    Name for {p.raw}
                  </label>
                  <input
                    id={id}
                    value={value}
                    placeholder={p.label}
                    maxLength={40}
                    onChange={(e) => setNames((n) => ({ ...n, [p.raw]: e.target.value }))}
                    className="font-poster min-w-0 flex-1 rounded-xl border border-transparent bg-transparent px-2 py-1 text-lg outline-none focus:border-acid/60 focus:bg-ink"
                  />
                  {you && (
                    <button
                      type="button"
                      onClick={() => setMe(isMe ? null : p.raw)}
                      aria-pressed={isMe}
                      aria-label={
                        isMe ? `${value || p.label} is you` : `Mark ${value || p.label} as you`
                      }
                      className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider transition-colors ${
                        isMe
                          ? 'bg-acid text-ink'
                          : 'border border-cream/25 text-cream/70 hover:text-cream'
                      }`}
                    >
                      Me
                    </button>
                  )}
                </div>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 px-2 text-[11px] font-semibold text-cream/50">
                  <span>{p.messages.toLocaleString()} messages</span>
                  {p.raw !== (value || p.label) && <span>· in the chat as {p.raw}</span>}
                  {isMerged && (
                    <span className="rounded-full bg-peri/20 px-2 text-peri">merged</span>
                  )}
                </p>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="border-t border-cream/10 bg-navy/95 px-5 py-4 backdrop-blur">
        <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold text-cream/70 hover:text-cream"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <button
            type="button"
            onClick={confirm}
            className="inline-flex items-center gap-2 rounded-full bg-acid px-6 py-3 text-sm font-black text-ink transition hover:brightness-110"
          >
            Make my story
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
