/** Who runs CommuniTea and how to reach them. Shown in the footer and the legal pages. */
export const SITE = {
  name: 'CommuniTea',
  creator: { name: 'Ayomikun', url: 'https://www.ayomikun.me/' },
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
