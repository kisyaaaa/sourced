/**
 * Composition root: the only place that connects the domain (use cases) to the data layer.
 * The UI imports use cases from here, never from src/data.
 */
import { DEMO_TOOLS, appStateStore, assistantSettingsStore, clock } from '@/data/appStateStore';
import { assistantServer } from '@/data/assistantServer';
import { topicCache } from '@/data/cache';
import { expoNotifier, installNotificationHandler, subscribeToReminderTaps } from '@/data/notifier';
import { reportQueue } from '@/data/reportQueue';
import { onReconnect, watchOnline } from '@/data/network';
import { expoSpeaker } from '@/data/speaker';
import { firestoreTopicSource } from '@/data/topicRepository';
import { asyncStorageProgressStore } from '@/data/progressStore';
import { todayDay } from '@/domain/calendar';
import type { ActionKind, AssistantSettings } from '@/domain/ports';
import type { Topic } from '@/domain/types';
import {
  addDebugXp,
  recordAction,
  submitQuiz,
  summarize,
  type ProgressSummary,
} from '@/domain/useCases/progress';
import {
  afterQuiz,
  dismissReminderOffer,
  getReminder,
  refreshReminder,
  setReminder,
} from '@/domain/useCases/reminder';
import {
  createPacedVoice,
  createTopicAssistant,
  getAssistantSettings,
  listVoices,
  saveAssistantSettings,
} from '@/domain/useCases/assistant';
import { reportError } from '@/domain/useCases/report';
import { getSeasonStart, restartSeason } from '@/domain/useCases/season';
import { getArchive, getToday, openTopic } from '@/domain/useCases/topics';

const deps = {
  topics: firestoreTopicSource,
  progress: asyncStorageProgressStore,
  appState: appStateStore,
  notifier: expoNotifier,
  reports: reportQueue,
};

/** Assistant mode's voice: one sentence at a time, with pauses (SPEECH in domain/config.ts). */
const companionVoice = createPacedVoice(expoSpeaker);

let stopReconnect: (() => void) | null = null;

/** This learner's day 1 (the first launch), as YYYY-MM-DD. */
const seasonStart = () => getSeasonStart(deps, clock.now());

async function getProgress(): Promise<ProgressSummary> {
  return summarize(await deps.progress.load(), clock.now());
}

export const useCases = {
  /**
   * Call once at start-up: loads the demo date shift, sets day 1 on the first launch, then starts the
   * background chores (reminders, queued reports, cache clean-up) without waiting for them.
   */
  init: async () => {
    await appStateStore.getDayOffset();
    await seasonStart(); // first launch: day 1 opens today
    installNotificationHandler();
    // Background chores: never block the start-up on them.
    refreshReminder(deps, clock.now()).catch(() => undefined);
    reportQueue.flush().catch(() => undefined);
    // A report written offline is sent as soon as the connection comes back (not at the next start).
    if (!stopReconnect)
      stopReconnect = onReconnect(() => void reportQueue.flush().catch(() => undefined));
    topicCache.dropLegacy().catch(() => undefined);
  },
  /** Opens today's topic when a reminder is tapped; returns an unsubscribe function. */
  onReminderTap: (open: (day: number) => void) =>
    subscribeToReminderTaps(() => {
      void seasonStart().then((start) => {
        const day = todayDay(clock.now(), start);
        if (day !== null) open(day);
      });
    }),
  now: () => clock.now(),
  openTopic: async (day: number) => openTopic(deps, day, clock.now(), await seasonStart()),
  getArchive: async () => getArchive(deps, clock.now(), await seasonStart()),
  getToday: async () => getToday(deps, clock.now(), await seasonStart()),
  /** Today's day number in this learner's season (null before day 1), for the demo date tool. */
  todayDay: async () => todayDay(clock.now(), await seasonStart()),
  getProgress,
  recordAction: (day: number, kind: ActionKind) => recordAction(deps, day, kind, clock.now()),
  submitQuiz: (topic: Topic, answers: number[]) => submitQuiz(deps, topic, answers, clock.now()),
  /** Clears the progress and starts the season again: day 1 opens today. */
  resetProgress: () => restartSeason(deps, clock.now()),
  addDebugXp: (xp: number) => addDebugXp(deps, xp, clock.now()),
  isOnboarded: () => appStateStore.isOnboarded(),
  finishOnboarding: () => appStateStore.setOnboarded(),
  /** Demo tools shown (development, or the grader's APK). */
  demoTools: DEMO_TOOLS,
  getDayOffset: () => appStateStore.getDayOffset(),
  setDayOffset: (days: number) => appStateStore.setDayOffset(days),
  getReminder: () => getReminder(deps),
  setReminder: (change: { enabled: boolean; hour: number; minute: number }) =>
    setReminder(deps, change, clock.now()),
  /** After a completed quiz; true = offer the daily reminder now. */
  afterQuiz: () => afterQuiz(deps, clock.now()),
  dismissReminderOffer: () => dismissReminderOffer(deps),
  reportError: (day: number, path: string, message: string) =>
    reportError(deps, day, path, message),
  /** Online/offline changes for the offline banner; returns the unsubscribe function. */
  watchOnline: (listener: (online: boolean) => void) => watchOnline(listener),
  // Assistant mode (SPEC.md §16)
  /** true when this build knows the assistant server: typed questions can get an AI answer. */
  webSearchAvailable: assistantServer !== null,
  /** A new conversation: verified topics first, other questions to the assistant server (AI). */
  newAssistant: () =>
    createTopicAssistant({ topics: deps.topics, seasonStart, web: assistantServer }, () =>
      clock.now(),
    ),
  speak: (text: string, voice: string | null) => companionVoice.speak(text, voice),
  stopSpeaking: () => companionVoice.stop(),
  listVoices: () => listVoices(expoSpeaker),
  getAssistantSettings: () => getAssistantSettings(assistantSettingsStore, expoSpeaker),
  saveAssistantSettings: (change: Pick<AssistantSettings, 'avatar' | 'voice'>) =>
    saveAssistantSettings(assistantSettingsStore, change),
};
