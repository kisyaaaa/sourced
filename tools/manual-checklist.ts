/**
 * Builds a browser checklist from the latest full validation report (SPEC.md §9):
 * every source the validator could not open, with the exact quotes to look for (Ctrl+F).
 *   npx tsx tools/manual-checklist.ts
 * After checking, add the URLs that are OK to content/manual-checks.json, then run npm run validate.
 */
import fs from 'node:fs';
import path from 'node:path';

import { topicSchema } from '../content/schema';
import { claimsOf } from './lib/topicChecks';

const root = path.join(__dirname, '..');
const reportsDir = path.join(root, 'content', 'reports');
const topicsDir = path.join(root, 'content', 'topics');

const reports = fs
  .readdirSync(reportsDir)
  .filter((f) => /^validation-\d{4}-\d{2}-\d{2}\.md$/.test(f))
  .sort();
const latest = reports[reports.length - 1];
if (!latest) {
  console.error('No full validation report found: run npm run validate first.');
  process.exit(1);
}
const report = fs.readFileSync(path.join(reportsDir, latest), 'utf8');
const section = report.split('## Verify in browser')[1]?.split('\n## ')[0] ?? '';
const manual: Record<string, unknown> = JSON.parse(
  fs.readFileSync(path.join(root, 'content', 'manual-checks.json'), 'utf8'),
);

// url -> { reason, uses: [{ file, path, quote }] }
const byUrl = new Map<
  string,
  { reason: string; uses: { file: string; where: string; quote: string }[] }
>();
for (const m of section.matchAll(/^- `([^`]+)` · `sources\[(\d+)\]` · (.*)$/gm)) {
  const [, file, idx, reason] = m;
  if (!file || !idx) continue;
  const topic = topicSchema.parse(JSON.parse(fs.readFileSync(path.join(topicsDir, file), 'utf8')));
  const source = topic.sources[Number(idx)];
  if (!source || manual[source.url]) continue;
  const entry = byUrl.get(source.url) ?? { reason: reason ?? '', uses: [] };
  for (const { path: p, claim } of claimsOf(topic)) {
    claim.citations
      .filter((c) => c.source === source.id)
      .forEach((c) => entry.uses.push({ file, where: p, quote: c.quote }));
  }
  byUrl.set(source.url, entry);
}

const lines = [
  `# Browser checklist — from ${latest}`,
  '',
  'For each page: open it, press **Ctrl+F**, paste each quote (or its first words) and confirm it is in the',
  'main text. A page passes only if **every** quote is there and the page is free (no login, no paywall).',
  'Then add the pages that passed to `content/manual-checks.json` and run `npm run validate`.',
  '',
  `Pages to check: **${byUrl.size}** · quotes: **${[...byUrl.values()].reduce((n, e) => n + e.uses.length, 0)}**`,
  '',
];
let n = 0;
for (const [url, e] of byUrl) {
  n += 1;
  lines.push(`## ${n}. ${url}`, '', `Why: ${e.reason}`, '');
  for (const u of e.uses) lines.push(`- [ ] \`${u.file}\` · ${u.where}`, `  > ${u.quote}`);
  lines.push('');
}

const out = path.join(reportsDir, 'browser-checklist.md');
fs.writeFileSync(out, lines.join('\n'));
console.log(`Wrote ${path.relative(root, out)}: ${byUrl.size} page(s) to check.`);
