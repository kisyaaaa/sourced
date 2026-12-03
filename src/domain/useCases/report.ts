/** Report an error (SPEC.md §4 story 10): pick a sentence or a question, add up to 500 characters. */
import type { ReportSink } from '../ports';
import type { Topic } from '../types';

export const REPORT_MAX_CHARS = 500;

export type ReportTarget = { path: string; label: string; text: string };

/** Every sentence and question a reader can report, with the path used in the validation report. */
export function reportTargets(topic: Topic): ReportTarget[] {
  return [
    { path: 'hook', label: 'Intro', text: topic.hook.text },
    ...topic.summary.map((c, i) => ({
      path: `summary[${i}]`,
      label: `Summary ${i + 1}`,
      text: c.text,
    })),
    ...topic.facts.map((c, i) => ({
      path: `facts[${i}]`,
      label: `Fun fact ${i + 1}`,
      text: c.text,
    })),
    ...topic.quiz.map((q, i) => ({ path: `quiz[${i}]`, label: `Quiz ${i + 1}`, text: q.question })),
    { path: 'video', label: 'Video', text: topic.video.title },
    { path: 'other', label: 'Something else', text: 'Another part of this topic' },
  ];
}

/** Reports about the app itself (Settings) use day 0. */
export const APP_REPORT_DAY = 0;

export const APP_REPORT_TARGETS: ReportTarget[] = [
  {
    path: 'app/bug',
    label: 'Something does not work',
    text: 'A screen, a button, the video, a reminder…',
  },
  { path: 'app/fact', label: 'A fact seems wrong', text: 'Tell us which topic and which sentence' },
  { path: 'app/idea', label: 'An idea', text: 'Something you would like in Sourced' },
  { path: 'app/other', label: 'Something else', text: 'Anything we should know' },
];

export type ReportResult = { ok: true } | { ok: false; reason: 'empty' | 'tooLong' };

export async function reportError(
  deps: { reports: ReportSink },
  day: number,
  path: string,
  message: string,
): Promise<ReportResult> {
  const text = message.trim();
  if (text.length === 0) return { ok: false, reason: 'empty' };
  if (text.length > REPORT_MAX_CHARS) return { ok: false, reason: 'tooLong' };
  await deps.reports.enqueue({ day, path, message: text });
  return { ok: true };
}
