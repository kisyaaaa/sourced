import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/components/AppText';
import { colors, radius, space } from '@/ui/theme';

export type Dot = { state: 'done' | 'current' | 'todo' | 'wrong'; label?: string };

type Props = {
  dots: Dot[];
  /** Read as one sentence by screen readers, e.g. "Question 2 of 5". */
  accessibilityLabel: string;
  size?: number;
};

/**
 * Row of circles (DESIGN.md §2): done = black with check · current = accent ring ·
 * todo = paper · wrong = coral (quiz only). Used for the streak and the quiz progress.
 */
export function DayDots({ dots, accessibilityLabel, size = 36 }: Props) {
  return (
    <View style={styles.row} accessible accessibilityLabel={accessibilityLabel}>
      {dots.map((d, i) => (
        <View key={i} style={styles.item}>
          <View
            style={[
              styles.dot,
              { width: size, height: size },
              d.state === 'done' && styles.done,
              d.state === 'wrong' && styles.wrong,
              d.state === 'current' && styles.current,
            ]}
          >
            {d.state === 'done' ? <Check size={size * 0.5} color={colors.onBlack} /> : null}
          </View>
          {d.label ? <AppText variant="caption">{d.label}</AppText> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm, justifyContent: 'space-between' },
  item: { alignItems: 'center', gap: space.xs },
  dot: {
    borderRadius: radius.pill,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  done: { backgroundColor: colors.black },
  wrong: { backgroundColor: colors.coral },
  current: { borderWidth: 3, borderColor: colors.accent },
});
