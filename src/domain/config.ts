/** Business constants (SPEC.md §6). */

/**
 * Server schedule only (`publishAt` in Firestore): day 6 became readable on this date, 00:00
 * Asia/Ho_Chi_Minh (UTC+7), days 1-5 before it, days 7-13 one a day until Dec 10. In the app, each
 * learner's day 1 is the day of the first launch (calendar.ts).
 */
export const LAUNCH_DATE = '2026-12-03';
export const LAUNCH_DAY = 6;
export const TIMEZONE_OFFSET_HOURS = 7;
/** Season 1 = the topics that are written and verified; grows when new topics are added. */
export const SEASON_LENGTH = 13;

export const XP = {
  summary: 10,
  facts: 5,
  video: 20,
  deepDive: 5,
  perCorrectAnswer: 10,
  perfectBonus: 15,
} as const;

/**
 * How the companion speaks in assistant mode: `rate` 1 = the phone's normal speed; a pause after
 * each sentence so a listener (driving, cooking) can follow.
 */
export const SPEECH = { rate: 0.9, sentencePauseMs: 550 } as const;

/** Reading condition for the summary XP. */
export const SUMMARY_MIN_SECONDS = 20;
/** Share of the video that must be played. */
export const VIDEO_MIN_RATIO = 0.7;

export const LEVELS = [
  { name: 'Curious', minXp: 0 },
  { name: 'Learner', minXp: 300 },
  { name: 'Explorer', minXp: 900 },
  { name: 'Scholar', minXp: 1800 },
  { name: 'Sage', minXp: 3000 },
  { name: 'Polymath', minXp: 4500 },
] as const;

/** A quiz is passed at this score or more (grows a plant, DESIGN.md §4). */
export const PASS_SCORE = 3;
export const QUIZ_LENGTH = 5;

/** Topics per category in Season 1 (13 topics, see content/topics). Checked by a test. */
export const SEASON_CATEGORY_COUNTS = {
  science: 3,
  history: 3,
  arts: 2,
  society: 1,
  technology: 1,
  planet: 3,
} as const;

/** Topics kept offline: today + the last 10 open ones. */
export const CACHE_SIZE = 11;
