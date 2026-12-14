import {
  isOpen,
  isSeasonComplete,
  openDate,
  opensAt,
  publishAt,
  seasonStartFor,
  todayDay,
  upcomingDays,
} from '@/domain/calendar';
import { LAUNCH_DATE, LAUNCH_DAY, SEASON_LENGTH } from '@/domain/config';
import {
  emptyProgress,
  type AppStateStore,
  type ProgressData,
  type ProgressStore,
} from '@/domain/ports';
import { getSeasonStart, restartSeason } from '@/domain/useCases/season';

// A learner who opens the app for the first time on 20 December 2026 (all of Season 1 is published).
const START = '2026-12-20';
// 20 Dec 00:00 in Ho Chi Minh City = 19 Dec 17:00 UTC.
const first = new Date(Date.UTC(2026, 11, 19, 17));
const at = (offsetMs: number) => new Date(first.getTime() + offsetMs);
const DAY = 24 * 3600 * 1000;
const LAST = SEASON_LENGTH;

describe('calendar: the season starts on the first launch', () => {
  it('uses the expected configuration', () => {
    expect(LAST).toBe(13);
    expect(LAUNCH_DAY).toBe(6);
  });

  it('opens day 1 on the first-launch date at 00:00 UTC+7', () => {
    expect(seasonStartFor(at(10 * 3600 * 1000))).toBe(START);
    expect(opensAt(1, START).toISOString()).toBe(first.toISOString());
    expect(openDate(1, START)).toBe(START);
    expect(openDate(2, START)).toBe('2026-12-21');
  });

  it('opens only day 1 on the first day; the next days stay locked', () => {
    const now = at(9 * 3600 * 1000);
    expect(todayDay(now, START)).toBe(1);
    expect(isOpen(1, now, START)).toBe(true);
    expect(isOpen(2, now, START)).toBe(false);
  });

  it('switches day exactly at midnight in Ho Chi Minh City', () => {
    expect(todayDay(at(DAY - 1), START)).toBe(1);
    expect(isOpen(2, at(DAY - 1), START)).toBe(false);
    expect(todayDay(at(DAY), START)).toBe(2);
    expect(isOpen(2, at(DAY), START)).toBe(true);
  });

  it('is the same instant everywhere (time zones only change the display)', () => {
    // 23:30 in Zurich (UTC+1) the evening before = 05:30 on the start day in HCMC.
    expect(todayDay(at(5.5 * 3600 * 1000), START)).toBe(1);
  });

  it('returns null before day 1 and caps at the last day', () => {
    expect(todayDay(at(-1), START)).toBeNull();
    expect(todayDay(at(200 * DAY), START)).toBe(LAST);
  });

  it('never closes past days', () => {
    expect(isOpen(1, at(500 * DAY), START)).toBe(true);
    expect(isOpen(LAST + 1, at(500 * DAY), START)).toBe(false);
    expect(isOpen(0, at(500 * DAY), START)).toBe(false);
  });

  it('completes the season the day after the last day', () => {
    expect(isSeasonComplete(at((LAST - 1) * DAY), START)).toBe(false);
    expect(isSeasonComplete(at(LAST * DAY), START)).toBe(true);
  });

  it('lists the next 3 locked days', () => {
    expect(upcomingDays(at(0), START)).toEqual([2, 3, 4]);
    expect(upcomingDays(at((LAST - 2) * DAY), START)).toEqual([LAST]);
    expect(upcomingDays(at((LAST - 1) * DAY), START)).toEqual([]);
  });

  it('keeps a topic locked until the server publishes it', () => {
    expect(publishAt(LAUNCH_DAY).toISOString()).toBe(
      new Date('2026-12-02T17:00:00Z').toISOString(),
    );
    expect(seasonStartFor(publishAt(LAUNCH_DAY))).toBe(LAUNCH_DATE);
    // A learner who started on 1 December: day 6 is their day on 6 Dec, the server allowed it on 3 Dec.
    expect(isOpen(6, new Date('2026-12-05T18:00:00Z'), '2026-12-01')).toBe(true);
    // Day 13 was published on 10 Dec: a learner who started on 20 Nov reached day 13 on 2 Dec,
    // but waits for the server.
    expect(isOpen(13, new Date('2026-12-05T18:00:00Z'), '2026-11-20')).toBe(false);
    expect(isOpen(13, new Date('2026-12-09T18:00:00Z'), '2026-11-20')).toBe(true);
  });
});

describe('season start on the phone', () => {
  function fakes(progress: ProgressData = emptyProgress()) {
    let saved: string | null = null;
    let data = progress;
    const appState = {
      getSeasonStart: async () => saved,
      setSeasonStart: async (d: string) => {
        saved = d;
      },
    } as unknown as AppStateStore;
    const store: ProgressStore = {
      load: async () => data,
      update: async (c) => (data = c(data)),
      reset: async () => {
        data = emptyProgress();
      },
    };
    return { deps: { appState, progress: store }, saved: () => saved, data: () => data };
  }

  it('is set on the first launch and kept afterwards', async () => {
    const f = fakes();
    expect(await getSeasonStart(f.deps, at(3600 * 1000))).toBe(START);
    expect(await getSeasonStart(f.deps, at(5 * DAY))).toBe(START);
    expect(f.saved()).toBe(START);
  });

  it('keeps every day already used open on a phone that has old progress', async () => {
    const old = emptyProgress();
    old.quizAttempts[9] = [{ at: '2026-12-08T03:00:00Z', answers: [0, 0, 0, 0, 0], score: 3 }];
    const f = fakes(old);
    const start = await getSeasonStart(f.deps, at(3600 * 1000));
    expect(start).toBe('2026-12-12');
    expect(todayDay(at(3600 * 1000), start)).toBe(9);
  });

  it('starts again at day 1 today when the progress is reset', async () => {
    const old = emptyProgress();
    old.completionDates.push('2026-12-10');
    const f = fakes(old);
    await getSeasonStart(f.deps, at(-30 * DAY));
    await restartSeason(f.deps, at(3600 * 1000));
    expect(f.saved()).toBe(START);
    expect(f.data().completionDates).toEqual([]);
  });
});
