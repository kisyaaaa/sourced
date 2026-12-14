import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { RotateCw, Sprout } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PASS_SCORE, QUIZ_LENGTH } from '@/domain/config';
import { SPECIES_NAMES } from '@/domain/garden';
import type { LevelInfo } from '@/domain/levels';
import type { Topic } from '@/domain/types';
import type { QuizResult } from '@/domain/useCases/progress';
import { AppText } from '@/ui/components/AppText';
import { Card } from '@/ui/components/Card';
import { LevelUpModal } from '@/ui/components/LevelUpModal';
import { PillButton } from '@/ui/components/PillButton';
import { PlantView } from '@/ui/components/PlantView';
import { ProgressBar } from '@/ui/components/ProgressRing';
import { ReminderOffer } from '@/ui/components/ReminderOffer';
import { categoryColors, colors, motion, radius, space } from '@/ui/theme';

type Props = { topic: Topic; result: QuizResult; onRetake: () => void; background: string };

export function QuizResultView({ topic, result, onRetake, background }: Props) {
  const [levelUp, setLevelUp] = useState<LevelInfo | null>(
    result.leveledUp ? result.levelAfter : null,
  );
  const { pastel } = categoryColors[topic.category];
  const plant = result.plant;
  const grew = result.plantChange !== 'none';
  const species = plant ? SPECIES_NAMES[plant.species] : '';
  const level = result.levelAfter;

  const plantMessage = !result.passed
    ? 'Your seed needs another try'
    : result.plantChange === 'new'
      ? `A new ${species.toLowerCase()} is growing in your garden`
      : result.plantChange === 'upgraded'
        ? `Your ${species.toLowerCase()} grew bigger`
        : `Your ${species.toLowerCase()} is already in your garden`;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: background }]}>
      <ScrollView contentContainerStyle={styles.body}>
        <AppText variant="caption">{topic.title}</AppText>
        <View accessible accessibilityLabel={`Score: ${result.score} out of ${QUIZ_LENGTH}`}>
          <AppText variant="stat">
            {result.score}/{QUIZ_LENGTH}
          </AppText>
          <AppText variant="h2">
            {result.score === QUIZ_LENGTH
              ? 'Perfect!'
              : result.passed
                ? 'Well done'
                : 'Not quite there yet'}
          </AppText>
        </View>

        <Card>
          {plant && result.passed ? (
            <GrowingPlant animate={grew}>
              <PlantView plant={plant} height={120} />
            </GrowingPlant>
          ) : (
            <View style={[styles.seed, { backgroundColor: pastel }]}>
              <Sprout size={40} color={colors.ink} />
            </View>
          )}
          <AppText variant="h3" style={styles.center}>
            {plantMessage}
          </AppText>
          {!result.passed ? (
            <AppText muted style={styles.center}>
              Get {PASS_SCORE} out of {QUIZ_LENGTH} or more to grow a plant. There is no penalty for
              trying again.
            </AppText>
          ) : null}
        </Card>

        <Card>
          <AppText variant="h3">XP</AppText>
          {result.firstAttempt ? (
            result.xpLines.length ? (
              result.xpLines.map((l) => (
                <View key={l.label} style={styles.line}>
                  <AppText>{l.label}</AppText>
                  <AppText variant="uiStrong">+{l.xp}</AppText>
                </View>
              ))
            ) : (
              <AppText muted>No XP this time.</AppText>
            )
          ) : (
            <AppText muted>Practice round: quiz XP counts on the first attempt only.</AppText>
          )}
          <View style={styles.line}>
            <AppText variant="uiStrong">{level.name}</AppText>
            <AppText variant="caption" muted>
              {level.nextName ? `${level.xpToNext} XP to ${level.nextName}` : 'Top level'}
            </AppText>
          </View>
          <ProgressBar
            progress={level.progress}
            label={`${level.name}, ${Math.round(level.progress * 100)} percent to the next level`}
          />
        </Card>

        {result.passed ? (
          <PillButton
            label="See my garden"
            arrow
            onPress={() =>
              router.replace({ pathname: '/garden', params: { focus: String(topic.day) } })
            }
          />
        ) : (
          <PillButton label="Try again" icon={RotateCw} onPress={onRetake} />
        )}
        {result.passed ? (
          <PillButton label="Retake the quiz" variant="secondary" onPress={onRetake} />
        ) : null}
        <PillButton label="Back to the topic" variant="secondary" onPress={() => router.back()} />
      </ScrollView>
      <LevelUpModal level={levelUp} onClose={() => setLevelUp(null)} />
      {/* After the level-up modal, so the two never stack. */}
      {levelUp ? null : <ReminderOffer />}
    </SafeAreaView>
  );
}

/** DESIGN.md §4.4: the plant grows from the ground (scale Y 0 → 1, spring ≤ 600 ms) + haptic. */
function GrowingPlant({ animate, children }: { animate: boolean; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const grow = useSharedValue(animate ? 0 : 1);

  useEffect(() => {
    if (!animate) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    grow.value = reduce
      ? withTiming(1, { duration: motion.normal })
      : withSpring(1, { duration: motion.grow, dampingRatio: 0.6 });
  }, [animate, reduce, grow]);

  const style = useAnimatedStyle(() =>
    reduce
      ? { opacity: grow.value }
      : { transform: [{ scaleY: grow.value }], transformOrigin: 'bottom' },
  );

  return (
    <View style={styles.plantWrap}>
      <Reanimated.View style={style}>{children}</Reanimated.View>
      <View style={styles.ground} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: space.screen, gap: space.md, paddingBottom: space.xxl },
  center: { textAlign: 'center' },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
  },
  plantWrap: { alignItems: 'center', justifyContent: 'flex-end', height: 140 },
  ground: {
    width: 160,
    height: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.sage,
    marginTop: -6,
  },
  seed: {
    alignSelf: 'center',
    width: 96,
    height: 96,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
