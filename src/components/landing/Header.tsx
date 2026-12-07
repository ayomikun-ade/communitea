'use client';

import Link from 'next/link';
import { Coffee, ShieldCheck } from 'lucide-react';

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#25D366] to-amber-400 text-zinc-950 shadow-lg shadow-[#25D366]/20 transition-transform group-hover:scale-105">
            <Coffee className="h-5 w-5 stroke-[2.5]" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Communi<span className="text-[#25D366]">Tea</span>
          </span>
        </Link>

        <nav className="flex items-center gap-4 text-sm">
          <a
            href="#demos"
            className="hidden text-zinc-400 transition-colors hover:text-white sm:inline-block"
          >
            Live Examples
          </a>
          <a
            href="#how-it-works"
            className="hidden text-zinc-400 transition-colors hover:text-white sm:inline-block"
          >
            How It Works
          </a>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#25D366]/30 bg-[#25D366]/10 px-3 py-1 text-xs font-medium text-[#25D366]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>100% Local Parsing</span>
          </div>
        </nav>
      </div>
    </header>
  );
}
