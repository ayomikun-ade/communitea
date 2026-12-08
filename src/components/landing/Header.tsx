import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export function Logo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const dot = size === 'sm' ? 'h-7 w-7 text-[9px]' : 'h-9 w-9 text-[11px]';
  const word = size === 'sm' ? 'text-base' : 'text-lg';
  return (
    <span className="flex items-center gap-2.5">
      <span className={`font-poster flex items-center justify-center rounded-full bg-acid text-ink ${dot}`}>
        CT
      </span>
      <span className={`font-poster tracking-tight text-cream ${word}`}>CommuniTea</span>
    </span>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-cream/10 bg-ink/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="transition-opacity hover:opacity-80">
          <Logo />
        </Link>

        <nav className="flex items-center gap-5 text-sm font-semibold">
          <a href="#demos" className="hidden text-cream/60 transition-colors hover:text-cream sm:inline-block">
            Examples
          </a>
          <a
            href="#how-it-works"
            className="hidden text-cream/60 transition-colors hover:text-cream sm:inline-block"
          >
            How it works
          </a>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 px-3 py-1 text-xs text-cream/80">
            <ShieldCheck className="h-3.5 w-3.5 text-acid" />
            Parsed on your device
          </span>
        </nav>
      </div>
    </header>
  );
}
