/**
 * Shared topic schema (SPEC.md §7 = TOPIC_AUTHORING.md §6). Change both docs if you change this.
 * Imported by the app (src/domain/types.ts) and by tools/ scripts.
 */
import { z } from 'zod';

export const CATEGORIES = [
  'science',
  'history',
  'arts',
  'society',
  'technology',
  'planet',
] as const;
export const MAX_DAY = 63;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');
const sourceId = z
  .string()
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    'source id must be kebab-case, e.g. "s1" or "nasa-greenhouse"',
  );

export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export const citationSchema = z.object({
  source: sourceId,
  quote: z
    .string()
    .min(1)
    .refine((q) => wordCount(q) <= 40, 'quote must be at most 40 words'),
});

export const claimSchema = z.object({
  text: z.string().min(1),
  citations: z.array(citationSchema).min(1, 'every claim needs at least 1 citation'),
});

const option = z.string().min(1);

export const quizQuestionSchema = z.object({
  question: z.string().min(1),
  options: z.tuple([option, option, option, option]),
  correctIndex: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  explanation: claimSchema,
});

export const sourceSchema = z.object({
  id: sourceId,
  title: z.string().min(1),
  publisher: z.string().min(1),
  url: z.url(),
  tier: z.enum(['A', 'B', 'C']),
  language: z.enum(['en', 'fr']),
  doi: z.string().min(1).nullable(),
  accessedOn: isoDate,
});

export const topicSchema = z
  .object({
    schemaVersion: z.literal(1),
    day: z.number().int().min(1).max(MAX_DAY),
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'slug must be kebab-case'),
    title: z.string().min(1).max(60),
    category: z.enum(CATEGORIES),
    hook: claimSchema.refine((c) => wordCount(c.text) <= 25, 'hook must be at most 25 words'),
    summary: z
      .array(claimSchema)
      .min(6)
      .max(10)
      .refine((s) => {
        const n = s.reduce((sum, c) => sum + wordCount(c.text), 0);
        return n >= 150 && n <= 200;
      }, 'summary must be 150-200 words in total'),
    facts: z.array(claimSchema).length(3),
    video: z.object({
      youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/, 'youtubeId must be 11 characters'),
      url: z.url(),
      title: z.string().min(1),
      channelName: z.string().min(1),
      channelUrl: z.url(),
      durationMinutes: z.number().min(3).max(15),
    }),
    deepDive: z.object({
      type: z.enum(['article', 'study']),
      title: z.string().min(1),
      publisher: z.string().min(1),
      url: z.url(),
      doi: z.string().min(1).nullable(),
      whyRead: z.string().min(1),
      source: sourceId,
    }),
    quiz: z.array(quizQuestionSchema).length(5),
    sources: z.array(sourceSchema).min(1),
    authoringNotes: z.object({
      droppedClaims: z.array(z.string()),
      uncertainties: z.array(z.string()),
    }),
    verification: z.object({ checkedOn: isoDate, status: z.enum(['pass', 'fail']) }).optional(),
  })
  .superRefine((t, ctx) => {
    const ids = new Set(t.sources.map((s) => s.id));
    if (ids.size !== t.sources.length) {
      ctx.addIssue({ code: 'custom', path: ['sources'], message: 'duplicate source id' });
    }
    const checkClaim = (c: z.infer<typeof claimSchema>, path: (string | number)[]) =>
      c.citations.forEach((cit, i) => {
        if (!ids.has(cit.source)) {
          ctx.addIssue({
            code: 'custom',
            path: [...path, 'citations', i, 'source'],
            message: `unknown source "${cit.source}"`,
          });
        }
      });
    checkClaim(t.hook, ['hook']);
    t.summary.forEach((c, i) => checkClaim(c, ['summary', i]));
    t.facts.forEach((c, i) => checkClaim(c, ['facts', i]));
    t.quiz.forEach((q, i) => checkClaim(q.explanation, ['quiz', i, 'explanation']));
    if (!ids.has(t.deepDive.source)) {
      ctx.addIssue({ code: 'custom', path: ['deepDive', 'source'], message: 'unknown source' });
    }
    if (t.deepDive.type === 'study' && !t.deepDive.doi) {
      ctx.addIssue({ code: 'custom', path: ['deepDive', 'doi'], message: 'a study needs a DOI' });
    }
    t.sources.forEach((s, i) => {
      if (s.tier === 'A' && !s.doi) {
        ctx.addIssue({
          code: 'custom',
          path: ['sources', i, 'doi'],
          message: 'tier A needs a DOI',
        });
      }
    });
    if (t.video.url !== `https://www.youtube.com/watch?v=${t.video.youtubeId}`) {
      ctx.addIssue({ code: 'custom', path: ['video', 'url'], message: 'url must match youtubeId' });
    }
  });

export type Citation = z.infer<typeof citationSchema>;
export type Claim = z.infer<typeof claimSchema>;
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type Topic = z.infer<typeof topicSchema>;
export type Category = Topic['category'];
