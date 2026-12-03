import fs from 'node:fs';
import path from 'node:path';

import { topicSchema } from '@content/schema';

import { SEASON_CATEGORY_COUNTS, SEASON_LENGTH } from '@/domain/config';

const dir = path.join(__dirname, '..', 'content', 'topics');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));

describe('topic files', () => {
  it('has a topics folder', () => {
    expect(fs.existsSync(dir)).toBe(true);
  });

  // it.each needs at least one row; until topics are added, only the folder check runs.
  (files.length ? it.each(files) : it.skip.each(['(no topic files yet)']))(
    '%s matches the schema and its file name',
    (file) => {
      const raw: unknown = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
      const result = topicSchema.safeParse(raw);
      if (!result.success)
        throw new Error(
          result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n'),
        );
      const t = result.data;
      expect(file).toBe(`day-${String(t.day).padStart(2, '0')}-${t.slug}.json`);
    },
  );

  it('covers every day of the season once, with the category counts of config.ts', () => {
    const topics = files.map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
    const days = topics.map((t) => t.day).sort((a, b) => a - b);
    expect(days).toEqual(Array.from({ length: SEASON_LENGTH }, (_, i) => i + 1));
    const counts: Record<string, number> = {};
    for (const t of topics) counts[t.category] = (counts[t.category] ?? 0) + 1;
    expect(counts).toEqual(SEASON_CATEGORY_COUNTS);
  });

  it('never puts two topics of the same category on consecutive days', () => {
    const byDay = new Map(
      files.map((f) => {
        const t = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
        return [t.day, t.category];
      }),
    );
    for (let d = 2; d <= SEASON_LENGTH; d++) expect(byDay.get(d)).not.toBe(byDay.get(d - 1));
  });
});
