/**
 * Composition root: the only place that connects the domain (use cases) to the data layer.
 * The UI imports use cases from here, never from src/data.
 */
import { appStateStore, assistantSettingsStore, clock } from '@/data/appStateStore';
import { assistantServer } from '@/data/assistantServer';
import { topicCache } from '@/data/cache';
import { expoNotifier, installNotificationHandler, subscribeToReminderTaps } from '@/data/notifier';
import { reportQueue } from '@/data/reportQueue';
import { onReconnect } from '@/data/reconnect';
import { expoSpeaker } from '@/data/speaker';
import { firestoreTopicSource } from '@/data/topicRepository';
import { asyncStorageProgressStore } from '@/data/progressStore';
import { todayDay } from '@/domain/calendar';
import { localDate } from '@/domain/dates';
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

async function getProgress(): Promise<ProgressSummary> {
  return summarize(await deps.progress.load(), clock.now());
}

export const useCases = {
  /** Load persisted app state (demo date shift). Call once at start-up. */
  init: async () => {
    await appStateStore.getDayOffset();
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
      const day = todayDay(clock.now());
      if (day !== null) open(day);
    }),
  now: () => clock.now(),
  today: () => localDate(clock.now()),
  openTopic: (day: number) => openTopic(deps, day, clock.now()),
  getArchive: () => getArchive(deps, clock.now()),
  getToday: () => getToday(deps, clock.now()),
  getProgress,
  recordAction: (day: number, kind: ActionKind) => recordAction(deps, day, kind, clock.now()),
  submitQuiz: (topic: Topic, answers: number[]) => submitQuiz(deps, topic, answers, clock.now()),
  resetProgress: () => deps.progress.reset(),
  addDebugXp: (xp: number) => addDebugXp(deps, xp, clock.now()),
  isOnboarded: () => appStateStore.isOnboarded(),
  finishOnboarding: () => appStateStore.setOnboarded(),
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
  flushReports: () => reportQueue.flush(),
  // Assistant mode (SPEC.md §16)
  /** true when this build knows the assistant server: typed questions can get an AI answer. */
  webSearchAvailable: assistantServer !== null,
  /** A new conversation: verified topics first, other questions to the assistant server (AI). */
  newAssistant: () =>
    createTopicAssistant({ topics: deps.topics, web: assistantServer }, () => clock.now()),
  speak: (text: string, voice: string | null) => companionVoice.speak(text, voice),
  stopSpeaking: () => companionVoice.stop(),
  listVoices: () => listVoices(expoSpeaker),
  getAssistantSettings: () => getAssistantSettings(assistantSettingsStore, expoSpeaker),
  saveAssistantSettings: (change: Pick<AssistantSettings, 'avatar' | 'voice'>) =>
    saveAssistantSettings(assistantSettingsStore, change),
};
