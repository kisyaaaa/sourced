import { router } from 'expo-router';
import { ChevronLeft, FileQuestion, Flag, Lock, Quote } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { readingMinutes } from '@/domain/topic';
import { reportTargets } from '@/domain/useCases/report';
import type { Claim, Topic } from '@/domain/types';
import { AppText } from '@/ui/components/AppText';
import { Card } from '@/ui/components/Card';
import { CategoryChip } from '@/ui/components/Chip';
import { CitedText } from '@/ui/components/CitedText';
import { DeepDiveCard } from '@/ui/components/DeepDiveCard';
import { EmptyState } from '@/ui/components/EmptyState';
import { ErrorState } from '@/ui/components/ErrorState';
import { FactCard } from '@/ui/components/FactCard';
import { IconCircle } from '@/ui/components/IconCircle';
import { PillButton } from '@/ui/components/PillButton';
import { ReportSheet } from '@/ui/components/ReportSheet';
import { TopicSkeleton } from '@/ui/components/Skeleton';
import { SourceSheet, type SheetFocus } from '@/ui/components/SourceSheet';
import { TopicImage } from '@/ui/components/TopicImage';
import { VideoBlock } from '@/ui/components/VideoBlock';
import { formatDay } from '@/ui/format';
import { useTopic } from '@/ui/hooks/useTopic';
import { categoryColors, colors, pastelRotation, size, space } from '@/ui/theme';

export type TopicScreenHandlers = {
  /** Called once the reader reached the end of the summary (XP rule, M2). */
  onSummaryEnd?: () => void;
  onAllFactsRevealed?: () => void;
  onDeepDiveOpened?: () => void;
  /** ≥ 70 % of the video actually played. */
  onVideoWatched?: () => void;
};

export function TopicScreen({ day, ...handlers }: { day: number } & TopicScreenHandlers) {
  const state = useTopic(day);

  let body;
  if (state.status === 'loading') body = <TopicSkeleton />;
  else if (state.status === 'error')
    body = <ErrorState message="This topic could not be loaded." onRetry={state.retry} />;
  else if (state.data.kind === 'locked')
    body = (
      <EmptyState
        icon={Lock}
        title="Not open yet"
        message={`Day ${day} opens on ${formatDay(state.data.opensOn)}.`}
      />
    );
  else if (state.data.kind === 'unavailable')
    body = (
      <ErrorState
        title="Needs a connection"
        message="This topic is not saved on your phone yet. Connect to the internet to open it."
        onRetry={state.retry}
      />
    );
  else if (state.data.kind === 'missing')
    body = (
      <EmptyState
        icon={FileQuestion}
        title="Topic not found"
        message={`There is no topic for day ${day} yet.`}
      />
    );
  else return <TopicContent topic={state.data.topic} {...handlers} />;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <TopBar />
      <ScrollView contentContainerStyle={styles.content}>{body}</ScrollView>
    </SafeAreaView>
  );
}

function TopBar() {
  return (
    <View style={styles.topBar}>
      <IconCircle
        icon={ChevronLeft}
        label="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))}
      />
    </View>
  );
}

function TopicContent({
  topic,
  onSummaryEnd,
  onAllFactsRevealed,
  onDeepDiveOpened,
  onVideoWatched,
}: { topic: Topic } & TopicScreenHandlers) {
  const insets = useSafeAreaInsets();
  const [focus, setFocus] = useState<SheetFocus | null>(null);
  const [revealed, setRevealed] = useState<boolean[]>([false, false, false]);
  const [summaryEndY, setSummaryEndY] = useState<number | null>(null);
  const [reporting, setReporting] = useState(false);
  const openCite = (claim: Claim, sourceId: string) => setFocus({ claim, sourceId });

  const own = categoryColors[topic.category].pastelName;
  const factColors = pastelRotation.filter((p) => p !== own);
  const footerSpace = size.pill + space.md * 2 + insets.bottom;

  const reveal = (i: number) => {
    const next = revealed.map((v, j) => (j === i ? true : v));
    setRevealed(next);
    if (next.every(Boolean) && !revealed.every(Boolean)) onAllFactsRevealed?.();
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <TopBar />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: footerSpace + space.lg }]}
        scrollEventThrottle={250}
        onLayout={(e) => {
          // Short summary on a tall screen: its end is visible without scrolling.
          if (summaryEndY !== null && e.nativeEvent.layout.height >= summaryEndY) onSummaryEnd?.();
        }}
        onScroll={(e) => {
          const { contentOffset, layoutMeasurement } = e.nativeEvent;
          if (summaryEndY !== null && contentOffset.y + layoutMeasurement.height >= summaryEndY) {
            onSummaryEnd?.();
          }
        }}
      >
        <TopicImage topic={topic} />
        <CategoryChip category={topic.category} />
        <AppText variant="h1" accessibilityRole="header">
          {topic.title}
        </AppText>
        <AppText variant="caption" muted>
          Day {topic.day} · {readingMinutes(topic)} min read
        </AppText>

        <CitedText topic={topic} claims={[topic.hook]} onCitePress={openCite} variant="h3" />

        <View
          onLayout={(e) => {
            const { y, height } = e.nativeEvent.layout;
            setSummaryEndY(y + height);
          }}
        >
          <Card large title="In 5 minutes">
            <CitedText topic={topic} claims={topic.summary} onCitePress={openCite} />
            <AppText variant="caption" muted>
              Tap a sentence or a number to see its source.
            </AppText>
            <PillButton
              label={`All ${topic.sources.length} sources`}
              icon={Quote}
              variant="secondary"
              onPress={() => setFocus({ claim: null, sourceId: null })}
            />
          </Card>
        </View>

        <AppText variant="h2" accessibilityRole="header" style={styles.section}>
          Fun facts
        </AppText>
        {topic.facts.map((fact, i) => (
          <FactCard
            key={i}
            topic={topic}
            fact={fact}
            index={i}
            background={colors[factColors[(topic.day + i) % factColors.length] ?? 'butter']}
            revealed={revealed[i] ?? false}
            onReveal={() => reveal(i)}
            onCitePress={openCite}
          />
        ))}

        <AppText variant="h2" accessibilityRole="header" style={styles.section}>
          Watch
        </AppText>
        <VideoBlock video={topic.video} onWatched={onVideoWatched} />

        <AppText variant="h2" accessibilityRole="header" style={styles.section}>
          Go deeper
        </AppText>
        <DeepDiveCard deepDive={topic.deepDive} onOpen={onDeepDiveOpened} />

        <View style={styles.footer}>
          <AppText variant="caption" muted style={styles.center}>
            {topic.verification?.status === 'pass'
              ? `Verified against its sources on ${topic.verification.checkedOn}`
              : 'Not yet verified by the validation script'}
          </AppText>
          <PillButton
            label="Report an error"
            icon={Flag}
            variant="secondary"
            onPress={() => setReporting(true)}
          />
        </View>
      </ScrollView>

      <View style={[styles.sticky, { paddingBottom: insets.bottom + space.md }]}>
        <PillButton
          label="Start the quiz"
          arrow
          onPress={() =>
            router.push({ pathname: '/quiz/[day]', params: { day: String(topic.day) } })
          }
        />
      </View>

      <SourceSheet topic={topic} focus={focus} onClose={() => setFocus(null)} />
      <ReportSheet
        day={topic.day}
        targets={reportTargets(topic)}
        visible={reporting}
        onClose={() => setReporting(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: { paddingHorizontal: space.screen, paddingVertical: space.sm },
  content: { paddingHorizontal: space.screen, gap: space.md, paddingBottom: space.xxl },
  section: { marginTop: space.md },
  footer: { marginTop: space.lg, gap: space.ms },
  center: { textAlign: 'center' },
  sticky: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.screen,
    paddingTop: space.md,
    backgroundColor: colors.bg,
  },
});
