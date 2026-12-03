/** Levels (SPEC.md §6.3), cumulative XP. */
import { LEVELS } from './config';

export type LevelInfo = {
  index: number;
  name: string;
  minXp: number;
  /** Threshold of the next level, null at the top level. */
  nextMinXp: number | null;
  nextName: string | null;
  /** 0..1 progress towards the next level (1 at the top level). */
  progress: number;
  xpToNext: number;
};

export function levelFor(totalXp: number): LevelInfo {
  const xp = Math.max(0, totalXp);
  let index = 0;
  LEVELS.forEach((l, i) => {
    if (xp >= l.minXp) index = i;
  });
  const current = LEVELS[index] ?? LEVELS[0];
  const next = LEVELS[index + 1];
  if (!next) {
    return {
      index,
      name: current.name,
      minXp: current.minXp,
      nextMinXp: null,
      nextName: null,
      progress: 1,
      xpToNext: 0,
    };
  }
  return {
    index,
    name: current.name,
    minXp: current.minXp,
    nextMinXp: next.minXp,
    nextName: next.name,
    progress: (xp - current.minXp) / (next.minXp - current.minXp),
    xpToNext: next.minXp - xp,
  };
}

/** True when going from `before` to `after` XP crosses at least one threshold. */
export function crossedLevel(before: number, after: number): boolean {
  return levelFor(after).index > levelFor(before).index;
}
