/**
 * How much can we trust a source? Pure functions shared by the topic validator (tools/) and the
 * assistant server (server/). SPEC.md §16.3.
 *
 * Daily topics need a whitelisted source AND the exact quote on the page (100 %). The assistant is
 * looser: a source is kept when its trust score is at least TRUST_THRESHOLD.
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

export type TrustInput = {
  url: string;
  /** true = the quoted sentence was found on the page; false = not found; null = page not checked. */
  quoteFound: boolean | null;
};

export type TrustScore = { score: number; reasons: string[] };

/**
 * Score 0–100:
 * - base: whitelist tier A 100 · B 90 · C 80; otherwise government/international 70,
 *   university 65, any other site 40;
 * - quote found on the page: +15 for a site outside the whitelist (capped at 100);
 *   quote not found: −40; page not checked: −20;
 * - login/paywall URL: −30; not https: −10.
 */
export function scoreSource(input: TrustInput, whitelist: Whitelist): TrustScore {
  const reasons: string[] = [];
  let u: URL;
  try {
    u = new URL(input.url);
  } catch {
    return { score: 0, reasons: ['invalid URL'] };
  }
  const host = u.hostname.replace(/^www\./, '');

  const tiers = tiersForUrl(input.url, whitelist);
  let score: number;
  if (tiers.length > 0) {
    score = Math.max(...tiers.map((t) => TIER_SCORE[t]));
    reasons.push(`whitelist tier ${tiers.join('/')}`);
  } else if (/\.gov(\.[a-z]{2})?$|\.gouv\.[a-z]{2}$|\.int$/.test(host)) {
    score = 70;
    reasons.push('government or international body');
  } else if (/\.edu(\.[a-z]{2})?$|\.ac\.[a-z]{2}$/.test(host)) {
    score = 65;
    reasons.push('university');
  } else {
    score = 40;
    reasons.push('site not in the whitelist');
  }

  if (input.quoteFound === true) {
    if (tiers.length === 0) score += 15;
    reasons.push('quote found on the page');
  } else if (input.quoteFound === false) {
    score -= 40;
    reasons.push('quote not found on the page');
  } else {
    score -= 20;
    reasons.push('page not checked');
  }

  if (looksLikeLoginOrPaywall(input.url)) {
    score -= 30;
    reasons.push('login or paywall page');
  }
  if (u.protocol !== 'https:') {
    score -= 10;
    reasons.push('not https');
  }

  return { score: Math.max(0, Math.min(100, score)), reasons };
}

export function isTrusted(score: number): boolean {
  return score >= TRUST_THRESHOLD;
}
