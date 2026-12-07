import { Cpu, Lock, Share2, Sparkles } from 'lucide-react';
import { Header } from '@/components/landing/Header';
import { UploadZone } from '@/components/landing/UploadZone';
import { DemoShowcase } from '@/components/landing/DemoShowcase';

const STEPS = [
  {
    icon: Lock,
    title: '1. Local Web Worker Parsing',
    desc: 'Your WhatsApp .txt file is parsed right inside your browser. Zero server uploads, optional name aliasing & PII scrubbing.',
  },
  {
    icon: Cpu,
    title: '2. Deterministic Telemetry',
    desc: 'Instant counts, 24-hour clock, loudest day, reply-adjacency duos, sticker rates, polls, and group rename history.',
  },
  {
    icon: Share2,
    title: '3. Interactive Deck & Receipt',
    desc: 'Watch a 10-slide Neobrutalist story with Web Audio synth grooves, copy the WhatsApp receipt, or export an offline .html.',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-5xl px-4 pt-12 pb-8 text-center sm:px-6 sm:pt-16">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-xs font-medium text-zinc-300">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>WhatsApp Group Chat Wrapped • Zero Login Required</span>
          </div>

          <h1 className="font-display mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            Every receipt, roast &amp; 3AM meltdown —{' '}
            <span className="bg-gradient-to-r from-[#25D366] via-emerald-300 to-amber-400 bg-clip-text text-transparent">
              Wrapped.
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base text-zinc-400 sm:text-lg">
            Drop your WhatsApp group export and turn months of chaos into an interactive story deck,
            member dossiers, and a shareable group receipt in seconds.
          </p>

          <div className="mx-auto mt-8 max-w-2xl text-left">
            <UploadZone />
          </div>
        </section>

        {/* Live Examples */}
        <DemoShowcase />

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.title} className="glass-panel rounded-2xl p-6">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#25D366]/15 text-[#25D366] border border-[#25D366]/30">
                  <s.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 py-6 text-center text-xs text-zinc-500">
        CommuniTea — Built for group chats that deserve an annual audit.
      </footer>
    </div>
  );
}
