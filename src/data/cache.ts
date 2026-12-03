/** Offline topic cache in AsyncStorage: `cache:v2:topic:{day}` + `cache:v2:index` (SPEC.md §10.2). */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { topicSchema } from '@content/schema';

import { daysToKeep } from '@/domain/cachePolicy';
import type { Topic } from '@/domain/types';

// v2: days were renumbered on 2026-12-03; the v1 keys are ignored (and removed on start-up).
const INDEX = 'cache:v2:index';
const keyFor = (day: number) => `cache:v2:topic:${day}`;
const LEGACY_PREFIXES = ['cache:topic:', 'cache:index'];

async function readIndex(): Promise<number[]> {
  try {
    const raw = JSON.parse((await AsyncStorage.getItem(INDEX)) ?? '[]');
    return Array.isArray(raw) ? raw.filter((d): d is number => typeof d === 'number') : [];
  } catch {
    return [];
  }
}

function parse(json: string | null): Topic | null {
  if (!json) return null;
  try {
    const r = topicSchema.safeParse(JSON.parse(json));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

export const topicCache = {
  /** Remove topics cached under an older numbering. */
  async dropLegacy(): Promise<void> {
    const keys = await AsyncStorage.getAllKeys();
    const old = keys.filter((k) => LEGACY_PREFIXES.some((p) => k.startsWith(p)));
    if (old.length) await AsyncStorage.multiRemove(old);
  },

  async days(): Promise<number[]> {
    return readIndex();
  },

  async get(day: number): Promise<Topic | null> {
    return parse(await AsyncStorage.getItem(keyFor(day)));
  },

  async list(): Promise<Topic[]> {
    const days = await readIndex();
    const pairs = await AsyncStorage.multiGet(days.map(keyFor));
    return pairs.map(([, v]) => parse(v)).filter((t): t is Topic => t !== null);
  },

  /** Store topics, keep only today + the last 10 open days, drop the rest. */
  async save(topics: Topic[]): Promise<void> {
    const current = await readIndex();
    const keep = daysToKeep([...current, ...topics.map((t) => t.day)]);
    const toWrite = topics.filter((t) => keep.includes(t.day));
    const toDrop = current.filter((d) => !keep.includes(d));
    if (toWrite.length) {
      await AsyncStorage.multiSet(toWrite.map((t) => [keyFor(t.day), JSON.stringify(t)]));
    }
    if (toDrop.length) await AsyncStorage.multiRemove(toDrop.map(keyFor));
    await AsyncStorage.setItem(INDEX, JSON.stringify(keep));
  },
};
