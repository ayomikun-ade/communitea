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
  const [isDemo, setIsDemo] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (demoSlug) {
      const demo = getDemoDeck(demoSlug);
      if (demo) {
        setPayload({ deck: demo });
        setIsDemo(true);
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
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-acid/25 border-t-acid" />
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <div className="max-w-md rounded-3xl border border-cream/10 bg-navy p-8">
          <h1 className="font-poster text-3xl leading-[0.95] text-cream">
            No chat
            <br />
            <span className="text-acid">loaded yet</span>
          </h1>
          <p className="mt-3 text-sm text-cream/60">
            Drop a WhatsApp <code className="text-acid">.txt</code> export on the home page, or watch one
            of the demo groups.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/"
              className="rounded-full bg-acid px-5 py-2.5 text-sm font-black text-ink"
            >
              Upload a chat
            </Link>
            <Link
              href="/studio?demo=the-backchannel"
              className="rounded-full border border-cream/25 px-5 py-2.5 text-sm font-bold text-cream hover:bg-cream/10"
            >
              Watch a demo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <StoryPlayer initialDeck={payload.deck} slices={payload.slices} isDemo={isDemo} />;
}

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-acid/25 border-t-acid" />
        </div>
      }
    >
      <StudioContent />
    </Suspense>
  );
}
