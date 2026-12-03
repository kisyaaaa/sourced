import { ArrowRight, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/components/AppText';
import { colors, elevation, radius, size, space } from '@/ui/theme';

export type PillButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  loading?: boolean;
  /** Leading icon. */
  icon?: LucideIcon;
  /** Trailing arrow (primary "Start →" style). */
  arrow?: boolean;
  accessibilityHint?: string;
};

/**
 * DESIGN.md §2. States: default · pressed (scale 0.97 + Android ripple) · disabled (40 %) ·
 * loading (spinner replaces the label, width kept).
 */
export function PillButton({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  icon: Icon,
  arrow,
  accessibilityHint,
}: PillButtonProps) {
  const primary = variant === 'primary';
  const fg = primary ? colors.onBlack : colors.ink;
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      android_ripple={{ color: primary ? colors.rippleOnBlack : colors.rippleOnLight }}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : [styles.secondary, elevation.paper],
        { opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
    >
      <View style={[styles.row, loading && styles.hidden]}>
        {Icon ? <Icon size={size.iconSmall} color={fg} /> : null}
        <AppText variant="uiStrong" color={fg}>
          {label}
        </AppText>
        {arrow ? <ArrowRight size={size.iconSmall} color={fg} /> : null}
      </View>
      {loading ? <ActivityIndicator color={fg} style={StyleSheet.absoluteFill} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: size.pill,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  primary: { backgroundColor: colors.black },
  secondary: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  hidden: { opacity: 0 },
});
