import { Bell } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DEFAULT_REMINDER } from '@/domain/ports';
import { useCases } from '@/services';
import { AppText } from '@/ui/components/AppText';
import { PillButton } from '@/ui/components/PillButton';
import { Sheet } from '@/ui/components/Sheet';
import { formatTime } from '@/ui/format';
import { colors, radius } from '@/ui/theme';

const TIME = formatTime(DEFAULT_REMINDER.hour, DEFAULT_REMINDER.minute);

/**
 * User story 7: after the first completed quiz (never on first launch), explain the reminder before
 * the OS permission prompt. Also keeps an active reminder in sync (skip today once its quiz is done).
 */
export function ReminderOffer() {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    useCases.afterQuiz().then(setVisible, () => undefined);
  }, []);

  const accept = async () => {
    setBusy(true);
    try {
      const r = await useCases.setReminder({
        enabled: true,
        hour: DEFAULT_REMINDER.hour,
        minute: DEFAULT_REMINDER.minute,
      });
      if (r.ok) setVisible(false);
      else
        setNote('Notifications are off for Sourced. You can turn them on in your phone settings.');
    } catch {
      setNote('Could not set the reminder. You can try again in Settings.');
    } finally {
      setBusy(false);
    }
  };

  const decline = () => {
    useCases.dismissReminderOffer().catch(() => undefined);
    setVisible(false);
  };

  return (
    <Sheet
      visible={visible}
      onClose={decline}
      title="Keep the habit?"
      footer={
        <>
          <PillButton label={`Remind me at ${TIME}`} loading={busy} onPress={accept} />
          <PillButton label="Not now" variant="secondary" onPress={decline} />
        </>
      }
    >
      <View style={styles.icon}>
        <Bell size={36} color={colors.ink} />
      </View>
      <AppText>
        Sourced can remind you once a day when the new topic opens. No reminder on days you have
        already done the quiz. You can change the time or turn it off in Settings.
      </AppText>
      {note ? <AppText variant="uiStrong">{note}</AppText> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  icon: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.butter,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
