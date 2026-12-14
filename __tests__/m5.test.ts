import { publishAt } from '@/domain/calendar';
import {
  DEFAULT_REMINDER,
  emptyProgress,
  type AppStateStore,
  type ErrorReport,
  type Notifier,
  type ProgressData,
  type ProgressStore,
  type ReminderSettings,
} from '@/domain/ports';
import type { Topic } from '@/domain/types';
import {
  afterQuiz,
  dismissReminderOffer,
  refreshReminder,
  setReminder,
} from '@/domain/useCases/reminder';
import { REPORT_MAX_CHARS, reportError, reportTargets } from '@/domain/useCases/report';
import { reconnectListener } from '@/data/reconnect';

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(),
  fetch: jest.fn(),
}));

const today = publishAt(10); // today's topic = day 10
const noon = new Date(today.getTime() + 5 * 3600 * 1000);

function fakes(progress: ProgressData = emptyProgress(), granted = true) {
  let reminder: ReminderSettings = DEFAULT_REMINDER;
  const calls: string[] = [];
  const appState: AppStateStore = {
    isOnboarded: async () => true,
    setOnboarded: async () => undefined,
    getDayOffset: async () => 0,
    setDayOffset: async () => undefined,
    getReminder: async () => reminder,
    setReminder: async (s) => {
      reminder = s;
    },
    // Day 1 on 28 Nov: the same dates as the server schedule (publishAt).
    getSeasonStart: async () => '2026-11-28',
    setSeasonStart: async () => undefined,
  };
  const notifier: Notifier = {
    requestPermission: async () => granted,
    scheduleDaily: async (h, m, tomorrow) => {
      calls.push(`schedule ${h}:${m} ${tomorrow ? 'tomorrow' : 'today'}`);
    },
    cancel: async () => {
      calls.push('cancel');
    },
  };
  const store: ProgressStore = {
    load: async () => progress,
    update: async (c) => c(progress),
    reset: async () => undefined,
  };
  return { deps: { appState, notifier, progress: store }, calls, reminder: () => reminder };
}

describe('daily reminder', () => {
  it('is offered after the first quiz only, and never again once dismissed', async () => {
    const f = fakes();
    expect(await afterQuiz(f.deps, noon)).toBe(true);
    await dismissReminderOffer(f.deps);
    expect(await afterQuiz(f.deps, noon)).toBe(false);
  });

  it('starts tomorrow when today’s quiz is already done', async () => {
    const done = emptyProgress();
    done.quizAttempts[10] = [{ at: 'x', answers: [], score: 4 }];
    const f = fakes(done);
    const r = await setReminder(f.deps, { enabled: true, hour: 19, minute: 0 }, noon);
    expect(r.ok).toBe(true);
    expect(f.calls).toEqual(['schedule 19:0 tomorrow']);
  });

  it('starts today when today’s quiz is not done (a catch-up quiz does not count)', async () => {
    const catchUp = emptyProgress();
    catchUp.quizAttempts[3] = [{ at: 'x', answers: [], score: 5 }];
    const f = fakes(catchUp);
    await setReminder(f.deps, { enabled: true, hour: 8, minute: 30 }, noon);
    expect(f.calls).toEqual(['schedule 8:30 today']);
    await refreshReminder(f.deps, noon);
    expect(f.calls).toHaveLength(2);
  });

  it('stays off when the OS permission is denied', async () => {
    const f = fakes(emptyProgress(), false);
    const r = await setReminder(f.deps, { enabled: true, hour: 19, minute: 0 }, noon);
    expect(r).toEqual({ ok: false, reason: 'denied' });
    expect(f.reminder().enabled).toBe(false);
    expect(f.calls).toEqual([]);
  });

  it('turning it off cancels the scheduled reminders', async () => {
    const f = fakes();
    await setReminder(f.deps, { enabled: false, hour: 19, minute: 0 }, noon);
    expect(f.calls).toEqual(['cancel']);
    await refreshReminder(f.deps, noon);
    expect(f.calls).toEqual(['cancel']);
  });
});

describe('report an error', () => {
  const sent: ErrorReport[] = [];
  const deps = {
    reports: {
      enqueue: async (r: ErrorReport) => {
        sent.push(r);
      },
      flush: async () => 0,
    },
  };

  it('queues a trimmed message and refuses empty or too long ones', async () => {
    expect(await reportError(deps, 4, 'summary[2]', '  wrong year  ')).toEqual({ ok: true });
    expect(sent).toEqual([{ day: 4, path: 'summary[2]', message: 'wrong year' }]);
    expect(await reportError(deps, 4, 'hook', '   ')).toEqual({ ok: false, reason: 'empty' });
    expect(await reportError(deps, 4, 'hook', 'x'.repeat(REPORT_MAX_CHARS + 1))).toEqual({
      ok: false,
      reason: 'tooLong',
    });
  });

  it('sends the queue when the connection comes back, not on every network event', () => {
    let sends = 0;
    const listen = reconnectListener(() => sends++);
    listen({ isConnected: true, isInternetReachable: true }); // start-up: already sent once
    listen({ isConnected: false, isInternetReachable: false }); // airplane mode
    listen({ isConnected: true, isInternetReachable: null }); // back online (reachability unknown)
    listen({ isConnected: true, isInternetReachable: true }); // still online: no second send
    expect(sends).toBe(1);
    listen({ isConnected: true, isInternetReachable: false }); // Wi-Fi without internet
    listen({ isConnected: true, isInternetReachable: true });
    expect(sends).toBe(2);
  });

  it('lists every sentence and question with the validator paths', () => {
    const claim = (text: string) => ({ text, citations: [{ source: 's1', quote: 'q' }] });
    const topic = {
      hook: claim('h'),
      summary: [claim('a'), claim('b')],
      facts: [claim('f')],
      quiz: [{ question: 'Q?', explanation: claim('e') }],
      video: { title: 'V' },
    } as unknown as Topic;
    expect(reportTargets(topic).map((t) => t.path)).toEqual([
      'hook',
      'summary[0]',
      'summary[1]',
      'facts[0]',
      'quiz[0]',
      'video',
      'other',
    ]);
  });
});
