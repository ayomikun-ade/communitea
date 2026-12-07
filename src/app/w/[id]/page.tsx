import type { Metadata } from 'next';
import Link from 'next/link';
import { getDemoDeck } from '@/lib/demo/demos';
import { deckStorage } from '@/lib/storage/local-store';
import type { DeckJSON } from '@/lib/schema/deck';
import { StoryPlayer } from '@/components/studio/StoryPlayer';

async function resolveHostedDeck(id: string): Promise<{ deck: DeckJSON; proUnlocked: boolean } | null> {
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
      title: 'Deck Not Found — CommuniTea',
    };
  }
  const { deck } = resolved;
  const title = `${deck.meta.groupName} — CommuniTea Wrapped`;
  const description = `${deck.narrative.chaosRank} (${deck.narrative.chaosScore}/100) • ${deck.telemetry.totalMessages.toLocaleString()} messages across ${deck.telemetry.activeDays} days.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      images: [`/w/${id}/opengraph-image`],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`/w/${id}/opengraph-image`],
    },
  };
}

export default async function HostedDeckPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const resolved = await resolveHostedDeck(id);

  if (!resolved) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <div className="glass-panel max-w-md rounded-3xl p-8">
          <h1 className="font-display text-2xl font-bold text-white">Deck Expired or Not Found</h1>
          <p className="mt-2 text-sm text-zinc-400">
            This hosted Wrapped link may have expired or been deleted by its creator.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-xl bg-[#25D366] px-5 py-2.5 text-sm font-bold text-zinc-950"
          >
            Create Your Own Wrapped
          </Link>
        </div>
      </div>
    );
  }

  return (
    <StoryPlayer
      initialDeck={resolved.deck}
      hostedId={id}
      initialProUnlocked={resolved.proUnlocked}
      readOnly
    />
  );
}
