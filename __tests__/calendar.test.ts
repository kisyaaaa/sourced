import {
  isOpen,
  isSeasonComplete,
  publishAt,
  publishDate,
  todayDay,
  upcomingDays,
} from '@/domain/calendar';
import { LAUNCH_DATE, LAUNCH_DAY, SEASON_LENGTH } from '@/domain/config';

// LAUNCH_DATE 00:00 in Ho Chi Minh City = 17:00 UTC the day before.
const [y, m, d] = LAUNCH_DATE.split('-').map(Number);
const launch = new Date(Date.UTC(y!, m! - 1, d!) - 7 * 3600 * 1000);
const at = (offsetMs: number) => new Date(launch.getTime() + offsetMs);
const DAY = 24 * 3600 * 1000;

// Written for the current calendar: day 6 opens on LAUNCH_DATE, 13 days in the season.
const L = LAUNCH_DAY;
const LAST = SEASON_LENGTH;

describe('calendar', () => {
  it('uses the expected configuration', () => {
    expect(L).toBe(6);
    expect(LAST).toBe(13);
  });

  it('publishes the launch day on the launch date at 00:00 UTC+7', () => {
    expect(publishAt(L).toISOString()).toBe(launch.toISOString());
    expect(publishDate(L)).toBe(LAUNCH_DATE);
  });

  it('opens days 1–5 before launch; 6 at launch; 7+ later', () => {
    const now = at(0);
    for (let day = 1; day <= L; day++) expect(isOpen(day, now)).toBe(true);
    expect(isOpen(L + 1, now)).toBe(false);
    expect(todayDay(now)).toBe(L);
  });

  it('switches day exactly at midnight in Ho Chi Minh City', () => {
    expect(todayDay(at(DAY - 1))).toBe(L);
    expect(isOpen(L + 1, at(DAY - 1))).toBe(false);
    expect(todayDay(at(DAY))).toBe(L + 1);
    expect(isOpen(L + 1, at(DAY))).toBe(true);
  });

  it('is the same instant everywhere (time zones only change the display)', () => {
    // 23:30 in Zurich (UTC+1) on launch eve = 05:30 next day in HCMC.
    const zurichLate = new Date(launch.getTime() + 12.5 * 3600 * 1000);
    expect(todayDay(zurichLate)).toBe(L);
  });

  it('returns null before day 1 and caps at the last day', () => {
    expect(todayDay(at(-L * DAY))).toBeNull();
    expect(todayDay(at(-(L - 1) * DAY))).toBe(1);
    expect(todayDay(at(200 * DAY))).toBe(LAST);
  });

  it('never closes past days', () => {
    expect(isOpen(1, at(500 * DAY))).toBe(true);
    expect(isOpen(LAST + 1, at(500 * DAY))).toBe(false);
    expect(isOpen(0, at(500 * DAY))).toBe(false);
  });

  it('completes the season the day after the last day', () => {
    expect(isSeasonComplete(at((LAST - L) * DAY))).toBe(false); // last day
    expect(isSeasonComplete(at((LAST - L + 1) * DAY))).toBe(true);
  });

  it('lists the next 3 locked days', () => {
    expect(upcomingDays(at(0))).toEqual([7, 8, 9]);
    expect(upcomingDays(at((LAST - L - 1) * DAY))).toEqual([LAST]);
    expect(upcomingDays(at((LAST - L) * DAY))).toEqual([]);
  });
});
