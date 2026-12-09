import Link from 'next/link';
import { Logo } from '@/components/landing/Header';
import { SITE } from '@/lib/site';

/** Footer with the legal links and the "Built by" credit. */
export function SiteFooter({ tagline }: { tagline?: string }) {
  return (
    <footer className="border-t border-cream/10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs sm:flex-row sm:px-6">
        <div className="flex flex-col items-center gap-2 sm:items-start">
          <Link href="/" className="transition-opacity hover:opacity-80">
            <Logo size="sm" />
          </Link>
          {tagline && <p className="text-cream/50">{tagline}</p>}
        </div>
        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-semibold">
          <Link href="/privacy" className="text-cream/60 transition-colors hover:text-cream">
            Privacy
          </Link>
          <Link href="/terms" className="text-cream/60 transition-colors hover:text-cream">
            Terms &amp; refunds
          </Link>
          <BuiltBy />
        </nav>
      </div>
    </footer>
  );
}

/** "Built by Ayomikun", linking to the creator's site. */
export function BuiltBy({ className = '' }: { className?: string }) {
  return (
    <a
      href={SITE.creator.url}
      target="_blank"
      rel="noopener"
      className={`text-cream/60 transition-colors hover:text-cream ${className}`}
    >
      Built by <span className="font-bold text-acid">{SITE.creator.name}</span>
    </a>
  );
}
