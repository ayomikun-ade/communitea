import Link from 'next/link';
import { ArrowRight, Flame, MessageSquare, Users } from 'lucide-react';
import { DEMO_DECKS } from '@/lib/demo/demos';

export function DemoShowcase() {
  const demos = Object.values(DEMO_DECKS);

  return (
    <section id="demos" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#25D366]">
            Instant Preview
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-white sm:text-3xl">
            Explore Live Wrapped Decks
          </h2>
        </div>
        <p className="text-sm text-zinc-400">
          See the story slides, charts, synth audio, and receipt before uploading yours.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {demos.map((deck) => (
          <Link
            key={deck.meta.id}
            href={`/studio?demo=${deck.meta.id}`}
            className="glass-panel group relative overflow-hidden rounded-2xl p-6 transition-all hover:border-[#25D366]/50 hover:bg-zinc-900/80"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300 border border-amber-400/30">
                  <Flame className="h-3 w-3" />
                  <span>Chaos {deck.narrative.chaosScore}/100</span>
                </div>
                <h3 className="font-display mt-3 text-xl font-bold text-white group-hover:text-[#25D366] transition-colors">
                  {deck.meta.groupName}
                </h3>
                <p className="mt-1 text-sm text-zinc-400 line-clamp-2">{deck.narrative.tagline}</p>
              </div>
              <span className="neo-btn shrink-0 rounded-xl bg-[#FACC15] px-3 py-2 text-xs font-black text-zinc-950">
                Watch →
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/10 pt-4 text-xs text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-[#25D366]" />
                {deck.telemetry.totalMessages.toLocaleString()} msgs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-amber-400" />
                {deck.telemetry.activeMembers} members
              </span>
              <span className="ml-auto inline-flex items-center gap-1 font-semibold text-[#25D366]">
                Launch Story <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
