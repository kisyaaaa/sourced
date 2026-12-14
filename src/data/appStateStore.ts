/** App flags on the phone (AsyncStorage) + the clock with the demo date shift. */
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  AVATARS,
  DEFAULT_ASSISTANT,
  DEFAULT_REMINDER,
  type AppStateStore,
  type AssistantSettings,
  type AssistantSettingsStore,
  type Clock,
  type ReminderSettings,
} from '@/domain/ports';

const ONBOARDED = 'app:onboarded';
const OFFSET = 'debug:dayOffset';
const REMINDER = 'settings:reminder';
const ASSISTANT = 'settings:assistant';
const SEASON_START = 'season:start';
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Demo tools (date shift, "Add 300 XP", design gallery): on in development, and in a build made with
 * EXPO_PUBLIC_DEMO_TOOLS=1 (the APK for the grader, eas.json) so every day of the season can be shown.
 */
export const DEMO_TOOLS = __DEV__ || process.env.EXPO_PUBLIC_DEMO_TOOLS === '1';

// Kept in memory so the clock stays synchronous; loaded once at start-up.
let dayOffset = 0;

export const appStateStore: AppStateStore = {
  async isOnboarded() {
    return (await AsyncStorage.getItem(ONBOARDED)) === '1';
  },
  async setOnboarded() {
    await AsyncStorage.setItem(ONBOARDED, '1');
  },
  async getDayOffset() {
    if (!DEMO_TOOLS) return 0;
    const v = Number(await AsyncStorage.getItem(OFFSET));
    dayOffset = Number.isFinite(v) ? v : 0;
    return dayOffset;
  },
  async setDayOffset(days) {
    if (!DEMO_TOOLS) return;
    dayOffset = days;
    await AsyncStorage.setItem(OFFSET, String(days));
  },
  async getReminder() {
    try {
      const raw = JSON.parse(
        (await AsyncStorage.getItem(REMINDER)) ?? 'null',
      ) as Partial<ReminderSettings> | null;
      return { ...DEFAULT_REMINDER, ...(raw && typeof raw === 'object' ? raw : {}) };
    } catch {
      return DEFAULT_REMINDER;
    }
  },
  async setReminder(settings) {
    await AsyncStorage.setItem(REMINDER, JSON.stringify(settings));
  },
  async getSeasonStart() {
    const v = await AsyncStorage.getItem(SEASON_START);
    return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
  },
  async setSeasonStart(date) {
    await AsyncStorage.setItem(SEASON_START, date);
  },
};

/** Assistant mode: chosen companion and voice. */
export const assistantSettingsStore: AssistantSettingsStore = {
  async get() {
    try {
      const raw = JSON.parse(
        (await AsyncStorage.getItem(ASSISTANT)) ?? 'null',
      ) as Partial<AssistantSettings> | null;
      if (!raw || typeof raw !== 'object') return DEFAULT_ASSISTANT;
      return {
        avatar: AVATARS.includes(raw.avatar as never)
          ? (raw.avatar as AssistantSettings['avatar'])
          : 'luna',
        voice: typeof raw.voice === 'string' ? raw.voice : null,
        chosen: raw.chosen === true,
      };
    } catch {
      return DEFAULT_ASSISTANT;
    }
  },
  async set(settings) {
    await AsyncStorage.setItem(ASSISTANT, JSON.stringify(settings));
  },
};

export const clock: Clock = {
  now: () => new Date(Date.now() + (DEMO_TOOLS ? dayOffset * DAY_MS : 0)),
};
