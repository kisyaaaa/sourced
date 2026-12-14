/**
 * Interfaces the domain depends on; implemented in src/data (and by fakes in tests).
 */
import type { AssistantReply, AssistantTurn, VoiceOption } from './assistant';
import type { Plant } from './garden';
import type { Topic } from './types';

export type ActionKind = 'summary' | 'facts' | 'video' | 'deepDive';

export type QuizAttempt = { at: string; answers: number[]; score: number };

export type XpEvent = {
  at: string;
  day: number;
  /** `debug` = dev-only button to force a level-up. */
  kind: ActionKind | 'quiz' | 'perfect' | 'debug';
  xp: number;
};

export type ProgressData = {
  actions: Record<number, Partial<Record<ActionKind, boolean>>>;
  quizAttempts: Record<number, QuizAttempt[]>;
  /** Local calendar dates (YYYY-MM-DD) of completed quizzes, used for the streak. */
  completionDates: string[];
  xpEvents: XpEvent[];
  /** Ordered by plantedAt (DESIGN.md §4.2). */
  garden: Plant[];
};

export interface TopicSource {
  /** Topic for a given day, from cache or network; null if unavailable. */
  getTopic(day: number): Promise<Topic | null>;
  /** All topics already published at `now`. */
  listPublished(now: Date): Promise<Topic[]>;
}

export interface ProgressStore {
  load(): Promise<ProgressData>;
  /** Read-modify-write, applied one after the other (no lost updates). Returns the saved data. */
  update(change: (data: ProgressData) => ProgressData): Promise<ProgressData>;
  reset(): Promise<void>;
}

export function emptyProgress(): ProgressData {
  return { actions: {}, quizAttempts: {}, completionDates: [], xpEvents: [], garden: [] };
}

export interface Notifier {
  /** Asks the OS once; returns true if notifications are allowed. */
  requestPermission(): Promise<boolean>;
  /**
   * One daily reminder at hour:minute. `startTomorrow` = today's quiz is already done, so the first
   * reminder is tomorrow (SPEC.md §12). Replaces any reminder scheduled before.
   */
  scheduleDaily(hour: number, minute: number, startTomorrow: boolean): Promise<void>;
  cancel(): Promise<void>;
}

/** Daily reminder settings, stored on the phone. `asked` = the explanation sheet was shown once. */
export type ReminderSettings = { enabled: boolean; hour: number; minute: number; asked: boolean };

export const DEFAULT_REMINDER: ReminderSettings = {
  enabled: false,
  hour: 19,
  minute: 0,
  asked: false,
};

export type ErrorReport = { day: number; path: string; message: string };

/** Anonymous error reports (user story 10): queued on the phone, sent when online. */
export interface ReportSink {
  /** Adds the report to the local queue (works offline) and tries to send the queue. */
  enqueue(report: ErrorReport): Promise<void>;
  /** Sends queued reports; returns how many are still waiting. Never throws. */
  flush(): Promise<number>;
}

/** Current time; the data layer adds the dev-only day offset (demo date shift). */
export interface Clock {
  now(): Date;
}

/** Small app flags stored on the phone. */
export interface AppStateStore {
  isOnboarded(): Promise<boolean>;
  setOnboarded(): Promise<void>;
  /** Dev-only demo shift, in days (0 = real date). */
  getDayOffset(): Promise<number>;
  setDayOffset(days: number): Promise<void>;
  getReminder(): Promise<ReminderSettings>;
  setReminder(settings: ReminderSettings): Promise<void>;
  /** First day of this learner's season (YYYY-MM-DD), null before the first launch. */
  getSeasonStart(): Promise<string | null>;
  setSeasonStart(date: string): Promise<void>;
}

/** Thrown by a TopicSource when the network failed and the topic is not in the offline cache. */
export class TopicUnavailableError extends Error {
  constructor(message = 'Topic not available offline') {
    super(message);
    this.name = 'TopicUnavailableError';
  }
}

/**
 * Assistant mode (SPEC.md §16): who answers the learner. The verified topics (on the phone), or the
 * assistant server (Gemini; Google Search when switched on). The server keeps the AI key; the phone never sees it.
 * A failure rejects with an Error whose message can be said aloud.
 */
export interface AssistantApi {
  /** Next reply for the conversation so far. */
  reply(turns: AssistantTurn[]): Promise<AssistantReply>;
}

/** Text-to-speech. `speak` resolves when the phone has finished speaking (or was stopped). */
export interface Speaker {
  /** `voice` = id from voices(); null = the phone's default English voice. `rate`: 1 = normal speed. */
  speak(text: string, voice?: string | null, rate?: number): Promise<void>;
  stop(): void;
  voices(): Promise<VoiceOption[]>;
}

/** The 4 companions of assistant mode (FR-18); their look lives in src/ui/companions.ts. */
export const AVATARS = ['luna', 'pip', 'sprout', 'mochi'] as const;
export type AvatarId = (typeof AVATARS)[number];

/** Chosen companion, stored on the phone (`settings:assistant`). `chosen` = the picker was used once. */
export type AssistantSettings = { avatar: AvatarId; voice: string | null; chosen: boolean };

export const DEFAULT_ASSISTANT: AssistantSettings = { avatar: 'luna', voice: null, chosen: false };

export interface AssistantSettingsStore {
  get(): Promise<AssistantSettings>;
  set(settings: AssistantSettings): Promise<void>;
}

/** Speech-to-text. Resolves with what the person said ('' if nothing was heard). */
export interface Listener {
  listen(): Promise<string>;
  stop(): void;
}
