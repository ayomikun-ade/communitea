import Link from 'next/link';
import { ArrowRight } from '@/components/ui/icons';
import { SlideThumb } from '@/components/poster/SlideThumb';
import { DEMO_DECKS } from '@/lib/demo/demos';
import type { DeckJSON } from '@/lib/schema/deck';

export function DemoShowcase() {
  const demos = Object.values(DEMO_DECKS).map(
    (d): DeckJSON => ({ ...d, meta: { ...d.meta, theme: 'poster-dark' } })
  );

  return (
    <section id="demos" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <h2 className="font-poster text-4xl leading-[0.95] text-cream sm:text-5xl">
          See it on a
          <br />
          <span className="text-acid">real chat</span>
        </h2>
        <p className="max-w-sm text-sm text-cream/60">
          Two demo groups, full stories, soundtrack included. Watch one before you upload yours.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {demos.map((deck) => (
          <Link
            key={deck.meta.id}
            href={`/studio?demo=${deck.meta.id}`}
            className="group flex min-w-0 gap-4 rounded-3xl border border-cream/10 bg-navy p-4 transition-all sm:gap-5 hover:-translate-y-1 hover:border-acid/60"
          >
            <SlideThumb deck={deck} slideIndex={0} scale={0.36} className="shrink-0" />

            <div className="flex min-w-0 flex-1 flex-col py-1">
              <span className="self-start rounded-full bg-acid px-2.5 py-0.5 text-[11px] font-black uppercase text-ink">
                Chaos {deck.narrative.chaosScore}/100
              </span>
              <h3 className="font-poster mt-3 break-words text-lg uppercase leading-none text-cream sm:text-2xl">
                {deck.meta.groupName}
              </h3>
              <p className="mt-2 line-clamp-3 text-sm text-cream/60">{deck.narrative.tagline}</p>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-4">
                <span className="font-mono-code text-xs text-peri">
                  {deck.telemetry.totalMessages.toLocaleString()} msgs • {deck.telemetry.activeMembers} members
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1.5 text-xs font-black text-ink transition-colors group-hover:bg-acid">
                  Watch
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
