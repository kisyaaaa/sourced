/**
 * Topics from Firestore with our own offline cache (SPEC.md §10). The Firebase JS SDK has no
 * persistent cache in React Native, so the cache in cache.ts is the offline strategy.
 *
 * - getTopic: cached → returned at once and refreshed in the background (corrections arrive on the
 *   next open); not cached → network; offline and not cached → TopicUnavailableError.
 * - listPublished: network first (and refreshes the cache), cached topics when offline.
 */
import NetInfo from '@react-native-community/netinfo';
import { topicSchema } from '@content/schema';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';

import { shouldCache } from '@/domain/cachePolicy';
import { SEASON_LENGTH } from '@/domain/config';
import { TopicUnavailableError, type TopicSource } from '@/domain/ports';
import type { Topic } from '@/domain/types';

import { topicCache } from './cache';
import { firestore } from './firebase';

const TIMEOUT_MS = 8000;
/**
 * The list rule only accepts queries whose bound is provably ≤ the server time. A phone clock that
 * runs a little fast would make the whole query fail, so the bound is set 10 minutes in the past
 * (a topic published in the last 10 minutes appears on the next refresh).
 */
const CLOCK_MARGIN_MS = 10 * 60 * 1000;

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS)),
  ]);
}

async function online(): Promise<boolean> {
  const s = await NetInfo.fetch();
  return s.isConnected !== false && s.isInternetReachable !== false;
}

function toTopic(data: unknown): Topic | null {
  const r = topicSchema.safeParse(data); // also drops Firestore-only fields such as publishAt
  if (!r.success && __DEV__) console.warn('Invalid topic document', r.error.issues[0]);
  return r.success ? r.data : null;
}

const isPermissionDenied = (e: unknown) =>
  typeof e === 'object' && e !== null && (e as { code?: string }).code === 'permission-denied';

async function fetchTopic(day: number): Promise<Topic | null> {
  try {
    const snap = await withTimeout(getDoc(doc(firestore(), 'topics', String(day))));
    if (!snap.exists()) return null;
    const topic = toTopic(snap.data());
    if (topic && shouldCache(day, await topicCache.days())) await topicCache.save([topic]);
    return topic;
  } catch (e) {
    // The server refuses topics whose date has not come yet: same as "not published".
    if (isPermissionDenied(e)) return null;
    throw e;
  }
}

export const firestoreTopicSource: TopicSource = {
  async getTopic(day) {
    const cached = await topicCache.get(day);
    if (cached) {
      // Refresh in the background; failures are fine (we already have a copy).
      online()
        .then((ok) => (ok ? fetchTopic(day) : null))
        .catch(() => undefined);
      return cached;
    }
    if (!(await online())) throw new TopicUnavailableError();
    try {
      return await fetchTopic(day);
    } catch {
      throw new TopicUnavailableError('Could not reach the server');
    }
  },

  async listPublished() {
    if (await online()) {
      try {
        const bound = Timestamp.fromMillis(Date.now() - CLOCK_MARGIN_MS);
        const snap = await withTimeout(
          getDocs(
            query(
              collection(firestore(), 'topics'),
              where('publishAt', '<=', bound),
              orderBy('publishAt', 'desc'),
              limit(SEASON_LENGTH),
            ),
          ),
        );
        const topics = snap.docs.map((d) => toTopic(d.data())).filter((t): t is Topic => !!t);
        await topicCache.save(topics);
        return topics;
      } catch (e) {
        if (__DEV__) console.warn('Topic list from Firestore failed, using the cache', e);
      }
    }
    return topicCache.list();
  },
};
