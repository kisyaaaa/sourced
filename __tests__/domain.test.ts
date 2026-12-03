import { SEASON_CATEGORY_COUNTS } from '@/domain/config';
import { CATEGORIES } from '@/domain/types';
import { addDays, localDate } from '@/domain/dates';
import {
  canvasWidth,
  categoryFor,
  plantFromQuiz,
  slotPosition,
  speciesFor,
  stageFor,
} from '@/domain/garden';
import { crossedLevel, levelFor } from '@/domain/levels';
import { emptyProgress, type ProgressData, type ProgressStore } from '@/domain/ports';
import { scoreAnswers, shuffle, shuffleQuestion, toOriginalIndex } from '@/domain/quiz';
import { computeStreak, lastDays } from '@/domain/streak';
import type { QuizQuestion, Topic } from '@/domain/types';
import { recordAction, submitQuiz, summarize } from '@/domain/useCases/progress';
import { actionXp, quizXp, totalXp } from '@/domain/xp';

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const q = (correctIndex: 0 | 1 | 2 | 3): QuizQuestion => ({
  question: 'Q?',
  options: ['a', 'b', 'c', 'd'],
  correctIndex,
  explanation: { text: 'because', citations: [{ source: 's1', quote: 'x' }] },
});

const topic = (day: number, category: Topic['category'] = 'science') => ({
  day,
  category,
  quiz: [q(0), q(1), q(2), q(3), q(0)],
});
const all = [0, 1, 2, 3, 0];

function fakeStore(
  initial: ProgressData = emptyProgress(),
): ProgressStore & { data: ProgressData } {
  const store = {
    data: initial,
    async load() {
      return store.data;
    },
    async update(change: (d: ProgressData) => ProgressData) {
      store.data = change(store.data);
      return store.data;
    },
    async reset() {
      store.data = emptyProgress();
    },
  };
  return store;
}

describe('dates', () => {
  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('formats local dates', () => {
    expect(localDate(new Date(2026, 10, 9, 23, 59))).toBe('2026-11-09');
  });
});

describe('quiz', () => {
  it('shuffle keeps every item', () => {
    expect(shuffle([1, 2, 3, 4], seeded(7)).sort()).toEqual([1, 2, 3, 4]);
  });
  it('maps correctIndex through the shuffle', () => {
    for (let s = 1; s < 50; s++) {
      const sq = shuffleQuestion(q(2), seeded(s));
      expect(sq.options[sq.correctIndex]).toBe('c');
      expect(toOriginalIndex(sq, sq.correctIndex)).toBe(2);
    }
  });
  it('scores original indices', () => {
    expect(scoreAnswers(topic(1).quiz, all)).toBe(5);
    expect(scoreAnswers(topic(1).quiz, [0, 0, 0, 0, 0])).toBe(2);
  });
});

describe('xp', () => {
  it('pays each action once per topic', () => {
    const data = emptyProgress();
    expect(actionXp(data, 1, 'summary', 't')?.xp).toBe(10);
    data.actions[1] = { summary: true };
    expect(actionXp(data, 1, 'summary', 't')).toBeNull();
    expect(actionXp(data, 2, 'summary', 't')?.xp).toBe(10);
  });
  it('pays the quiz on the first attempt only, with the perfect bonus', () => {
    const data = emptyProgress();
    expect(quizXp(data, 1, 5, 't').map((e) => e.xp)).toEqual([50, 15]);
    expect(quizXp(data, 1, 3, 't').map((e) => e.xp)).toEqual([30]);
    data.quizAttempts[1] = [{ at: 't', answers: all, score: 2 }];
    expect(quizXp(data, 1, 5, 't')).toEqual([]);
  });
});

describe('levels', () => {
  it.each([
    [0, 'Curious'],
    [299, 'Curious'],
    [300, 'Learner'],
    [900, 'Explorer'],
    [1800, 'Scholar'],
    [3000, 'Sage'],
    [4500, 'Polymath'],
    [6615, 'Polymath'],
  ])('%i XP is %s', (xp, name) => {
    expect(levelFor(xp).name).toBe(name);
  });
  it('computes progress to the next level', () => {
    expect(levelFor(600).progress).toBeCloseTo(0.5);
    expect(levelFor(600).xpToNext).toBe(300);
    expect(levelFor(5000).nextMinXp).toBeNull();
  });
  it('detects a crossed threshold', () => {
    expect(crossedLevel(290, 305)).toBe(true);
    expect(crossedLevel(300, 310)).toBe(false);
  });
});

describe('streak', () => {
  it('is 0 with no completion', () => {
    expect(computeStreak([], '2026-11-19')).toEqual({ current: 0, best: 0 });
  });
  it('counts consecutive days and ignores same-day duplicates', () => {
    const d = ['2026-11-17', '2026-11-18', '2026-11-18', '2026-11-19'];
    expect(computeStreak(d, '2026-11-19')).toEqual({ current: 3, best: 3 });
  });
  it('stays alive until the end of the next day', () => {
    expect(computeStreak(['2026-11-18'], '2026-11-19').current).toBe(1);
  });
  it('resets after a missed day but keeps best', () => {
    const d = ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-15'];
    expect(computeStreak(d, '2026-11-17')).toEqual({ current: 0, best: 3 });
    expect(computeStreak(d, '2026-11-15')).toEqual({ current: 1, best: 3 });
  });
  it('lists the last 7 days ending today', () => {
    const w = lastDays(['2026-11-19'], '2026-11-19');
    expect(w).toHaveLength(7);
    expect(w[6]).toEqual({ date: '2026-11-19', done: true, isToday: true });
    expect(w[0]?.date).toBe('2026-11-13');
  });
});

describe('garden', () => {
  it('maps categories to species and scores to stages', () => {
    expect(speciesFor('technology')).toBe('cactus');
    for (const c of CATEGORIES) expect(categoryFor(speciesFor(c))).toBe(c);
    expect(stageFor(2)).toBeNull();
    expect(stageFor(3)).toBe('bud');
    expect(stageFor(4)).toBe('bloom');
    expect(stageFor(5)).toBe('halo');
  });
  it('plants on a pass, upgrades on a better score, never downgrades', () => {
    let g = plantFromQuiz([], 1, 'science', 2, 't1');
    expect(g.change).toBe('none');
    g = plantFromQuiz(g.garden, 1, 'science', 3, 't2');
    expect(g.change).toBe('new');
    expect(g.plant).toMatchObject({ species: 'tulip', stage: 'bud', bestScore: 3 });
    g = plantFromQuiz(g.garden, 1, 'science', 5, 't3');
    expect(g.change).toBe('upgraded');
    expect(g.plant).toMatchObject({ stage: 'halo', plantedAt: 't2' });
    g = plantFromQuiz(g.garden, 1, 'science', 4, 't4');
    expect(g.change).toBe('none');
    expect(g.garden).toHaveLength(1);
    expect(g.garden[0]?.stage).toBe('halo');
  });
  it('places plants on 3 rows with a stable jitter', () => {
    expect(slotPosition(0, 5)).toEqual(slotPosition(0, 5));
    expect(slotPosition(4, 1).row).toBe(1);
    const p = slotPosition(3, 9);
    expect(p.x).toBeGreaterThanOrEqual(24 + 96 - 12);
    expect(p.x).toBeLessThanOrEqual(24 + 96 + 12);
    expect(canvasWidth(10, 390)).toBe(Math.max(390, 48 + 4 * 96));
  });
});

describe('progress use cases', () => {
  it('records an action once', async () => {
    const store = fakeStore();
    expect((await recordAction({ progress: store }, 1, 'facts')).xp).toBe(5);
    expect((await recordAction({ progress: store }, 1, 'facts')).xp).toBe(0);
  });

  it('gives quiz XP once; retakes still count for the streak and the garden', async () => {
    const store = fakeStore();
    const deps = { progress: store };
    const now = new Date(2026, 10, 19, 12);
    const first = await submitQuiz(deps, topic(1), [0, 1, 2, 0, 0], now); // 4/5
    expect(first).toMatchObject({
      score: 4,
      xp: 40,
      firstAttempt: true,
      plantChange: 'new',
      passed: true,
    });
    const retake = await submitQuiz(deps, topic(1), all, now);
    expect(retake).toMatchObject({ score: 5, xp: 0, firstAttempt: false, plantChange: 'upgraded' });
    expect(totalXp(store.data)).toBe(40);
    expect(store.data.completionDates).toEqual(['2026-11-19', '2026-11-19']);
  });

  it('a failed first attempt pays its XP but grows no plant', async () => {
    const store = fakeStore();
    const r = await submitQuiz(
      { progress: store },
      topic(2, 'history'),
      [3, 3, 3, 3, 3],
      new Date(),
    );
    expect(r).toMatchObject({ score: 1, xp: 10, passed: false, plantChange: 'none', plant: null });
  });

  it('a catch-up topic counts for the streak like today', async () => {
    const store = fakeStore();
    await submitQuiz({ progress: store }, topic(3), all, new Date(2026, 10, 18, 9));
    await submitQuiz({ progress: store }, topic(1), all, new Date(2026, 10, 19, 9));
    const s = summarize(store.data, new Date(2026, 10, 19, 20));
    expect(s.streak.current).toBe(2);
    expect(s.categories.science).toEqual({ grown: 2, total: SEASON_CATEGORY_COUNTS.science });
    expect(s.doneDays.sort()).toEqual([1, 3]);
  });

  it('reports a level-up when a threshold is crossed', async () => {
    const data = emptyProgress();
    data.xpEvents.push({ at: 't', day: 0, kind: 'debug', xp: 280 });
    const r = await submitQuiz({ progress: fakeStore(data) }, topic(4), all, new Date());
    expect(r.leveledUp).toBe(true);
    expect(r.levelAfter.name).toBe('Learner');
  });
});
