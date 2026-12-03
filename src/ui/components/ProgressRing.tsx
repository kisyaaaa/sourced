import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { AppText } from '@/ui/components/AppText';
import { colors } from '@/ui/theme';

type Props = {
  /** 0..1 */
  progress: number;
  value: string;
  caption?: string;
  accessibilityLabel: string;
  size?: number;
  stroke?: number;
};

/** SVG ring 120, stroke 12, white translucent track, black progress, value centred. */
export function ProgressRing({
  progress,
  value,
  caption,
  accessibilityLabel,
  size = 120,
  stroke = 12,
}: Props) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(p * 100) }}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.ringTrack}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.black}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - p)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <AppText variant="h2">{value}</AppText>
        {caption ? <AppText variant="caption">{caption}</AppText> : null}
      </View>
    </View>
  );
}

/** Flat bar variant (result screen). */
export function ProgressBar({ progress, label }: { progress: number; label: string }) {
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View
      style={styles.track}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(p * 100) }}
    >
      <View style={[styles.fill, { width: `${p * 100}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  track: { height: 12, borderRadius: 999, backgroundColor: colors.ringTrack, overflow: 'hidden' },
  fill: { height: 12, borderRadius: 999, backgroundColor: colors.black },
});
