/**
 * Pure, network-free checks used by tools/validate-topics.ts (SPEC.md §9 step 3).
 * Kept separate so they can be unit-tested.
 */
import { topicSchema, wordCount, type Topic } from '../../content/schema';

export type Issue = { file: string; path: string; reason: string };

export type Whitelist = { A: string[]; B: string[]; C: string[]; D: string[] };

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
    .replace(/[\s   ]+/g, ' ')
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
export function tiersForUrl(url: string, whitelist: Whitelist): ('A' | 'B' | 'C')[] {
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

const UNIVERSITY_ENTRIES = new Set([
  'edu',
  'epfl.ch',
  'ethz.ch',
  'unil.ch',
  'ox.ac.uk',
  'cam.ac.uk',
]);

/** URLs that look like a login or paywall page. */
export function looksLikeLoginOrPaywall(url: string): boolean {
  return /login|signin|sign-in|subscribe|paywall/i.test(url);
}

export function isWhitelistedChannel(name: string, whitelist: Whitelist): boolean {
  const n = normalizeText(name);
  return whitelist.D.some((c) => normalizeText(c) === n);
}

/** Every Claim of a topic with its path, e.g. "summary[3]". */
export function claimsOf(t: Topic): { path: string; claim: Topic['hook'] }[] {
  return [
    { path: 'hook', claim: t.hook },
    ...t.summary.map((claim, i) => ({ path: `summary[${i}]`, claim })),
    ...t.facts.map((claim, i) => ({ path: `facts[${i}]`, claim })),
    ...t.quiz.map((q, i) => ({ path: `quiz[${i}].explanation`, claim: q.explanation })),
  ];
}

/** Schema + file name + whitelist/DOI rules. Returns the parsed topic when the schema passes. */
export function mechanicalChecks(
  file: string,
  raw: unknown,
  whitelist: Whitelist,
): { topic: Topic | null; issues: Issue[]; warnings: Issue[] } {
  const issues: Issue[] = [];
  const warnings: Issue[] = [];
  const parsed = topicSchema.safeParse(raw);
  if (!parsed.success) {
    for (const i of parsed.error.issues) {
      issues.push({ file, path: i.path.join('.') || '(root)', reason: i.message });
    }
    return { topic: null, issues, warnings };
  }
  const t = parsed.data;

  const expected = `day-${String(t.day).padStart(2, '0')}-${t.slug}.json`;
  if (file !== expected) {
    issues.push({ file, path: '(file)', reason: `file name should be ${expected}` });
  }

  const words = t.summary.reduce((n, c) => n + wordCount(c.text), 0);
  if (words < 150 || words > 200) {
    issues.push({ file, path: 'summary', reason: `${words} words (150-200)` });
  }

  const publishers = new Set(t.sources.map((s) => s.publisher));
  if (t.sources.length < 3 || t.sources.length > 8) {
    warnings.push({ file, path: 'sources', reason: `${t.sources.length} sources (3-8 expected)` });
  }
  if (publishers.size < 2) {
    warnings.push({ file, path: 'sources', reason: 'fewer than 2 different publishers' });
  }

  t.sources.forEach((s, i) => {
    const tiers = tiersForUrl(s.url, whitelist);
    if (!tiers.includes(s.tier)) {
      issues.push({
        file,
        path: `sources[${i}]`,
        reason: tiers.length
          ? `domain is whitelisted as tier ${tiers.join('/')}, not ${s.tier}`
          : `domain not in the whitelist (${s.url})`,
      });
    }
    // Generic university domains are allowed for department/museum/research pages only;
    // institutions listed by name (e.g. mit.edu, plato.stanford.edu) are not concerned.
    const host = new URL(s.url).hostname;
    const named = [...whitelist.A, ...whitelist.B, ...whitelist.C].filter(
      (e) => !UNIVERSITY_ENTRIES.has(e) && (host === e || host.endsWith(`.${e}`)),
    );
    if (
      named.length === 0 &&
      /\.edu$|epfl\.ch|ethz\.ch|unil\.ch|ox\.ac\.uk|cam\.ac\.uk/.test(host)
    ) {
      warnings.push({
        file,
        path: `sources[${i}]`,
        reason: 'university domain: check it is a department/museum/research-unit page',
      });
    }
    if (looksLikeLoginOrPaywall(s.url)) {
      issues.push({ file, path: `sources[${i}]`, reason: 'URL looks like a login/paywall page' });
    }
  });

  const ddTiers = tiersForUrl(t.deepDive.url, whitelist);
  if (ddTiers.length === 0) {
    issues.push({ file, path: 'deepDive.url', reason: 'domain not in the whitelist' });
  }

  const sorted = [...t.quiz.map((q) => q.correctIndex)];
  if (new Set(sorted).size === 1) {
    warnings.push({ file, path: 'quiz', reason: 'correctIndex is the same for all 5 questions' });
  }

  if (!isWhitelistedChannel(t.video.channelName, whitelist)) {
    issues.push({
      file,
      path: 'video.channelName',
      reason: `"${t.video.channelName}" is not a tier-D channel`,
    });
  }

  return { topic: t, issues, warnings };
}
