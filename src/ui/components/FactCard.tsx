import * as Haptics from 'expo-haptics';
import { Sparkles } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import type { Claim, Topic } from '@/domain/types';
import { AppText } from '@/ui/components/AppText';
import { CitedText, type CitePress } from '@/ui/components/CitedText';
import { colors, motion, radius, size, space } from '@/ui/theme';

type Props = {
  topic: Topic;
  fact: Claim;
  index: number;
  /** Pastel token value; the screen picks a rotating pastel that is not the topic's own. */
  background: string;
  revealed: boolean;
  onReveal: () => void;
  onCitePress: CitePress;
};

/** States: hidden (tap to reveal, haptic) · revealed (fade-in < 300 ms, cited text). */
export function FactCard({
  topic,
  fact,
  index,
  background,
  revealed,
  onReveal,
  onCitePress,
}: Props) {
  const [fade] = useState(() => new Animated.Value(revealed ? 1 : 0));

  useEffect(() => {
    if (revealed) {
      Animated.timing(fade, { toValue: 1, duration: motion.normal, useNativeDriver: true }).start();
    }
  }, [revealed, fade]);

  if (revealed) {
    return (
      <Animated.View style={[styles.tile, { backgroundColor: background, opacity: fade }]}>
        <AppText variant="chip">FUN FACT {index + 1}</AppText>
        <CitedText topic={topic} claims={[fact]} onCitePress={onCitePress} variant="ui" />
      </Animated.View>
    );
  }

  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onReveal();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Fun fact ${index + 1} of 3. Tap to reveal.`}
      android_ripple={{ color: colors.rippleOnLight }}
      style={({ pressed }) => [
        styles.tile,
        styles.hidden,
        { backgroundColor: background, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}
    >
      <View style={styles.spark}>
        <Sparkles size={size.iconSmall} color={colors.onBlack} />
      </View>
      <View style={styles.flex}>
        <AppText variant="h3">Fun fact {index + 1}</AppText>
        <AppText variant="caption">Tap to reveal</AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: radius.tile,
    padding: space.md,
    gap: space.sm,
    minHeight: size.minTarget + space.md,
    overflow: 'hidden',
  },
  hidden: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  spark: {
    width: size.iconCircle,
    height: size.iconCircle,
    borderRadius: radius.pill,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
});
