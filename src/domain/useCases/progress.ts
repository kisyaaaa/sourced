/** Progress use cases: record actions, submit a quiz, read the progress summary. */
import { PASS_SCORE, SEASON_CATEGORY_COUNTS, XP } from '../config';
import { localDate } from '../dates';
import { categoryFor, plantFromQuiz, type Plant, type PlantChange } from '../garden';
import { levelFor, type LevelInfo } from '../levels';
import type { ActionKind, ProgressData, ProgressStore, XpEvent } from '../ports';
import { computeStreak, lastDays, type Streak } from '../streak';
import type { Category, Topic } from '../types';
import { actionXp, quizXp, totalXp } from '../xp';

export type ProgressDeps = { progress: ProgressStore };

export type XpGain = {
  xp: number;
  levelBefore: LevelInfo;
  levelAfter: LevelInfo;
  leveledUp: boolean;
};

function gain(before: ProgressData, after: ProgressData): XpGain {
  const b = totalXp(before);
  const a = totalXp(after);
  const levelBefore = levelFor(b);
  const levelAfter = levelFor(a);
  return { xp: a - b, levelBefore, levelAfter, leveledUp: levelAfter.index > levelBefore.index };
}

/** Record a reading action; pays XP once per topic. */
export async function recordAction(
  deps: ProgressDeps,
  day: number,
  kind: ActionKind,
  now: Date = new Date(),
): Promise<XpGain> {
  let before: ProgressData | null = null;
  const after = await deps.progress.update((data) => {
    before = data;
    const event = actionXp(data, day, kind, now.toISOString());
    if (!event) return data;
    return {
      ...data,
      actions: { ...data.actions, [day]: { ...data.actions[day], [kind]: true } },
      xpEvents: [...data.xpEvents, event],
    };
  });
  return gain(before ?? after, after);
}

export type QuizResult = XpGain & {
  score: number;
  firstAttempt: boolean;
  xpLines: { label: string; xp: number }[];
  plantChange: PlantChange;
  plant: Plant | null;
  passed: boolean;
};

/**
 * Submit a completed quiz. `answers` are ORIGINAL option indices (see quiz.toOriginalIndex).
 * XP only on the first attempt; any pass (≥ 3/5) can grow or upgrade a plant; the completion
 * date always counts for the streak.
 */
export async function submitQuiz(
  deps: ProgressDeps,
  topic: Pick<Topic, 'day' | 'category' | 'quiz'>,
  answers: number[],
  now: Date = new Date(),
): Promise<QuizResult> {
  const score = topic.quiz.reduce((s, q, i) => s + (answers[i] === q.correctIndex ? 1 : 0), 0);
  const at = now.toISOString();
  let before: ProgressData | null = null;
  let events: XpEvent[] = [];
  let change: PlantChange = 'none';
  let plant: Plant | null = null;

  const after = await deps.progress.update((data) => {
    before = data;
    events = quizXp(data, topic.day, score, at);
    const g = plantFromQuiz(data.garden, topic.day, topic.category, score, at);
    change = g.change;
    plant = g.plant;
    return {
      ...data,
      quizAttempts: {
        ...data.quizAttempts,
        [topic.day]: [...(data.quizAttempts[topic.day] ?? []), { at, answers, score }],
      },
      completionDates: [...data.completionDates, localDate(now)],
      xpEvents: [...data.xpEvents, ...events],
      garden: g.garden,
    };
  });

  const firstAttempt = (before ?? after).quizAttempts[topic.day] === undefined;
  const xpLines = events.map((e) => ({
    label:
      e.kind === 'perfect' ? 'Perfect quiz bonus' : `${score} correct × ${XP.perCorrectAnswer}`,
    xp: e.xp,
  }));
  return {
    ...gain(before ?? after, after),
    score,
    firstAttempt,
    xpLines,
    plantChange: change,
    plant,
    passed: score >= PASS_SCORE,
  };
}

export type ProgressSummary = {
  totalXp: number;
  level: LevelInfo;
  streak: Streak;
  week: { date: string; done: boolean; isToday: boolean }[];
  garden: Plant[];
  /** Days whose quiz has been completed at least once. */
  doneDays: number[];
  quizAccuracy: number | null;
  /** Plants per category + topics in that category in the season. */
  categories: Record<Category, { grown: number; total: number }>;
  actions: ProgressData['actions'];
};

export function summarize(data: ProgressData, now: Date): ProgressSummary {
  const xp = totalXp(data);
  const today = localDate(now);
  const attempts = Object.values(data.quizAttempts).flat();
  const answered = attempts.length * 5;
  const correct = attempts.reduce((s, a) => s + a.score, 0);
  const categories = Object.fromEntries(
    Object.entries(SEASON_CATEGORY_COUNTS).map(([c, total]) => [c, { grown: 0, total }]),
  ) as ProgressSummary['categories'];
  // The species encodes the category, so the count is right even offline (no topic needed).
  for (const p of data.garden) categories[categoryFor(p.species)].grown += 1;
  return {
    totalXp: xp,
    level: levelFor(xp),
    streak: computeStreak(data.completionDates, today),
    week: lastDays(data.completionDates, today, 7),
    garden: data.garden,
    doneDays: Object.keys(data.quizAttempts).map(Number),
    quizAccuracy: answered > 0 ? correct / answered : null,
    categories,
    actions: data.actions,
  };
}

/** Dev-only: add XP to test the level-up modal. */
export async function addDebugXp(
  deps: ProgressDeps,
  xp: number,
  now: Date = new Date(),
): Promise<XpGain> {
  let before: ProgressData | null = null;
  const after = await deps.progress.update((data) => {
    before = data;
    return {
      ...data,
      xpEvents: [...data.xpEvents, { at: now.toISOString(), day: 0, kind: 'debug', xp }],
    };
  });
  return gain(before ?? after, after);
}
