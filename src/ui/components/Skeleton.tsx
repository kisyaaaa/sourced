import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View, type DimensionValue } from 'react-native';

import { colors, radius, space } from '@/ui/theme';

type Props = { width?: DimensionValue; height?: number; color?: string; rounded?: number };

/** Placeholder block with a soft pulse (static when Reduce Motion is on). */
export function Skeleton({
  width = '100%',
  height = 16,
  color = colors.paper,
  rounded = 8,
}: Props) {
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0.55, duration: 700, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => loop?.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={{ width, height, opacity, backgroundColor: color, borderRadius: rounded }}
    />
  );
}

/** Loading layout of the topic screen. */
export function TopicSkeleton() {
  return (
    <View style={styles.wrap} accessible accessibilityLabel="Loading topic">
      <Skeleton height={220} rounded={radius.image} color={colors.lavender} />
      <Skeleton width={140} height={36} rounded={radius.pill} />
      <Skeleton width="85%" height={36} />
      <View style={styles.card}>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} width={i === 5 ? '60%' : '100%'} color={colors.bg} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  card: {
    backgroundColor: colors.paper,
    borderRadius: radius.card,
    padding: space.ml,
    gap: space.ms,
  },
});
