/**
 * Calendar (SPEC.md §6.1, changed 2026-12-14): each learner's season starts on the day the app is
 * first opened. Day 1 opens that day at 00:00 Asia/Ho_Chi_Minh (UTC+7) and day n opens (n − 1)
 * days later; past days never close. `start` below is that first day, as YYYY-MM-DD.
 *
 * `publishAt` is a different date: when a topic becomes readable on the server (the Firestore
 * rules refuse it before). A topic opens in the app only when both dates have passed.
 */
import { LAUNCH_DATE, LAUNCH_DAY, SEASON_LENGTH, TIMEZONE_OFFSET_HOURS } from './config';

const DAY_MS = 24 * 60 * 60 * 1000;
const OFFSET_MS = TIMEZONE_OFFSET_HOURS * 60 * 60 * 1000;

/** 00:00 UTC+7 of a YYYY-MM-DD date. */
function midnightMs(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) - OFFSET_MS;
}

/** The calendar date (UTC+7) of an instant, as YYYY-MM-DD: the season start on first launch. */
export function seasonStartFor(now: Date): string {
  return new Date(now.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

/** When a day opens for this learner. */
export function opensAt(day: number, start: string): Date {
  return new Date(midnightMs(start) + (day - 1) * DAY_MS);
}

/** Open = this learner's day has come and the server publishes the topic (see publishAt). */
export function isOpen(day: number, now: Date, start: string): boolean {
  const t = now.getTime();
  return (
    day >= 1 &&
    day <= SEASON_LENGTH &&
    t >= opensAt(day, start).getTime() &&
    t >= publishAt(day).getTime()
  );
}

/** Largest open day ≤ season length, or null before day 1 opens. */
export function todayDay(now: Date, start: string): number | null {
  const day = Math.floor((now.getTime() - midnightMs(start)) / DAY_MS) + 1;
  if (day < 1) return null;
  return Math.min(day, SEASON_LENGTH);
}

/** True once the day after the last topic has started: show "Season 1 complete". */
export function isSeasonComplete(now: Date, start: string): boolean {
  return now.getTime() >= opensAt(SEASON_LENGTH + 1, start).getTime();
}

/** Opening date of a day as YYYY-MM-DD (UTC+7). */
export function openDate(day: number, start: string): string {
  return seasonStartFor(opensAt(day, start));
}

/** The next `count` locked days after today (for the archive teaser). */
export function upcomingDays(now: Date, start: string, count = 3): number[] {
  const today = todayDay(now, start) ?? 0;
  const out: number[] = [];
  for (let d = today + 1; d <= SEASON_LENGTH && out.length < count; d++) {
    if (!isOpen(d, now, start)) out.push(d);
  }
  return out;
}

/**
 * Server schedule (written to Firestore as `publishAt` by tools/upload-topics.ts): day LAUNCH_DAY
 * became readable on LAUNCH_DATE, day n (n − LAUNCH_DAY) days later. Season 1 is fully published
 * since 10 December 2026.
 */
export function publishAt(day: number): Date {
  return new Date(midnightMs(LAUNCH_DATE) + (day - LAUNCH_DAY) * DAY_MS);
}
