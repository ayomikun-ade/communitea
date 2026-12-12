/**
 * Catches email typos before checkout. A typo like "you@gmail.cm" is a perfectly valid
 * address format, so the payment provider used to reject it and the buyer saw a vague
 * "checkout failed". Shared by the checkout form and the checkout API.
 */

export type EmailCheck =
  { ok: true; email: string } | { ok: false; error: string; suggestion?: string };

/** Real mail domains people use most. An exact match is always fine. */
const KNOWN_DOMAINS = [
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'yahoo.fr',
  'ymail.com',
  'rocketmail.com',
  'outlook.com',
  'hotmail.com',
  'hotmail.co.uk',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'mail.com',
  'email.com',
  'hotmail.fr',
  'outlook.fr',
  'live.co.uk',
  'yahoo.ca',
  'gmx.com',
  'zoho.com',
  'yandex.com',
];

/** Typos of ".com" at the end of any domain. */
const COM_TYPOS = ['con', 'cmo', 'comm', 'vom', 'xom', 'cpm', 'ocm', 'om', 'co,', 'c0m'];

const FORMAT_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

/** Edit distance with swapped neighbours counted as one edit ("gmial" → "gmail"). */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

export function checkEmail(raw: string): EmailCheck {
  const email = raw.trim();
  if (!email) return { ok: false, error: 'Enter your email for the receipt.' };
  if (!FORMAT_RE.test(email) || email.includes('..')) {
    return { ok: false, error: 'That doesn’t look like an email address. Check it and try again.' };
  }
  const at = email.lastIndexOf('@');
  const local = email.slice(0, at);
  const domain = email.slice(at + 1).toLowerCase();
  if (KNOWN_DOMAINS.includes(domain)) return { ok: true, email: `${local}@${domain}` };

  // "gmail.cm", "gmial.com", "yahooo.com": one letter off a common provider. (Two letters
  // would catch real domains too, like hotmart.com.)
  let best = KNOWN_DOMAINS.find((known) => distance(domain, known) === 1);
  // Gmail and iCloud only have one domain each, so "gmail.co" or "icloud.ng" is a typo.
  const label = domain.split('.')[0];
  if (!best && (label === 'gmail' || label === 'icloud')) best = `${label}.com`;
  // "company.con": the ".com" itself is misspelt.
  if (!best) {
    const dot = domain.lastIndexOf('.');
    if (COM_TYPOS.includes(domain.slice(dot + 1))) best = `${domain.slice(0, dot)}.com`;
  }
  if (best) {
    const suggestion = `${local}@${best}`;
    return { ok: false, error: `Did you mean ${suggestion}?`, suggestion };
  }
  return { ok: true, email };
}
