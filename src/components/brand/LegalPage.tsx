import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft } from '@/components/ui/icons';
import { Logo } from '@/components/landing/Header';
import { SiteFooter } from './SiteFooter';
import { SITE } from '@/lib/site';

/** Shared layout for the privacy policy and terms: readable prose on the poster palette. */
export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-cream/10 bg-ink/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center px-4 py-3.5 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2 transition-opacity hover:opacity-80">
            <ArrowLeft className="h-4 w-4 text-cream/60" />
            <Logo size="sm" />
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="font-poster text-4xl leading-[0.95] text-cream sm:text-5xl">{title}</h1>
        <p className="mt-3 text-xs font-bold uppercase tracking-widest text-peri">
          Last updated {SITE.legalUpdated}
        </p>
        <div className="mt-6 rounded-3xl border border-acid/30 bg-acid/10 p-5 text-sm leading-relaxed text-cream">
          {intro}
        </div>
        <div className="legal-prose mt-10 space-y-10">{children}</div>
      </main>

      <SiteFooter />
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-poster text-xl text-cream sm:text-2xl">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-cream/80">{children}</div>
    </section>
  );
}

export function List({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5 marker:text-acid">{children}</ul>;
}

export function A({ href, children }: { href: string; children: ReactNode }) {
  const external = /^https?:|^mailto:/.test(href);
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener' } : {})}
      className="font-semibold text-acid underline-offset-2 hover:underline"
    >
      {children}
    </a>
  );
}
