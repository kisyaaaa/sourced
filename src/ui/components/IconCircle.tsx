import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, size } from '@/ui/theme';

type Props = {
  icon: LucideIcon;
  label: string;
  onPress?: () => void;
  active?: boolean;
  disabled?: boolean;
  /** Small badge (e.g. streak count) in the top-right corner. */
  badge?: ReactNode;
};

/** 44 visual circle, 48 touch target. Back, close, info, streak… */
export function IconCircle({ icon: Icon, label, onPress, active, disabled, badge }: Props) {
  const fg = active ? colors.onBlack : colors.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      hitSlop={(size.minTarget - size.iconCircle) / 2}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.circle,
        { backgroundColor: active ? colors.black : colors.paper, opacity: disabled ? 0.4 : 1 },
        { transform: [{ scale: pressed ? 0.94 : 1 }] },
      ]}
    >
      <Icon size={22} color={fg} />
      {badge ? <View style={styles.badge}>{badge}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: size.iconCircle,
    height: size.iconCircle,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  badge: { position: 'absolute', top: -6, right: -6 },
});
