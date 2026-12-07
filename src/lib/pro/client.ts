/**
 * Browser-side memory for Pro Passes and published links (localStorage, per device).
 * The server is the source of truth for whether a pass is paid; this just remembers
 * which reference to send, and keeps delete tokens so a refresh doesn't orphan a link.
 */

export interface ProPass {
  reference: string;
  /** Chat the pass was bought for (see chatFingerprint). */
  fingerprint: string;
}

export interface PublishedLink {
  id: string;
  url: string;
  deleteToken: string;
  expiresAt: string | null;
}

const PASSES_KEY = 'communitea:pro-passes:v1';
const LINKS_KEY = 'communitea:published-links:v1';
const PENDING_KEY = 'communitea:pending-checkout:v1';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked/full: Pro still works for this page view
  }
}

export function loadPass(fingerprint: string): ProPass | null {
  return read<ProPass[]>(PASSES_KEY, []).find((p) => p.fingerprint === fingerprint) ?? null;
}

export function savePass(pass: ProPass): void {
  const others = read<ProPass[]>(PASSES_KEY, []).filter((p) => p.fingerprint !== pass.fingerprint);
  write(PASSES_KEY, [...others, pass]);
}

/** Remembered across the redirect to the payment page, so we know which chat the payment was for. */
export function savePendingCheckout(fingerprint: string): void {
  write(PENDING_KEY, { fingerprint });
}

export function takePendingCheckout(): string | null {
  const pending = read<{ fingerprint?: string } | null>(PENDING_KEY, null);
  try {
    window.localStorage.removeItem(PENDING_KEY);
  } catch {
    // ignore
  }
  return pending?.fingerprint ?? null;
}

export function loadPublishedLink(fingerprint: string): PublishedLink | null {
  const all = read<Record<string, PublishedLink>>(LINKS_KEY, {});
  const link = all[fingerprint];
  if (!link) return null;
  if (link.expiresAt && new Date(link.expiresAt).getTime() <= Date.now()) return null;
  return link;
}

export function savePublishedLink(fingerprint: string, link: PublishedLink | null): void {
  const all = read<Record<string, PublishedLink>>(LINKS_KEY, {});
  if (link) all[fingerprint] = link;
  else delete all[fingerprint];
  write(LINKS_KEY, all);
}
