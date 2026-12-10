'use client';

import { useMemo, useState } from 'react';
import type { DeckJSON, HighSignalSlices } from '@/lib/schema/deck';
import { YOU } from '@/lib/people/names';
import { peopleInDeck, renamePeople, renameProblem } from '@/lib/people/rename';

interface PeopleEditorProps {
  deck: DeckJSON;
  slices: HighSignalSlices | undefined;
  onApply: (deck: DeckJSON, slices: HighSignalSlices | undefined) => void;
}

/** Rename people in a finished story. Merging needs the raw chat, so it lives in Who's who. */
export function PeopleEditor({ deck, slices, onApply }: PeopleEditorProps) {
  const people = useMemo(() => peopleInDeck(deck), [deck]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);

  const changes = Object.fromEntries(
    Object.entries(draft).filter(([from, to]) => people.includes(from) && to.trim() !== from)
  );
  const dirty = Object.keys(changes).length > 0;

  function apply() {
    const problem = renameProblem(deck, changes);
    if (problem) {
      setError(problem);
      return;
    }
    const next = renamePeople(deck, slices, changes);
    onApply(next.deck, next.slices);
    setDraft({});
    setError(null);
    setApplied(true);
  }

  if (people.length === 0) return null;

  return (
    <div className="space-y-2 pt-2">
      <p className="px-1 text-[11px] font-black tracking-wider text-cream/50 uppercase">People</p>
      <ul className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
        {people.map((name) => (
          <li key={name}>
            <input
              type="text"
              value={draft[name] ?? name}
              onChange={(e) => {
                setDraft((d) => ({ ...d, [name]: e.target.value }));
                setError(null);
                setApplied(false);
              }}
              aria-label={`Rename ${name}`}
              placeholder={name === YOU ? 'Your name' : name}
              className="w-full rounded-full border border-cream/15 bg-ink px-4 py-2 text-xs text-cream outline-none focus:border-acid"
            />
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="px-1 text-[11px] font-semibold text-red-300">
          {error}
        </p>
      )}
      {applied && !dirty && (
        <p className="px-1 text-[11px] text-cream/60">
          Names updated. If you already shared a link, share again to update it.
        </p>
      )}
      <button
        type="button"
        onClick={apply}
        disabled={!dirty}
        className="w-full rounded-full bg-acid px-4 py-2 text-xs font-black text-ink transition hover:brightness-110 disabled:opacity-40"
      >
        Apply names
      </button>
    </div>
  );
}
