import { Check, ChevronRight, Lock } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { readingMinutes } from '@/domain/topic';
import type { Topic } from '@/domain/types';
import { AppText } from '@/ui/components/AppText';
import { CATEGORY_META } from '@/ui/components/Chip';
import { TopicImage } from '@/ui/components/TopicImage';
import { categoryColors, colors, radius, size, space } from '@/ui/theme';

type Props = {
  topic: Topic;
  onPress: () => void;
  /** Set in M2/M3 (progress, calendar). */
  done?: boolean;
  lockedUntil?: string;
};

/** Archive item: small card in the category pastel. States: open · done · locked. */
export function TopicCard({ topic, onPress, done, lockedUntil }: Props) {
  const locked = lockedUntil !== undefined;
  const meta = CATEGORY_META[topic.category];
  const status = locked ? `Opens on ${lockedUntil}` : done ? 'Done' : 'Not done';
  const bg = locked ? colors.paper : categoryColors[topic.category].pastel;
  const Icon = meta.icon;

  return (
    <Pressable
      onPress={onPress}
      disabled={locked}
      accessibilityRole="button"
      accessibilityLabel={`Day ${topic.day}, ${meta.label}: ${topic.title}. ${status}.`}
      accessibilityState={{ disabled: locked }}
      android_ripple={{ color: colors.rippleOnLight }}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: bg,
          opacity: locked ? 0.7 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      {locked ? (
        <View style={[styles.lock]}>
          <Lock size={size.icon} color={colors.ink} />
        </View>
      ) : (
        <TopicImage topic={topic} variant="thumb" />
      )}
      <View style={styles.flex}>
        <View style={styles.meta}>
          <Icon size={14} color={colors.ink} />
          <AppText variant="caption">
            {meta.short} · Day {topic.day}
          </AppText>
        </View>
        <AppText variant="h3">{topic.title}</AppText>
        <AppText variant="caption">{locked ? status : `${readingMinutes(topic)} min read`}</AppText>
      </View>
      {done ? (
        <View style={styles.done} accessibilityElementsHidden>
          <Check size={18} color={colors.onBlack} />
        </View>
      ) : !locked ? (
        <ChevronRight size={size.icon} color={colors.ink} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.ms,
    borderRadius: radius.tile,
    padding: space.ms,
    overflow: 'hidden',
  },
  lock: {
    width: 56,
    height: 56,
    borderRadius: radius.thumb,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  done: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
