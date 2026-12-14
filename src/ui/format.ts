/** Display formatting (English UI). */

/** "Thursday 19 November" from a Date. */
export function formatLongDate(d: Date): string {
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** "29 Nov" from YYYY-MM-DD (calendar date, no time zone shift). */
export function formatDay(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

/** "19 November 2026" from an ISO timestamp. */
export function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** "M" for a Monday: the weekday initial of a YYYY-MM-DD date (for the week of dots). */
export function weekdayInitial(isoDate: string): string {
  return ['S', 'M', 'T', 'W', 'T', 'F', 'S'][new Date(`${isoDate}T12:00:00`).getDay()] ?? '';
}

/** "19:00" (24-hour clock, as used in Vietnam and Switzerland). */
export function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** "an Explorer", "a Learner": the English indefinite article for a level name. */
export function withArticle(word: string): string {
  return `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
}

/** "1 plant", "2 plants": a count with its noun, singular when the count is 1. */
export function countOf(n: number, singular: string, plural = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : plural}`;
}
