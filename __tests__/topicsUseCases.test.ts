import { publishAt } from '@/domain/calendar';
import type { TopicSource } from '@/domain/ports';
import type { Topic } from '@/domain/types';
import { getArchive, getToday, openTopic } from '@/domain/useCases/topics';

const fake = (days: number[]): TopicSource => {
  const topics = days.map((day) => ({ day, category: 'science', title: `T${day}` }) as Topic);
  return {
    getTopic: async (day) => topics.find((t) => t.day === day) ?? null,
    // Deliberately unfiltered: the use case must still hide locked topics.
    listPublished: async () => topics,
  };
};

const launch = publishAt(6);
// Day 1 on 28 Nov: day 6 is the learner's day on 3 Dec, like the server schedule.
const START = '2026-11-28';
const DAY = 24 * 3600 * 1000;

describe('topic use cases', () => {
  const deps = { topics: fake([1, 2, 5, 6, 7, 13]) };

  it('opens past and today, locks the future with its date', async () => {
    expect((await openTopic(deps, 1, launch, START)).kind).toBe('open');
    expect((await openTopic(deps, 6, launch, START)).kind).toBe('open');
    const locked = await openTopic(deps, 7, launch, START);
    expect(locked).toEqual({ kind: 'locked', day: 7, opensOn: expect.any(String) });
    expect((await openTopic(deps, 3, launch, START)).kind).toBe('missing');
  });

  it('archive: open topics newest first + next 3 locked days', async () => {
    const a = await getArchive(deps, launch, START);
    expect(a.topics.map((t) => t.day)).toEqual([6, 5, 2, 1]);
    expect(a.upcoming.map((u) => u.day)).toEqual([7, 8, 9]);
  });

  it('today: the topic of the day, or missing when its file is not there', async () => {
    expect(await getToday(deps, launch, START)).toMatchObject({ kind: 'topic', day: 6 });
    expect(await getToday(deps, new Date(launch.getTime() + 2 * DAY), START)).toEqual({
      kind: 'missing',
      day: 8,
    });
    expect((await getToday(deps, new Date(launch.getTime() - 20 * DAY), START)).kind).toBe(
      'notStarted',
    );
  });
});
