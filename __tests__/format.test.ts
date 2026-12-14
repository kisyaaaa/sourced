import { countOf, withArticle } from '@/ui/format';
import { LEVELS } from '@/domain/config';

describe('withArticle', () => {
  it('uses "an" before a vowel and "a" otherwise', () => {
    expect(withArticle('Explorer')).toBe('an Explorer');
    expect(withArticle('Learner')).toBe('a Learner');
    expect(withArticle('Scholar')).toBe('a Scholar');
  });

  it('gives a correct sentence for every level name', () => {
    const names = LEVELS.map((l) => l.name);
    expect(names.map(withArticle)).toEqual(
      names.map((n) => (/^[AEIOU]/.test(n) ? `an ${n}` : `a ${n}`)),
    );
  });
});

describe('countOf', () => {
  it('is singular only for 1', () => {
    expect(countOf(0, 'plant')).toBe('0 plants');
    expect(countOf(1, 'plant')).toBe('1 plant');
    expect(countOf(2, 'day')).toBe('2 days');
  });

  it('accepts an irregular plural', () => {
    expect(countOf(3, 'quiz', 'quizzes')).toBe('3 quizzes');
  });
});
