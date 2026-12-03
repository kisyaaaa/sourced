/** Offline cache policy (SPEC.md §10.2): keep today + the last 10 open topics. Pure. */
import { CACHE_SIZE } from './config';

/** Days to keep: the CACHE_SIZE highest open days. */
export function daysToKeep(openDays: readonly number[]): number[] {
  return [...new Set(openDays)].sort((a, b) => b - a).slice(0, CACHE_SIZE);
}

/** Should a freshly fetched day enter the cache, given the days already cached? */
export function shouldCache(day: number, cachedDays: readonly number[]): boolean {
  return daysToKeep([...cachedDays, day]).includes(day);
}
