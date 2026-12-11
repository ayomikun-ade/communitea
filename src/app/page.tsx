import type { Metadata } from 'next';
import { Header } from '@/components/landing/Header';
import { SiteFooter } from '@/components/brand/SiteFooter';
import { UploadZone } from '@/components/landing/UploadZone';
import { DemoShowcase } from '@/components/landing/DemoShowcase';
import { C, Orbits, Starburst, TapeBand } from '@/components/poster/motifs';
import { SlideThumb } from '@/components/poster/SlideThumb';
import { Letters, letterCount } from '@/components/poster/Letters';
import { DEMO_DECKS } from '@/lib/demo/demos';
import type { DeckJSON } from '@/lib/schema/deck';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const HEADLINE_TOP = 'Your group chat,';
const HEADLINE_BOTTOM = 'recapped.';

const STEPS = [
  {
    n: '01',
    title: 'Parsed on your device',
    desc: 'Your WhatsApp export is read inside your browser and the file is never uploaded. You can alias names and strip links and phone numbers first.',
  },
  {
    n: '02',
    title: 'Counted, not guessed',
    desc: 'Message volume, the 24-hour clock, the loudest day, reply duos, sticker rates, polls and every group rename, straight from the data.',
  },
  {
    n: '03',
    title: 'A story, ready to share',
    desc: 'Watch the story with its own soundtrack, then grab a PNG card, 3 slides of your choice and a WhatsApp summary for free. Pro adds an AI roast, a shareable link with a group quiz and the full story pack.',
  },
];

function HeroDeck() {
  const base = DEMO_DECKS['the-backchannel'];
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
        <span className="font-poster text-xl leading-none text-ink">Your</span>
        <span className="text-[9px] font-black uppercase tracking-widest text-ink">story</span>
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

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:pt-16">
            {/* anim-live: the headline drops in letter by letter (only this column, so the
                slide thumbnails beside it stay still). */}
            <div className="anim-live">
              <h1 className="font-poster text-[52px] leading-[0.92] text-cream sm:text-[76px]">
                <Letters text={HEADLINE_TOP} step={32} />
                <br />
                <span className="text-acid">
                  <Letters text={HEADLINE_BOTTOM} from={letterCount(HEADLINE_TOP)} step={32} />
                </span>
              </h1>

              <p
                className="mt-4 max-w-md text-base leading-relaxed text-cream/70 sm:text-lg"
                data-anim="rise"
                style={{ animationDelay: '450ms' }}
              >
                Drop your WhatsApp export and get a story your group will want to share.
              </p>

              <div className="mt-7" data-anim="rise" style={{ animationDelay: '560ms' }}>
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
            text="OMO • ABEG • THIS MESSAGE WAS DELETED • WHO ADDED MY MUM • SEEN 2:14AM • NOBODY MOVE •"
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

      <SiteFooter tagline="For group chats that deserve an annual audit." />
    </div>
  );
}
