import type { Metadata } from 'next';
import Link from 'next/link';
import { getDemoDeck } from '@/lib/demo/demos';
import { deckStorage } from '@/lib/storage';
import type { DeckJSON } from '@/lib/schema/deck';
import { StoryPlayer } from '@/components/studio/StoryPlayer';
import { BuiltBy, TipLink } from '@/components/brand/SiteFooter';
import { stripEmoji } from '@/lib/text/emoji';
import { deckTitle } from '@/lib/deck/kind';

async function resolveHostedDeck(
  id: string
): Promise<{ deck: DeckJSON; proUnlocked: boolean } | null> {
  const demo = getDemoDeck(id);
  if (demo) {
    return { deck: demo, proUnlocked: true };
  }
  const record = await deckStorage.get(id);
  if (!record) return null;
  return { deck: record.deck, proUnlocked: record.proUnlocked };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const resolved = await resolveHostedDeck(id);
  if (!resolved) {
    return {
      title: 'Link not found — LetsRecap',
      robots: { index: false, follow: false },
    };
  }
  const { deck } = resolved;
  const group = stripEmoji(deckTitle(deck)).trim() || 'Group chat';
  const title = `${group} — LetsRecap`;
  const description = `${deck.narrative.chaosRank} (${deck.narrative.chaosScore}/100) • ${deck.telemetry.totalMessages.toLocaleString()} messages across ${deck.telemetry.activeDays} days.`;

  return {
    title,
    description,
    // Private group chats: shareable by link, never listed in search.
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function HostedDeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const resolved = await resolveHostedDeck(id);

  if (!resolved) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <div className="max-w-md rounded-3xl border border-cream/10 bg-navy p-8">
          <h1 className="font-poster text-3xl leading-[0.95] text-cream">
            This tape
            <br />
            <span className="text-acid">got taped over</span>
          </h1>
          <p className="mt-3 text-sm text-cream/60">
            The link has expired or was deleted by the person who published it.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-full bg-acid px-5 py-2.5 text-sm font-black text-ink"
          >
            Make your own
          </Link>
        </div>
        <div className="mt-6 flex gap-5 text-xs">
          <BuiltBy />
          <TipLink />
        </div>
      </div>
    );
  }

  return <StoryPlayer initialDeck={resolved.deck} hostedId={id} readOnly />;
}
