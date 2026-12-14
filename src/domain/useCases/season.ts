/**
 * The learner's season start (SPEC.md §6.1): the day the app is first opened, kept on the phone.
 * A phone that already has progress from the old shared calendar keeps every day it has used open.
 */
import { addDays } from '../dates';
import { seasonStartFor } from '../calendar';
import type { AppStateStore, ProgressData, ProgressStore } from '../ports';

export type SeasonDeps = { appState: AppStateStore; progress: ProgressStore };

/** Highest day with any recorded progress (0 = none). */
function lastDayUsed(data: ProgressData): number {
  const days = [
    ...Object.keys(data.actions).map(Number),
    ...Object.keys(data.quizAttempts).map(Number),
    ...data.xpEvents.map((e) => e.day),
  ].filter((d) => Number.isFinite(d) && d > 0);
  return days.length > 0 ? Math.max(...days) : 0;
}

/** The saved season start; on first launch, today (or earlier when old progress needs it). */
export async function getSeasonStart(deps: SeasonDeps, now: Date): Promise<string> {
  const saved = await deps.appState.getSeasonStart();
  if (saved) return saved;
  const today = seasonStartFor(now);
  const used = lastDayUsed(await deps.progress.load());
  const start = used > 1 ? addDays(today, -(used - 1)) : today;
  await deps.appState.setSeasonStart(start);
  return start;
}

/** "Reset progress" starts the season again: day 1 opens today. */
export async function restartSeason(deps: SeasonDeps, now: Date): Promise<void> {
  await deps.progress.reset();
  await deps.appState.setSeasonStart(seasonStartFor(now));
}
