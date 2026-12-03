/**
 * Shared calendar (SPEC.md §6.1). Day LAUNCH_DAY (6) publishes on LAUNCH_DATE at 00:00
 * Asia/Ho_Chi_Minh (UTC+7); day n publishes (n − LAUNCH_DAY) days later. Earlier days are open at launch.
 */
import { LAUNCH_DATE, LAUNCH_DAY, SEASON_LENGTH, TIMEZONE_OFFSET_HOURS } from './config';

const DAY_MS = 24 * 60 * 60 * 1000;

function launchMs(): number {
  const [y, m, d] = LAUNCH_DATE.split('-').map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) - TIMEZONE_OFFSET_HOURS * 60 * 60 * 1000;
}

/** Publication instant of a day. */
export function publishAt(day: number): Date {
  return new Date(launchMs() + (day - LAUNCH_DAY) * DAY_MS);
}

export function isOpen(day: number, now: Date): boolean {
  return day >= 1 && day <= SEASON_LENGTH && now.getTime() >= publishAt(day).getTime();
}

/** Largest open day ≤ season length, or null before day 1 opens. */
export function todayDay(now: Date): number | null {
  const elapsed = Math.floor((now.getTime() - launchMs()) / DAY_MS) + LAUNCH_DAY;
  if (elapsed < 1) return null;
  return Math.min(elapsed, SEASON_LENGTH);
}

/** True once the day after the last topic has started: show "Season 1 complete". */
export function isSeasonComplete(now: Date): boolean {
  return now.getTime() >= publishAt(SEASON_LENGTH + 1).getTime();
}

/** Publication date as YYYY-MM-DD in the calendar time zone (UTC+7). */
export function publishDate(day: number): string {
  const t = new Date(publishAt(day).getTime() + TIMEZONE_OFFSET_HOURS * 60 * 60 * 1000);
  return t.toISOString().slice(0, 10);
}

/** The next `count` locked days after today (for the archive teaser). */
export function upcomingDays(now: Date, count = 3): number[] {
  const today = todayDay(now) ?? 0;
  const out: number[] = [];
  for (let d = today + 1; d <= SEASON_LENGTH && out.length < count; d++) {
    if (!isOpen(d, now)) out.push(d);
  }
  return out;
}
