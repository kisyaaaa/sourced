import { isOpen, isSeasonComplete, publishDate, todayDay, upcomingDays } from '../calendar';
import { TopicUnavailableError, type TopicSource } from '../ports';
import type { Topic } from '../types';

export type TopicDeps = { topics: TopicSource };

export type OpenTopicResult =
  | { kind: 'open'; topic: Topic }
  | { kind: 'locked'; day: number; opensOn: string }
  | { kind: 'missing'; day: number }
  /** Offline and not in the cache. */
  | { kind: 'unavailable'; day: number };

/** getTopic that turns "offline and not cached" into null-safe information. */
async function fetchTopic(deps: TopicDeps, day: number): Promise<Topic | null | 'unavailable'> {
  try {
    return await deps.topics.getTopic(day);
  } catch (e) {
    if (e instanceof TopicUnavailableError) return 'unavailable';
    throw e;
  }
}

/** Open one topic. Future topics stay locked until their date (no reading ahead). */
export async function openTopic(deps: TopicDeps, day: number, now: Date): Promise<OpenTopicResult> {
  if (!isOpen(day, now)) {
    return day >= 1 ? { kind: 'locked', day, opensOn: publishDate(day) } : { kind: 'missing', day };
  }
  const topic = await fetchTopic(deps, day);
  if (topic === 'unavailable') return { kind: 'unavailable', day };
  return topic ? { kind: 'open', topic } : { kind: 'missing', day };
}

export type Archive = {
  /** Open topics, newest first (offline: only the cached ones). */
  topics: Topic[];
  /** The next 3 locked days, shown with a lock and their date. */
  upcoming: { day: number; opensOn: string }[];
};

export async function getArchive(deps: TopicDeps, now: Date): Promise<Archive> {
  const list = await deps.topics.listPublished(now);
  return {
    topics: list.filter((t) => isOpen(t.day, now)).sort((a, b) => b.day - a.day),
    upcoming: upcomingDays(now, 3).map((day) => ({ day, opensOn: publishDate(day) })),
  };
}

export type TodayResult =
  | { kind: 'topic'; day: number; topic: Topic; seasonComplete: boolean }
  | { kind: 'missing'; day: number }
  | { kind: 'unavailable'; day: number }
  | { kind: 'notStarted'; opensOn: string };

/** Today's topic (SPEC.md user story 1); after the last day the last topic stays with "Season 1 complete". */
export async function getToday(deps: TopicDeps, now: Date): Promise<TodayResult> {
  const day = todayDay(now);
  if (day === null) return { kind: 'notStarted', opensOn: publishDate(1) };
  const topic = await fetchTopic(deps, day);
  if (topic === 'unavailable') return { kind: 'unavailable', day };
  if (!topic) return { kind: 'missing', day };
  return { kind: 'topic', day, topic, seasonComplete: isSeasonComplete(now) };
}
