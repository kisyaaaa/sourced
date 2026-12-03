/**
 * Mechanical topic validation — no AI, deterministic (SPEC.md §9 step 3).
 *
 *   npx tsx tools/validate-topics.ts            all topics
 *   npx tsx tools/validate-topics.ts 1 2 12     only these days
 *   --offline    schema/whitelist checks only (no network)
 *   --no-write   do not touch the topic files (report only)
 *
 * Writes content/reports/validation-YYYY-MM-DD.md and sets `verification` in each checked file
 * (pass / fail). Exit code 1 if anything fails or needs a manual check.
 *
 * Sites that block scripts are never auto-passed: they are reported as "verify in browser".
 * After checking such a page yourself, add its URL to content/manual-checks.json:
 *   { "https://…": { "checkedOn": "2026-11-20", "note": "quotes found in browser" } }
 */
import fs from 'node:fs';
import path from 'node:path';

import * as cheerio from 'cheerio';
import { PDFParse } from 'pdf-parse';

import type { Topic } from '../content/schema';
import {
  claimsOf,
  isWhitelistedChannel,
  looksLikeLoginOrPaywall,
  mechanicalChecks,
  normalizeText,
  quoteInText,
  type Issue,
  type Whitelist,
} from './lib/topicChecks';

const root = path.join(__dirname, '..');
const topicsDir = path.join(root, 'content', 'topics');
const reportsDir = path.join(root, 'content', 'reports');
const whitelist: Whitelist = JSON.parse(
  fs.readFileSync(path.join(root, 'content', 'whitelist.json'), 'utf8'),
);
const manualPath = path.join(root, 'content', 'manual-checks.json');
const manual: Record<string, { checkedOn: string; note?: string }> = fs.existsSync(manualPath)
  ? JSON.parse(fs.readFileSync(manualPath, 'utf8'))
  : {};

const args = process.argv.slice(2);
const offline = args.includes('--offline');
const noWrite = args.includes('--no-write');
const days = new Set(args.filter((a) => /^\d+$/.test(a)).map(Number));

const TIMEOUT_MS = 15_000;
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const API_UA = 'SourcedTopicValidator/1.0';
const today = new Date().toISOString().slice(0, 10);

// ---------- network helpers ----------

type Page =
  | { ok: true; text: string; finalUrl: string }
  | { ok: false; kind: 'blocked' | 'error'; reason: string };

const pageCache = new Map<string, Promise<Page>>();

async function fetchPage(url: string): Promise<Page> {
  let res: Response;
  try {
    res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en,fr;q=0.8',
      },
    });
  } catch (e) {
    return { ok: false, kind: 'error', reason: `fetch failed (${(e as Error).message})` };
  }
  if (res.status === 401 || res.status === 403 || res.status === 429) {
    return {
      ok: false,
      kind: 'blocked',
      reason: `fetch blocked (HTTP ${res.status}) — verify in browser`,
    };
  }
  if (res.status !== 200) return { ok: false, kind: 'error', reason: `HTTP ${res.status}` };
  if (looksLikeLoginOrPaywall(res.url)) {
    return { ok: false, kind: 'error', reason: `redirected to a login/paywall page (${res.url})` };
  }
  const type = res.headers.get('content-type') ?? '';
  try {
    if (type.includes('pdf') || res.url.toLowerCase().endsWith('.pdf')) {
      const parser = new PDFParse({ data: new Uint8Array(await res.arrayBuffer()) });
      const { text } = await parser.getText();
      await parser.destroy();
      return { ok: true, text, finalUrl: res.url };
    }
    const text = htmlToText(await res.text());
    // A truncated article behind a subscription is not a free source, even if the quote is in the teaser.
    if (
      /subscribe to (continue|read)|sign in to (continue|read)|log in to (continue|read)/i.test(
        text,
      )
    ) {
      return {
        ok: false,
        kind: 'error',
        reason: 'paywall: page says "subscribe/sign in to continue reading"',
      };
    }
    return { ok: true, text, finalUrl: res.url };
  } catch (e) {
    return { ok: false, kind: 'error', reason: `could not extract text (${(e as Error).message})` };
  }
}

function htmlToText(html: string): string {
  const $ = cheerio.load(html);
  $('script, style, noscript, svg, template').remove();
  // Keep words of neighbouring blocks apart.
  $(
    'p, div, li, br, h1, h2, h3, h4, h5, h6, td, th, section, article, blockquote, dd, dt, figcaption',
  ).each((_, el) => {
    $(el).append(' ');
  });
  return $('body').text();
}

function getPage(url: string): Promise<Page> {
  let p = pageCache.get(url);
  if (!p) {
    p = fetchPage(url);
    pageCache.set(url, p);
  }
  return p;
}

async function getJson(url: string): Promise<{ status: number; body: unknown }> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'User-Agent': API_UA, Accept: 'application/json' },
    });
    const body = res.status === 200 ? await res.json() : null;
    return { status: res.status, body };
  } catch {
    return { status: 0, body: null };
  }
}

/** DOI exists on doi.org (Handle API, no publisher page needed). */
async function doiResolves(doi: string): Promise<boolean> {
  const { status, body } = await getJson(`https://doi.org/api/handles/${encodeURI(doi)}`);
  return status === 200 && (body as { responseCode?: number } | null)?.responseCode === 1;
}

/** Crossref retraction/withdrawal check: 'retracted' | 'ok' | 'manual'. */
async function retractionStatus(doi: string): Promise<'retracted' | 'ok' | 'manual'> {
  const { status, body } = await getJson(`https://api.crossref.org/works/${encodeURI(doi)}`);
  if (status !== 200 || !body) return 'manual';
  const msg = (body as { message?: Record<string, unknown> }).message ?? {};
  const blob = JSON.stringify([msg['updated-by'], msg['update-to'], msg.relation, msg.title]);
  return /retract|withdraw/i.test(blob) ? 'retracted' : 'ok';
}

async function checkVideo(t: Topic): Promise<string[]> {
  const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(t.video.url)}&format=json`;
  const { status, body } = await getJson(url);
  if (status !== 200 || !body) {
    return [`oEmbed HTTP ${status}: video removed, private or not embeddable`];
  }
  const o = body as { author_name?: string; title?: string };
  const out: string[] = [];
  if (!o.author_name || !isWhitelistedChannel(o.author_name, whitelist)) {
    out.push(`channel on YouTube is "${o.author_name}", not a tier-D channel`);
  } else if (normalizeText(o.author_name) !== normalizeText(t.video.channelName)) {
    out.push(`channelName "${t.video.channelName}" differs from YouTube ("${o.author_name}")`);
  }
  return out;
}

async function pool<T>(items: T[], size: number, run: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.min(size, queue.length) }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) await run(item);
    }),
  );
}

// ---------- per topic ----------

type Result = {
  file: string;
  issues: Issue[];
  manual: Issue[];
  warnings: Issue[];
  notes: string[];
};

async function validateFile(file: string): Promise<Result> {
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(topicsDir, file), 'utf8'));
  const { topic, issues, warnings } = mechanicalChecks(file, raw, whitelist);
  const result: Result = { file, issues, manual: [], warnings, notes: [] };
  if (!topic || offline) return result;

  // Sources: fetch once each, then look for every quote that cites it.
  const sourceById = new Map(topic.sources.map((s) => [s.id, s]));
  const pages = new Map<string, Page>();
  await pool(topic.sources, 4, async (s) => {
    pages.set(s.id, await getPage(s.url));
  });

  topic.sources.forEach((s, i) => {
    const page = pages.get(s.id);
    if (page && !page.ok) {
      const m = manual[s.url];
      if (m) result.notes.push(`sources[${i}] verified in browser on ${m.checkedOn}`);
      else
        (page.kind === 'blocked' ? result.manual : result.issues).push({
          file,
          path: `sources[${i}]`,
          reason: page.reason,
        });
    }
  });

  for (const { path: p, claim } of claimsOf(topic)) {
    claim.citations.forEach((c, ci) => {
      const source = sourceById.get(c.source);
      const page = pages.get(c.source);
      if (!source || !page || !page.ok) return; // reported above
      if (quoteInText(c.quote, page.text)) return;
      if (manual[source.url]) return;
      const hint =
        normalizeText(page.text).length < 2000
          ? ' (page text is very short: it may need JavaScript — verify in browser)'
          : '';
      const sameUrl = (a: string, b: string) => a.replace(/\/+$/, '') === b.replace(/\/+$/, '');
      const moved = sameUrl(page.finalUrl, source.url)
        ? ''
        : ` (the page now redirects to ${page.finalUrl}: it may have moved or been removed)`;
      (hint ? result.manual : result.issues).push({
        file,
        path: `${p}.citations[${ci}]`,
        reason: `quote not found on ${source.url}${moved}${hint}: "${c.quote.slice(0, 80)}${c.quote.length > 80 ? '…' : ''}"`,
      });
    });
  }

  // DOIs: sources and deep dive.
  const dois = new Map<string, string>();
  topic.sources.forEach((s, i) => s.doi && dois.set(s.doi, `sources[${i}].doi`));
  if (topic.deepDive.doi) dois.set(topic.deepDive.doi, 'deepDive.doi');
  for (const [doi, p] of dois) {
    if (!(await doiResolves(doi))) {
      result.issues.push({ file, path: p, reason: `DOI ${doi} does not resolve on doi.org` });
      continue;
    }
    const r = await retractionStatus(doi);
    if (r === 'retracted')
      result.issues.push({
        file,
        path: p,
        reason: `DOI ${doi}: retraction/withdrawal notice on Crossref`,
      });
    if (r === 'manual')
      result.manual.push({
        file,
        path: p,
        reason: `DOI ${doi}: Crossref has no record — check retractiondatabase.org`,
      });
  }

  for (const reason of await checkVideo(topic)) result.issues.push({ file, path: 'video', reason });
  return result;
}

// ---------- main ----------

async function main() {
  const files = fs
    .readdirSync(topicsDir)
    .filter((f) => f.endsWith('.json'))
    .filter((f) => days.size === 0 || days.has(Number(f.slice(4, 6))))
    .sort();

  // Days must be unique across files.
  const seen = new Map<number, string>();
  const dupes: Issue[] = [];
  for (const f of fs.readdirSync(topicsDir).filter((x) => x.endsWith('.json'))) {
    const d = Number(f.slice(4, 6));
    if (seen.has(d))
      dupes.push({ file: f, path: '(file)', reason: `day ${d} also in ${seen.get(d)}` });
    seen.set(d, f);
  }

  console.log(`Validating ${files.length} topic file(s)${offline ? ' (offline)' : ''}…`);
  const results: Result[] = [];
  for (const f of files) {
    process.stdout.write(`  ${f} … `);
    const r = await validateFile(f);
    r.issues.push(...dupes.filter((d) => d.file === f));
    results.push(r);
    console.log(
      r.issues.length ? `FAIL (${r.issues.length})` : r.manual.length ? 'MANUAL CHECK' : 'pass',
    );
  }

  // Write verification into the files (not in offline mode: it would pass unchecked quotes).
  if (!noWrite && !offline) {
    for (const r of results) {
      const file = path.join(topicsDir, r.file);
      const json = JSON.parse(fs.readFileSync(file, 'utf8'));
      const pass = r.issues.length === 0 && r.manual.length === 0;
      json.verification = { checkedOn: today, status: pass ? 'pass' : 'fail' };
      fs.writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`);
    }
  }

  const line = (i: Issue) => `- \`${i.file}\` · \`${i.path}\` · ${i.reason}`;
  const passed = results.filter((r) => !r.issues.length && !r.manual.length);
  const md = [
    `# Topic validation — ${today}`,
    '',
    `Mode: ${offline ? 'offline (schema and whitelist only — quotes NOT checked)' : 'full (network)'}.`,
    `Checked: ${results.length} · pass: ${passed.length} · fail: ${results.filter((r) => r.issues.length).length} · manual check: ${results.filter((r) => !r.issues.length && r.manual.length).length}`,
    '',
    '## Failures',
    ...(results.flatMap((r) => r.issues).map(line).length
      ? results.flatMap((r) => r.issues).map(line)
      : ['None.']),
    '',
    '## Verify in browser (never auto-passed)',
    ...(results.flatMap((r) => r.manual).map(line).length
      ? results.flatMap((r) => r.manual).map(line)
      : ['None.']),
    '',
    '## Warnings (do not block)',
    ...(results.flatMap((r) => r.warnings).map(line).length
      ? results.flatMap((r) => r.warnings).map(line)
      : ['None.']),
    '',
    '## Notes',
    ...(results.flatMap((r) => r.notes.map((n) => `- \`${r.file}\` · ${n}`)).length
      ? results.flatMap((r) => r.notes.map((n) => `- \`${r.file}\` · ${n}`))
      : ['None.']),
    '',
    '## Passed',
    ...(passed.length ? passed.map((r) => `- \`${r.file}\``) : ['None.']),
    '',
  ].join('\n');

  fs.mkdirSync(reportsDir, { recursive: true });
  // Partial or offline runs get their own file so they never overwrite the full daily report.
  const suffix =
    (days.size ? `-days-${[...days].sort((a, b) => a - b).join('-')}` : '') +
    (offline ? '-offline' : '');
  const reportFile = path.join(reportsDir, `validation-${today}${suffix}.md`);
  fs.writeFileSync(reportFile, md);
  console.log(`\nReport: ${path.relative(root, reportFile)}`);
  console.log(`pass ${passed.length} / ${results.length}`);
  process.exit(passed.length === results.length ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
