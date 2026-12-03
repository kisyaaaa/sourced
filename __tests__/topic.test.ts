import fs from 'node:fs';
import path from 'node:path';

import { topicSchema } from '@content/schema';
import { claimSourceIds, readingMinutes, sourceNumber } from '@/domain/topic';

const dir = path.join(__dirname, '..', 'content', 'topics');
const file = fs.readdirSync(dir).find((f) => f.endsWith('.json'));

(file ? describe : describe.skip)('topic helpers (on a real topic file)', () => {
  const topic = topicSchema.parse(JSON.parse(fs.readFileSync(path.join(dir, file ?? ''), 'utf8')));

  it('numbers sources by their position, starting at 1', () => {
    topic.sources.forEach((s, i) => expect(sourceNumber(topic, s.id)).toBe(i + 1));
    expect(sourceNumber(topic, 'does-not-exist')).toBe(0);
  });

  it('lists each source of a claim once, in citation order', () => {
    const claim = {
      text: 'x',
      citations: [
        { source: 'b', quote: 'q' },
        { source: 'a', quote: 'q' },
        { source: 'b', quote: 'r' },
      ],
    };
    expect(claimSourceIds(claim)).toEqual(['b', 'a']);
  });

  it('gives a reading time of at least 1 minute', () => {
    expect(readingMinutes(topic)).toBeGreaterThanOrEqual(1);
  });
});
