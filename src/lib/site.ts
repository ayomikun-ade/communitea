/** Who runs LetsRecap and how to reach them. Shown in the footer and the legal pages. */
export const SITE = {
  name: 'LetsRecap',
  /** Public address. NEXT_PUBLIC_APP_URL wins; production falls back to the live domain. */
  url: (
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.NODE_ENV === 'production' ? 'https://letsrecap.xyz' : 'http://localhost:3000')
  ).replace(/\/$/, ''),
  creator: { name: 'Ayomikun', url: 'https://www.ayomikun.me/' },
  /** Tip jar, linked from the footer and the end of every story. */
  tipUrl: 'https://buymeamalt.com/@ayomikunade',
  /** Optional support inbox. Without it, contact links go to the creator's website. */
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || null,
  legalUpdated: '10 December 2026',
};

/** Where people should write to (support email if set, otherwise the creator's site). */
export function contactHref(subject?: string): string {
  if (!SITE.supportEmail) return SITE.creator.url;
  return `mailto:${SITE.supportEmail}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
}

export function contactLabel(): string {
  return SITE.supportEmail ?? 'ayomikun.me';
}
