/**
 * How much can we trust a source? Pure functions used by the topic validator (tools/lib/topicChecks.ts)
 * and by the companion (topicAssistant.ts). SPEC.md §9 and §16.3.
 *
 * Daily topics need a whitelisted source AND the exact quote on the page. The companion says a source
 * aloud only when its trust score (the whitelist tier score) is at least TRUST_THRESHOLD.
 */

export type Whitelist = { A: string[]; B: string[]; C: string[]; D: string[] };

export type Tier = 'A' | 'B' | 'C';

/** Lowercase, unify quotes/dashes/spaces, drop soft hyphens, collapse whitespace. */
export function normalizeText(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/­/g, '')
    .replace(/[‘’‚‛′`´]/g, "'")
    .replace(/[“”„‟″«»]/g, '"')
    .replace(/[‐‑‒–—―−]/g, '-')
    .replace(/…/g, '...')
    .replace(/[\s   ]+/g, ' ')
    .trim();
}

/**
 * Is the quote in the page text? Exact match after normalisation; as a fallback, also without any
 * whitespace (HTML extraction sometimes glues words across tags or PDF line breaks).
 */
export function quoteInText(quote: string, pageText: string): boolean {
  const q = normalizeText(quote);
  const t = normalizeText(pageText);
  if (t.includes(q)) return true;
  const strip = (s: string) => s.replace(/\s+/g, '');
  return strip(t).includes(strip(q));
}

/** Which tier(s) list this URL's domain. Subdomains of a listed domain match. */
export function tiersForUrl(url: string, whitelist: Whitelist): Tier[] {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return [];
  }
  const host = u.hostname.replace(/^www\./, '');
  const hostPath = `${host}${u.pathname}`;
  const matches = (entry: string) =>
    entry.includes('/') ? hostPath.startsWith(entry) : host === entry || host.endsWith(`.${entry}`);
  return (['A', 'B', 'C'] as const).filter((t) => whitelist[t].some(matches));
}

/** URLs that look like a login or paywall page. */
export function looksLikeLoginOrPaywall(url: string): boolean {
  return /login|signin|sign-in|subscribe|paywall/i.test(url);
}

/** A source is used by the assistant only from this score (out of 100). */
export const TRUST_THRESHOLD = 80;

/** Base score of a whitelisted source. A verified topic source (quote found on the page) keeps it. */
export const TIER_SCORE: Record<Tier, number> = { A: 100, B: 90, C: 80 };

export function isTrusted(score: number): boolean {
  return score >= TRUST_THRESHOLD;
}
