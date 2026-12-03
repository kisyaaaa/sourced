/** Progress on the phone only (SPEC.md §10.2): AsyncStorage key `progress:v1`, JSON. */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { emptyProgress, type ProgressData, type ProgressStore } from '@/domain/ports';

const KEY = 'progress:v1';

/** Missing fields (older versions, corrupted value) fall back to empty ones; never throws on read. */
function normalize(raw: unknown): ProgressData {
  const base = emptyProgress();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<ProgressData>;
  return {
    actions: r.actions && typeof r.actions === 'object' ? r.actions : base.actions,
    quizAttempts:
      r.quizAttempts && typeof r.quizAttempts === 'object' ? r.quizAttempts : base.quizAttempts,
    completionDates: Array.isArray(r.completionDates) ? r.completionDates : base.completionDates,
    xpEvents: Array.isArray(r.xpEvents) ? r.xpEvents : base.xpEvents,
    garden: Array.isArray(r.garden) ? r.garden : base.garden,
  };
}

async function read(): Promise<ProgressData> {
  const json = await AsyncStorage.getItem(KEY);
  if (!json) return emptyProgress();
  try {
    return normalize(JSON.parse(json));
  } catch {
    return emptyProgress();
  }
}

// Updates run one after the other so two quick actions never overwrite each other.
let queue: Promise<unknown> = Promise.resolve();

export const asyncStorageProgressStore: ProgressStore = {
  load: read,
  update(change) {
    const next = queue.then(async () => {
      const updated = change(await read());
      await AsyncStorage.setItem(KEY, JSON.stringify(updated));
      return updated;
    });
    queue = next.catch(() => undefined);
    return next;
  },
  async reset() {
    await queue;
    await AsyncStorage.removeItem(KEY);
  },
};
