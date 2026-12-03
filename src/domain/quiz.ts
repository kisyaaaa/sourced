/** Quiz scoring (SPEC.md §6.5): options shuffled per attempt, correctIndex mapped. */
import type { QuizQuestion } from './types';

export type ShuffledQuestion = {
  question: QuizQuestion;
  /** Options in display order. */
  options: string[];
  /** order[displayIndex] = original option index. */
  order: number[];
  /** Index of the right answer in display order. */
  correctIndex: number;
};

/** Fisher–Yates with an injectable random source (tests pass a seeded one). */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = a[i] as T;
    a[i] = a[j] as T;
    a[j] = tmp;
  }
  return a;
}

export function shuffleQuestion(
  q: QuizQuestion,
  random: () => number = Math.random,
): ShuffledQuestion {
  const order = shuffle([0, 1, 2, 3], random);
  return {
    question: q,
    options: order.map((i) => q.options[i] ?? ''),
    order,
    correctIndex: order.indexOf(q.correctIndex),
  };
}

/** Map a displayed choice back to the original option index (stored in attempts). */
export function toOriginalIndex(sq: ShuffledQuestion, displayIndex: number): number {
  return sq.order[displayIndex] ?? -1;
}

/** Score = number of answers (original indices) equal to correctIndex. */
export function scoreAnswers(
  questions: readonly QuizQuestion[],
  answers: readonly number[],
): number {
  return questions.reduce((sum, q, i) => sum + (answers[i] === q.correctIndex ? 1 : 0), 0);
}
