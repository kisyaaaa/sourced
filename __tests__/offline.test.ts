import { publishAt } from '@/domain/calendar';
import { daysToKeep, shouldCache } from '@/domain/cachePolicy';
import { TopicUnavailableError, type TopicSource } from '@/domain/ports';
import type { Topic } from '@/domain/types';
import { getToday, openTopic } from '@/domain/useCases/topics';

describe('cache policy', () => {
  it('keeps today + the last 10 open days (11 highest)', () => {
    const days = Array.from({ length: 20 }, (_, i) => i + 1);
    expect(daysToKeep(days)).toEqual([20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10]);
    expect(daysToKeep([3, 3, 1])).toEqual([3, 1]);
  });

  it('caches a new day only if it belongs to the 11 newest', () => {
    const cached = [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10];
    expect(shouldCache(21, cached)).toBe(true);
    expect(shouldCache(2, cached)).toBe(false);
    expect(shouldCache(2, [5, 4])).toBe(true);
  });
});

describe('offline behaviour', () => {
  const offline: TopicSource = {
    getTopic: async () => {
      throw new TopicUnavailableError();
    },
    listPublished: async () => [],
  };
  const broken: TopicSource = {
    getTopic: async () => {
      throw new Error('bug');
    },
    listPublished: async () => [] as Topic[],
  };
  const launch = publishAt(11);
  // Day 1 on 28 Nov: the learner's days match the server schedule.
  const START = '2026-11-28';

  it('an uncached topic offline is "unavailable", not an error', async () => {
    expect(await openTopic({ topics: offline }, 3, launch, START)).toEqual({
      kind: 'unavailable',
      day: 3,
    });
    expect(await getToday({ topics: offline }, launch, START)).toEqual({
      kind: 'unavailable',
      day: 11,
    });
  });

  it('a locked topic stays locked offline (no network needed)', async () => {
    expect((await openTopic({ topics: offline }, 12, launch, START)).kind).toBe('locked');
  });

  it('other errors are not hidden', async () => {
    await expect(openTopic({ topics: broken }, 3, launch, START)).rejects.toThrow('bug');
  });
});
