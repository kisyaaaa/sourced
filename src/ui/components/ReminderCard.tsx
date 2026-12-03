import { Bell, Minus, Plus } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import type { ReminderSettings } from '@/domain/ports';
import { useCases } from '@/services';
import { AppText } from '@/ui/components/AppText';
import { Card } from '@/ui/components/Card';
import { IconCircle } from '@/ui/components/IconCircle';
import { formatTime } from '@/ui/format';
import { colors, space } from '@/ui/theme';

const STEP = 15;

/** Settings: daily reminder on/off + time (15-minute steps). States: loading · on · off · denied. */
export function ReminderCard({ onMessage }: { onMessage: (text: string) => void }) {
  const [settings, setSettings] = useState<ReminderSettings | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    useCases.getReminder().then(setSettings, () => onMessage('Could not read your reminder'));
  }, [onMessage]);

  const apply = async (change: { enabled: boolean; hour: number; minute: number }) => {
    setBusy(true);
    try {
      const r = await useCases.setReminder(change);
      if (r.ok) {
        setSettings(r.settings);
        onMessage(
          r.settings.enabled
            ? `Reminder set for ${formatTime(change.hour, change.minute)}`
            : 'Reminder off',
        );
      } else {
        setSettings((s) => (s ? { ...s, enabled: false } : s));
        onMessage('Notifications are off for Sourced in your phone settings');
      }
    } catch {
      onMessage('Could not change your reminder');
    } finally {
      setBusy(false);
    }
  };

  const shift = (delta: number) => {
    if (!settings) return;
    const total = (settings.hour * 60 + settings.minute + delta + 24 * 60) % (24 * 60);
    apply({ enabled: settings.enabled, hour: Math.floor(total / 60), minute: total % 60 });
  };

  const time = settings ? formatTime(settings.hour, settings.minute) : '--:--';

  return (
    <Card title="Daily reminder">
      <View style={styles.row}>
        <Bell size={22} color={colors.ink} />
        <AppText style={styles.flex}>
          One notification a day for the new topic. None once its quiz is done.
        </AppText>
        <Switch
          value={settings?.enabled ?? false}
          disabled={!settings || busy}
          onValueChange={(enabled) => {
            if (settings) apply({ enabled, hour: settings.hour, minute: settings.minute });
          }}
          trackColor={{ false: colors.line, true: colors.black }}
          thumbColor={colors.paper}
          accessibilityLabel={`Daily reminder at ${time}`}
        />
      </View>
      <View style={[styles.row, styles.timeRow, !settings?.enabled && styles.off]}>
        <IconCircle
          icon={Minus}
          label={`${STEP} minutes earlier`}
          onPress={() => shift(-STEP)}
          disabled={!settings?.enabled || busy}
        />
        <AppText variant="stat" style={styles.time} accessibilityLabel={`Reminder time ${time}`}>
          {time}
        </AppText>
        <IconCircle
          icon={Plus}
          label={`${STEP} minutes later`}
          onPress={() => shift(STEP)}
          disabled={!settings?.enabled || busy}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.ms },
  flex: { flex: 1 },
  timeRow: { justifyContent: 'center', gap: space.lg },
  time: { minWidth: 120, textAlign: 'center' },
  off: { opacity: 0.4 },
});
