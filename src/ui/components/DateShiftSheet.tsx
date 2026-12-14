import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCases } from '@/services';
import { AppText } from '@/ui/components/AppText';
import { PillButton } from '@/ui/components/PillButton';
import { Sheet } from '@/ui/components/Sheet';
import { formatLongDate } from '@/ui/format';
import { space } from '@/ui/theme';

type Props = { visible: boolean; onClose: () => void };

/**
 * Dev-only demo tool (SPEC.md §6.1): shift "now" by whole days to show the calendar
 * (day 1 = first launch; +1 day opens day 2, and so on). Hidden in production builds.
 */
export function DateShiftSheet({ visible, onClose }: Props) {
  const [version, setVersion] = useState(0);
  const [day, setDay] = useState<number | null>(null);
  const now = useCases.now();

  useEffect(() => {
    let live = true;
    useCases
      .todayDay()
      .then((d) => live && setDay(d))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [version, visible]);

  const shift = async (delta: number | null) => {
    const current = await useCases.getDayOffset();
    await useCases.setDayOffset(delta === null ? 0 : current + delta);
    setVersion((v) => v + 1);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Demo date (dev)">
      <AppText>
        Simulated date: <AppText variant="uiStrong">{formatLongDate(now)}</AppText>
      </AppText>
      <AppText>
        Today&apos;s topic:{' '}
        <AppText variant="uiStrong">{day === null ? 'none yet' : `day ${day}`}</AppText>
      </AppText>
      <View style={styles.row}>
        <View style={styles.flex}>
          <PillButton label="− 1 day" variant="secondary" onPress={() => shift(-1)} />
        </View>
        <View style={styles.flex}>
          <PillButton label="+ 1 day" variant="secondary" onPress={() => shift(1)} />
        </View>
      </View>
      <View style={styles.row}>
        <View style={styles.flex}>
          <PillButton label="− 7 days" variant="secondary" onPress={() => shift(-7)} />
        </View>
        <View style={styles.flex}>
          <PillButton label="+ 7 days" variant="secondary" onPress={() => shift(7)} />
        </View>
      </View>
      <PillButton label="Back to the real date" onPress={() => shift(null)} />
      <AppText variant="caption" muted>
        Screens refresh when you open them again.
      </AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  flex: { flex: 1 },
});
