/**
 * Error reports (SPEC.md §4 story 10, §10.1): saved in a local queue first (works offline), then
 * written to Firestore `reports/{autoId}` with anonymous auth. The rules accept exactly these
 * fields: day, path, message (1–500 chars), createdAt (= server time), appVersion.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import Constants from 'expo-constants';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';

import type { ErrorReport, ReportSink } from '@/domain/ports';

import { ensureAnonymousUser, firestore } from './firebase';

const KEY = 'reports:queue';
const appVersion = (Constants.expoConfig?.version ?? 'dev').slice(0, 20);

async function readQueue(): Promise<ErrorReport[]> {
  try {
    const raw = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]');
    return Array.isArray(raw) ? (raw as ErrorReport[]) : [];
  } catch {
    return [];
  }
}

const writeQueue = (q: ErrorReport[]) => AsyncStorage.setItem(KEY, JSON.stringify(q));

// One flush at a time, so a report is never sent twice.
let flushing: Promise<number> | null = null;

async function flushOnce(): Promise<number> {
  const queue = await readQueue();
  if (queue.length === 0) return 0;
  const net = await NetInfo.fetch();
  if (net.isConnected === false || net.isInternetReachable === false) return queue.length;
  try {
    await ensureAnonymousUser();
  } catch {
    return queue.length;
  }
  const left: ErrorReport[] = [];
  for (const r of queue) {
    try {
      await addDoc(collection(firestore(), 'reports'), {
        day: r.day,
        path: r.path.slice(0, 100),
        message: r.message.slice(0, 500),
        createdAt: serverTimestamp(),
        appVersion,
      });
    } catch {
      left.push(r);
    }
  }
  await writeQueue(left);
  return left.length;
}

export const reportQueue: ReportSink = {
  async enqueue(report) {
    await writeQueue([...(await readQueue()), report]);
    void this.flush();
  },
  flush() {
    if (!flushing) {
      flushing = flushOnce()
        .catch(async () => (await readQueue()).length)
        .finally(() => {
          flushing = null;
        });
    }
    return flushing;
  },
};
