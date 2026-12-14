/**
 * Daily reminder (SPEC.md §4 story 7, §12). Asked after the first completed quiz, never on first
 * launch; default 19:00; no reminder on a day whose quiz is already done.
 */
import { todayDay } from '../calendar';
import type { AppStateStore, Notifier, ProgressStore, ReminderSettings } from '../ports';
import { getSeasonStart } from './season';

export type ReminderDeps = { appState: AppStateStore; notifier: Notifier; progress: ProgressStore };

/** Today's topic quiz has been completed at least once. */
async function todayQuizDone(deps: ReminderDeps, now: Date): Promise<boolean> {
  const day = todayDay(now, await getSeasonStart(deps, now));
  if (day === null) return false;
  const data = await deps.progress.load();
  return (data.quizAttempts[day]?.length ?? 0) > 0;
}

export function getReminder(deps: Pick<ReminderDeps, 'appState'>): Promise<ReminderSettings> {
  return deps.appState.getReminder();
}

export type SetReminderResult =
  { ok: true; settings: ReminderSettings } | { ok: false; reason: 'denied' };

/** Turn the reminder on (asks the OS permission) or off, or change its time. */
export async function setReminder(
  deps: ReminderDeps,
  change: { enabled: boolean; hour: number; minute: number },
  now: Date,
): Promise<SetReminderResult> {
  const current = await deps.appState.getReminder();
  const settings: ReminderSettings = { ...current, ...change, asked: true };
  if (!settings.enabled) {
    await deps.notifier.cancel();
    await deps.appState.setReminder(settings);
    return { ok: true, settings };
  }
  if (!(await deps.notifier.requestPermission())) {
    await deps.appState.setReminder({ ...settings, enabled: false });
    return { ok: false, reason: 'denied' };
  }
  await deps.notifier.scheduleDaily(settings.hour, settings.minute, await todayQuizDone(deps, now));
  await deps.appState.setReminder(settings);
  return { ok: true, settings };
}

/**
 * After a quiz: if the reminder is on, skip today's reminder when today's quiz is now done.
 * Returns true when the UI should offer the reminder (first completed quiz, never asked before).
 */
export async function afterQuiz(deps: ReminderDeps, now: Date): Promise<boolean> {
  const settings = await deps.appState.getReminder();
  if (settings.enabled) {
    await deps.notifier.scheduleDaily(
      settings.hour,
      settings.minute,
      await todayQuizDone(deps, now),
    );
    return false;
  }
  return !settings.asked;
}

/** The user saw the offer and said "Not now": never ask again automatically. */
export async function dismissReminderOffer(deps: Pick<ReminderDeps, 'appState'>): Promise<void> {
  const settings = await deps.appState.getReminder();
  await deps.appState.setReminder({ ...settings, asked: true });
}

/** On app open: re-create the daily reminder (it may have been moved to tomorrow yesterday). */
export async function refreshReminder(deps: ReminderDeps, now: Date): Promise<void> {
  const settings = await deps.appState.getReminder();
  if (!settings.enabled) return;
  await deps.notifier.scheduleDaily(settings.hour, settings.minute, await todayQuizDone(deps, now));
}
