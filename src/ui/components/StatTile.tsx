import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/components/AppText';
import { radius, space } from '@/ui/theme';

type Props = {
  label: string;
  value: string;
  sub?: string;
  background: string;
  /** Extra content under the value (e.g. DayDots). */
  children?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
};

/** Small card (radius 22, padding 16): caption label, big stat value, optional sub-line. */
export function StatTile({
  label,
  value,
  sub,
  background,
  children,
  onPress,
  accessibilityLabel,
}: Props) {
  const a11y = accessibilityLabel ?? `${label}: ${value}${sub ? `, ${sub}` : ''}`;
  const content = (
    <>
      <AppText variant="caption">{label}</AppText>
      <AppText variant="stat" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      {sub ? <AppText variant="caption">{sub}</AppText> : null}
      {children}
    </>
  );
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={a11y}
        style={({ pressed }) => [
          styles.tile,
          { backgroundColor: background, transform: [{ scale: pressed ? 0.97 : 1 }] },
        ]}
      >
        {content}
      </Pressable>
    );
  }
  return (
    <View
      style={[styles.tile, { backgroundColor: background }]}
      accessible
      accessibilityLabel={a11y}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, borderRadius: radius.tile, padding: space.md, gap: space.xs, minHeight: 132 },
});
