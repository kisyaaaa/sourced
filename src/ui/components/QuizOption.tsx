import { Check, X } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/components/AppText';
import { colors, radius, size, space } from '@/ui/theme';

export type QuizOptionState = 'default' | 'selected' | 'correct' | 'wrong' | 'dimmed';

type Props = {
  label: string;
  state: QuizOptionState;
  onPress: () => void;
  disabled?: boolean;
};

/**
 * DESIGN.md §2: paper pill-card. Selected = black. After Check: correct = sage + check + "Correct",
 * wrong pick = coral + X + "Not quite", others 50 %. Colour never alone: icon + word.
 */
export function QuizOption({ label, state, onPress, disabled }: Props) {
  const bg =
    state === 'selected'
      ? colors.black
      : state === 'correct'
        ? colors.sage
        : state === 'wrong'
          ? colors.coral
          : colors.paper;
  const fg = state === 'selected' ? colors.onBlack : colors.ink;
  const word = state === 'correct' ? 'Correct' : state === 'wrong' ? 'Not quite' : null;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityLabel={word ? `${label}. ${word}` : label}
      accessibilityState={{
        selected: state === 'selected' || state === 'wrong' || state === 'correct',
        disabled: !!disabled,
      }}
      style={({ pressed }) => [
        styles.option,
        {
          backgroundColor: bg,
          opacity: state === 'dimmed' ? 0.5 : 1,
          transform: [{ scale: pressed && !disabled ? 0.98 : 1 }],
        },
      ]}
    >
      <AppText variant="uiStrong" color={fg} style={styles.flex}>
        {label}
      </AppText>
      {word ? (
        <View style={styles.result}>
          {state === 'correct' ? (
            <Check size={size.iconSmall} color={colors.ink} />
          ) : (
            <X size={size.iconSmall} color={colors.ink} />
          )}
          <AppText variant="chip">{word}</AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    minHeight: 56,
    borderRadius: radius.tile,
    padding: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  flex: { flex: 1 },
  result: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
