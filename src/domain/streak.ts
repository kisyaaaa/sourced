/**
 * Streak (SPEC.md §6.4): consecutive local calendar days with ≥ 1 quiz completed (any topic).
 * Computed from the stored completion dates, never stored as a counter.
 */
import { addDays } from './dates';

export type Streak = { current: number; best: number };

export function computeStreak(completionDates: readonly string[], today: string): Streak {
  const days = [...new Set(completionDates)].sort();
  if (days.length === 0) return { current: 0, best: 0 };

  let best = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    run = days[i] === addDays(days[i - 1] ?? '', 1) ? run + 1 : 1;
    best = Math.max(best, run);
  }

  // The current streak is still alive if the last completion is today or yesterday.
  const last = days[days.length - 1] ?? '';
  const alive = last === today || last === addDays(today, -1);
  return { current: alive ? run : 0, best };
}

/** Last `n` days ending today: whether a quiz was completed that day (for DayDots). */
export function lastDays(
  completionDates: readonly string[],
  today: string,
  n = 7,
): { date: string; done: boolean; isToday: boolean }[] {
  const set = new Set(completionDates);
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - (n - 1));
    return { date, done: set.has(date), isToday: date === today };
  });
}
