/** XP rules (SPEC.md §6.2): each action pays once per topic; quiz XP on the first attempt only. */
import { QUIZ_LENGTH, XP } from './config';
import type { ActionKind, ProgressData, XpEvent } from './ports';

export function totalXp(data: Pick<ProgressData, 'xpEvents'>): number {
  return data.xpEvents.reduce((sum, e) => sum + e.xp, 0);
}

export function xpForDay(data: Pick<ProgressData, 'xpEvents'>, day: number): number {
  return data.xpEvents.filter((e) => e.day === day).reduce((sum, e) => sum + e.xp, 0);
}

/** XP event for an action, or null if this action already paid for this topic. */
export function actionXp(
  data: ProgressData,
  day: number,
  kind: ActionKind,
  at: string,
): XpEvent | null {
  if (data.actions[day]?.[kind]) return null;
  return { at, day, kind, xp: XP[kind] };
}

/**
 * XP events for a completed quiz. Only the first completed attempt pays:
 * 10 per correct answer, +15 for 5/5.
 */
export function quizXp(data: ProgressData, day: number, score: number, at: string): XpEvent[] {
  const previous = data.quizAttempts[day]?.length ?? 0;
  if (previous > 0) return [];
  const events: XpEvent[] = [];
  if (score > 0) events.push({ at, day, kind: 'quiz', xp: score * XP.perCorrectAnswer });
  if (score === QUIZ_LENGTH) events.push({ at, day, kind: 'perfect', xp: XP.perfectBonus });
  return events;
}
