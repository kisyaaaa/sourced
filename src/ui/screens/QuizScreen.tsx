import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { FileQuestion, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { shuffleQuestion, toOriginalIndex, type ShuffledQuestion } from '@/domain/quiz';
import type { Claim, Topic } from '@/domain/types';
import type { QuizResult } from '@/domain/useCases/progress';
import { useCases } from '@/services';
import { AppText } from '@/ui/components/AppText';
import { CitedText } from '@/ui/components/CitedText';
import { ConfirmDialog } from '@/ui/components/ConfirmDialog';
import { DayDots, type Dot } from '@/ui/components/DayDots';
import { EmptyState } from '@/ui/components/EmptyState';
import { ErrorState } from '@/ui/components/ErrorState';
import { IconCircle } from '@/ui/components/IconCircle';
import { PillButton } from '@/ui/components/PillButton';
import { QuizOption, type QuizOptionState } from '@/ui/components/QuizOption';
import { Skeleton } from '@/ui/components/Skeleton';
import { SourceSheet, type SheetFocus } from '@/ui/components/SourceSheet';
import { useTopic } from '@/ui/hooks/useTopic';
import { QuizResultView } from '@/ui/screens/QuizResultView';
import { categoryColors, colors, motion, radius, size, space } from '@/ui/theme';

export function QuizScreen({ day }: { day: number }) {
  const state = useTopic(day);
  const [attempt, setAttempt] = useState(0);

  if (state.status === 'ready' && state.data.kind === 'open') {
    // A new key remounts the flow: fresh shuffle for each attempt.
    return (
      <QuizFlow key={attempt} topic={state.data.topic} onRetake={() => setAttempt((a) => a + 1)} />
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={styles.top}>
        <IconCircle icon={X} label="Close the quiz" onPress={() => router.back()} />
      </View>
      <View style={styles.body}>
        {state.status === 'loading' ? (
          <>
            <Skeleton height={36} rounded={radius.pill} />
            <Skeleton height={60} />
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={56} rounded={radius.tile} />
            ))}
          </>
        ) : state.status === 'error' ? (
          <ErrorState message="This quiz could not be loaded." onRetry={state.retry} />
        ) : (
          <EmptyState
            icon={FileQuestion}
            title="Quiz not found"
            message={`No quiz for day ${day}.`}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

type Phase =
  | { kind: 'question' }
  | { kind: 'saving' }
  | { kind: 'error'; answers: number[] }
  | { kind: 'result'; result: QuizResult };

function QuizFlow({ topic, onRetake }: { topic: Topic; onRetake: () => void }) {
  const insets = useSafeAreaInsets();
  const [questions] = useState<ShuffledQuestion[]>(() => topic.quiz.map((q) => shuffleQuestion(q)));
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const [results, setResults] = useState<boolean[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: 'question' });
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [focus, setFocus] = useState<SheetFocus | null>(null);
  const [slide] = useState(() => new Animated.Value(0));

  const pastel = categoryColors[topic.category].pastel;
  const current = questions[index];
  const inProgress = phase.kind === 'question' && (index > 0 || selected !== null);

  const leave = () => (inProgress ? setConfirmLeave(true) : router.back());

  // Android back button follows the same rule (error prevention).
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!inProgress) return false;
      setConfirmLeave(true);
      return true;
    });
    return () => sub.remove();
  }, [inProgress]);

  if (phase.kind === 'result') {
    return (
      <QuizResultView topic={topic} result={phase.result} onRetake={onRetake} background={pastel} />
    );
  }

  if (!current) return null;

  const submit = async (all: number[]) => {
    setPhase({ kind: 'saving' });
    try {
      const result = await useCases.submitQuiz(topic, all);
      setPhase({ kind: 'result', result });
    } catch {
      setPhase({ kind: 'error', answers: all });
    }
  };

  const check = () => {
    if (selected === null) return;
    const correct = selected === current.correctIndex;
    setChecked(true);
    setResults((r) => [...r, correct]);
    setAnswers((a) => [...a, toOriginalIndex(current, selected)]);
    Haptics.notificationAsync(
      correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
    ).catch(() => {});
    AccessibilityInfo.announceForAccessibility(
      correct ? 'Correct.' : `Not quite. The answer is ${current.options[current.correctIndex]}.`,
    );
    slide.setValue(0);
    Animated.timing(slide, { toValue: 1, duration: motion.normal, useNativeDriver: true }).start();
  };

  const next = () => {
    if (index === questions.length - 1) {
      submit(answers);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setChecked(false);
  };

  const optionState = (i: number): QuizOptionState => {
    if (!checked) return selected === i ? 'selected' : 'default';
    if (i === current.correctIndex) return 'correct';
    if (i === selected) return 'wrong';
    return 'dimmed';
  };

  const dots: Dot[] = questions.map((_, i) => ({
    state: i < results.length ? (results[i] ? 'done' : 'wrong') : i === index ? 'current' : 'todo',
  }));
  const explanation: Claim = current.question.explanation;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: pastel }]} edges={['top']}>
      <View style={styles.top}>
        <IconCircle icon={X} label="Leave the quiz" onPress={leave} />
        <View style={styles.flex}>
          <DayDots
            dots={dots}
            size={28}
            accessibilityLabel={`Question ${index + 1} of ${questions.length}`}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingBottom: size.pill + space.xl + insets.bottom },
        ]}
      >
        <AppText variant="caption">
          {topic.title} · Question {index + 1} of {questions.length}
        </AppText>
        <AppText variant="h2" accessibilityRole="header">
          {current.question.question}
        </AppText>
        <View accessibilityRole="radiogroup" style={styles.options}>
          {current.options.map((label, i) => (
            <QuizOption
              key={i}
              label={label}
              state={optionState(i)}
              disabled={checked}
              onPress={() => setSelected(i)}
            />
          ))}
        </View>

        {checked ? (
          <Animated.View
            style={[
              styles.explanation,
              {
                opacity: slide,
                transform: [
                  { translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
                ],
              },
            ]}
          >
            <AppText variant="chip">WHY</AppText>
            <CitedText
              topic={topic}
              claims={[explanation]}
              variant="ui"
              onCitePress={(claim, sourceId) => setFocus({ claim, sourceId })}
            />
          </Animated.View>
        ) : null}

        {phase.kind === 'error' ? (
          <ErrorState
            message="Your answers could not be saved."
            onRetry={() => submit(phase.answers)}
          />
        ) : null}
      </ScrollView>

      <View style={[styles.sticky, { paddingBottom: insets.bottom + space.md }]}>
        {!checked ? (
          <PillButton label="Check" disabled={selected === null} onPress={check} />
        ) : (
          <PillButton
            label={index === questions.length - 1 ? 'See my result' : 'Next question'}
            arrow
            loading={phase.kind === 'saving'}
            disabled={phase.kind === 'error'}
            onPress={next}
          />
        )}
      </View>

      <ConfirmDialog
        visible={confirmLeave}
        title="Leave the quiz?"
        message="Your answers so far will not be saved."
        confirmLabel="Leave"
        cancelLabel="Keep going"
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => {
          setConfirmLeave(false);
          router.back();
        }}
      />
      <SourceSheet topic={topic} focus={focus} onClose={() => setFocus(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.screen,
    paddingVertical: space.sm,
  },
  body: { paddingHorizontal: space.screen, paddingTop: space.md, gap: space.md },
  options: { gap: space.ms },
  explanation: {
    backgroundColor: colors.paper,
    borderRadius: radius.tile,
    padding: space.md,
    gap: space.sm,
  },
  sticky: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.screen,
    paddingTop: space.md,
  },
});
