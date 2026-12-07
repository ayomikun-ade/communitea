'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getDemoDeck } from '@/lib/demo/demos';
import { loadActiveDeck, type StoredDeckPayload } from '@/lib/store/deck-session';
import { StoryPlayer } from '@/components/studio/StoryPlayer';

function StudioContent() {
  const searchParams = useSearchParams();
  const demoSlug = searchParams.get('demo');

  const [payload, setPayload] = useState<StoredDeckPayload | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (demoSlug) {
      const demo = getDemoDeck(demoSlug);
      if (demo) {
        setPayload({ deck: demo });
        setChecked(true);
        return;
      }
    }
    const stored = loadActiveDeck();
    setPayload(stored);
    setChecked(true);
  }, [demoSlug]);

  if (!checked) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#25D366]/30 border-t-[#25D366]" />
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <div className="glass-panel max-w-md rounded-3xl p-8">
          <h1 className="font-display text-2xl font-bold text-white">No Wrapped Deck Loaded</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Drop a WhatsApp <code className="text-[#25D366]">.txt</code> export on the home page or
            launch one of our live demo decks.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/"
              className="rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-bold text-zinc-950"
            >
              Upload a Chat
            </Link>
            <Link
              href="/studio?demo=gossip-zone"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Watch Gossip Zone Demo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <StoryPlayer initialDeck={payload.deck} slices={payload.slices} />;
}

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#25D366]/30 border-t-[#25D366]" />
        </div>
      }
    >
      <StudioContent />
    </Suspense>
  );
}
