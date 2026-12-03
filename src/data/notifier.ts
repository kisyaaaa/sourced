/**
 * Local daily reminder with expo-notifications (SPEC.md §12). No push, no server: the OS fires
 * the notifications, so the app does no background work (battery).
 *
 * Instead of one repeating DAILY trigger, the next 7 reminders are scheduled as DATE triggers:
 * this lets us skip today when today's quiz is done and still keep reminding on the following days
 * even if the app is not opened. The week is rebuilt on every app open and after every quiz.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Notifier } from '@/domain/ports';

const CHANNEL = 'daily';
const PREFIX = 'daily-topic';
const DAYS_AHEAD = 7;

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Daily topic',
    // eslint-disable-next-line import/namespace -- the enum exists (types check it); the import plugin cannot follow its re-export
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

async function cancelAll() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(PREFIX))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

/** Show reminders as a banner even when the app is open. Call once at start-up. */
export function installNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export const expoNotifier: Notifier = {
  async requestPermission() {
    await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  },

  async scheduleDaily(hour, minute, startTomorrow) {
    await ensureChannel();
    await cancelAll();
    const now = new Date();
    for (let i = startTomorrow ? 1 : 0; i <= DAYS_AHEAD; i++) {
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute);
      if (at.getTime() <= now.getTime()) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: `${PREFIX}-${i}`,
        content: {
          title: "Today's topic is ready",
          body: 'Five minutes, one new idea — with a source for every fact.',
          data: { kind: 'daily-topic' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: at,
          channelId: CHANNEL,
        },
      });
    }
  },

  async cancel() {
    await cancelAll();
  },
};

/**
 * Calls `onTap` when the user opens the app from a reminder: once for a cold start (the response
 * that launched the app) and then for every tap while the app runs. Returns an unsubscribe function.
 */
export function subscribeToReminderTaps(onTap: () => void): () => void {
  const isReminder = (r: Notifications.NotificationResponse | null) =>
    r?.notification.request.content.data?.kind === 'daily-topic';
  if (isReminder(Notifications.getLastNotificationResponse())) {
    Notifications.clearLastNotificationResponse();
    onTap();
  }
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    if (isReminder(r)) onTap();
  });
  return () => sub.remove();
}
