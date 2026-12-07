import { Header, Logo } from '@/components/landing/Header';
import { UploadZone } from '@/components/landing/UploadZone';
import { DemoShowcase } from '@/components/landing/DemoShowcase';
import { C, Orbits, Starburst, TapeBand } from '@/components/poster/motifs';
import { SlideThumb } from '@/components/poster/SlideThumb';
import { DEMO_DECKS } from '@/lib/demo/demos';
import type { DeckJSON } from '@/lib/schema/deck';

const STEPS = [
  {
    n: '01',
    title: 'Parsed on your device',
    desc: 'Your WhatsApp .txt export is read inside your browser and the file is never uploaded. You can alias names and strip links and phone numbers first.',
  },
  {
    n: '02',
    title: 'Counted, not guessed',
    desc: 'Message volume, the 24-hour clock, the loudest day, reply duos, sticker rates, polls and every group rename, straight from the data.',
  },
  {
    n: '03',
    title: 'Ten slides, ready to share',
    desc: 'Watch the story with its own synth soundtrack, then grab a PNG card and a WhatsApp summary for free. Pro adds an AI roast, a shareable link and the full story pack.',
  },
];

function HeroDeck() {
  const base = DEMO_DECKS['gossip-zone'];
  const deck: DeckJSON = { ...base, meta: { ...base.meta, theme: 'poster-dark' } };
  return (
    <div className="relative mx-auto h-[540px] w-full max-w-[460px]">
      <div className="absolute left-0 top-16 -rotate-[9deg] shadow-2xl shadow-black/60">
        <SlideThumb deck={deck} slideIndex={1} scale={0.56} />
      </div>
      <div className="absolute right-0 top-10 rotate-[8deg] shadow-2xl shadow-black/60">
        <SlideThumb deck={deck} slideIndex={5} scale={0.56} />
      </div>
      <div className="absolute left-1/2 top-0 -translate-x-1/2 -rotate-[2deg] shadow-2xl shadow-black/70">
        <SlideThumb deck={deck} slideIndex={0} scale={0.66} />
      </div>
      <Starburst
        fill={C.green}
        className="-bottom-2 left-6 z-10 h-28 w-28"
        style={{ transform: 'rotate(-12deg)' }}
      >
        <span className="font-poster text-3xl leading-none text-ink">10</span>
        <span className="text-[9px] font-black uppercase tracking-widest text-ink">slides</span>
      </Starburst>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <Orbits className="-left-40 -top-24 h-[520px] w-[520px] opacity-25" />

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-16">
            <div>
              <span className="inline-flex items-center rounded-full border border-cream/20 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-peri">
                WhatsApp group chat recap • no login
              </span>

              <h1 className="font-poster mt-5 text-[52px] leading-[0.92] text-cream sm:text-[76px]">
                Your group chat,
                <br />
                <span className="text-acid">Spilled.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-cream/70 sm:text-lg">
                Drop your WhatsApp export and turn months of receipts, roasts and 3AM meltdowns into a
                ten-slide story your group will actually open.
              </p>

              <div className="mt-8">
                <UploadZone />
              </div>
            </div>

            <div className="hidden lg:block">
              <HeroDeck />
            </div>
          </div>
        </section>

        {/* Tape bands */}
        <section className="relative h-36 overflow-hidden" aria-hidden>
          <TapeBand
            text="OMO • ABEG • THIS MESSAGE WAS DELETED • WHO ADDED MUMMY • SEEN 2:14AM • NOBODY MOVE •"
            bg={C.cobalt}
            fg={C.cream}
            rotate={-3}
            top="22%"
            className="py-3 text-2xl"
          />
          <TapeBand
            text="3AM MELTDOWNS • GROUP RENAMES • POLLS • DUOS • STICKER MENACES • RECEIPTS •"
            bg={C.green}
            fg={C.ink}
            rotate={2.5}
            top="42%"
            className="py-3 text-2xl shadow-xl"
          />
        </section>

        <DemoShowcase />

        {/* How it works */}
        <section id="how-it-works" className="relative overflow-hidden bg-cobalt">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="font-poster text-4xl text-cream sm:text-5xl">
              How it <span className="text-acid">works</span>
            </h2>
            <div className="mt-10 grid gap-10 md:grid-cols-3">
              {STEPS.map((s) => (
                <div key={s.n}>
                  <p className="font-poster text-6xl leading-none text-acid">{s.n}</p>
                  <h3 className="font-poster mt-4 text-xl text-cream">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-cream/80">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-cream/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 sm:flex-row sm:px-6">
          <Logo size="sm" />
          <p className="text-xs text-cream/50">Built for group chats that deserve an annual audit.</p>
        </div>
      </footer>
    </div>
  );
}
