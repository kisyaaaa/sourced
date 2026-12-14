import { router } from 'expo-router';
import { Check, Headphones, Info, Library, Trophy, WifiOff } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { readingMinutes } from '@/domain/topic';
import type { TodayResult } from '@/domain/useCases/topics';
import type { ProgressSummary } from '@/domain/useCases/progress';
import { SEASON_LENGTH } from '@/domain/config';
import { useCases } from '@/services';
import { AppText } from '@/ui/components/AppText';
import { Card } from '@/ui/components/Card';
import { CategoryChip } from '@/ui/components/Chip';
import { DayDots } from '@/ui/components/DayDots';
import { EmptyState } from '@/ui/components/EmptyState';
import { ErrorState } from '@/ui/components/ErrorState';
import { IconCircle } from '@/ui/components/IconCircle';
import { PillButton } from '@/ui/components/PillButton';
import { Screen } from '@/ui/components/Screen';
import { Scallop } from '@/ui/components/Shape';
import { Skeleton } from '@/ui/components/Skeleton';
import { StatTile } from '@/ui/components/StatTile';
import { TopicImage } from '@/ui/components/TopicImage';
import { countOf, formatDay, formatLongDate, weekdayInitial } from '@/ui/format';
import { useProgress } from '@/ui/hooks/useProgress';
import { useToday } from '@/ui/hooks/useTopic';
import { categoryColors, colors, radius, space } from '@/ui/theme';

/** Today: header, hero card of today's topic in its category pastel, 2×2 stat tiles. */
export function TodayScreen() {
  const today = useToday();
  const progress = useProgress();
  const summary = progress.status === 'ready' ? progress.data : null;

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText variant="h2" accessibilityRole="header">
            Hello
          </AppText>
          <AppText variant="caption" muted>
            {formatLongDate(useCases.now())}
          </AppText>
        </View>
        <IconCircle
          icon={Headphones}
          label="Assistant mode: listen instead of reading"
          onPress={() => router.push('/assistant')}
        />
        <IconCircle
          icon={Info}
          label="How Sourced works"
          onPress={() => router.push('/onboarding')}
        />
      </View>

      {today.status === 'loading' ? (
        <Skeleton height={460} rounded={radius.card} color={colors.lavender} />
      ) : today.status === 'error' ? (
        <ErrorState message="Today's topic could not be loaded." onRetry={today.reload} />
      ) : (
        <Hero result={today.data} done={summary?.doneDays ?? []} />
      )}

      {summary ? <Stats summary={summary} /> : <Skeleton height={280} rounded={radius.tile} />}
    </Screen>
  );
}

function Hero({ result, done }: { result: TodayResult; done: number[] }) {
  if (result.kind === 'notStarted') {
    return (
      <EmptyState
        icon={Library}
        title="Season 1 starts soon"
        message={`The first topic opens on ${formatDay(result.opensOn)}.`}
      />
    );
  }
  if (result.kind === 'unavailable') {
    return (
      <EmptyState
        icon={WifiOff}
        title="Needs a connection"
        message={`Day ${result.day} is not saved on your phone yet. Saved topics are in the archive.`}
        action={{ label: 'Open the archive', onPress: () => router.push('/archive') }}
      />
    );
  }
  if (result.kind === 'missing') {
    return (
      <EmptyState
        icon={Library}
        title="Today's topic is on its way"
        message={`Day ${result.day} is not available yet. Catch up on past topics meanwhile.`}
        action={{ label: 'Open the archive', onPress: () => router.push('/archive') }}
      />
    );
  }

  const { topic, seasonComplete } = result;
  const isDone = done.includes(topic.day);
  const open = () => router.push({ pathname: '/topic/[day]', params: { day: String(topic.day) } });

  return (
    <>
      {seasonComplete ? (
        <Card background={colors.butter}>
          <View style={styles.row}>
            <Trophy size={24} color={colors.ink} />
            <AppText variant="h3" style={styles.flex}>
              Season 1 complete
            </AppText>
          </View>
          <AppText>All {SEASON_LENGTH} topics are open. Every one stays in the archive.</AppText>
        </Card>
      ) : null}
      <Card background={categoryColors[topic.category].pastel} large>
        <View style={styles.decor} pointerEvents="none">
          <Scallop color={colors.paper} size={72} rotate={14} />
        </View>
        <View style={styles.row}>
          <CategoryChip category={topic.category} onCard />
          <AppText variant="caption">Day {topic.day}</AppText>
        </View>
        <TopicImage topic={topic} showCredit={false} />
        <AppText variant="h1">{topic.title}</AppText>
        <AppText variant="ui">{topic.hook.text}</AppText>
        <View style={styles.row}>
          <AppText variant="caption" style={styles.flex}>
            {readingMinutes(topic)} min read
          </AppText>
          {isDone ? (
            <View style={styles.doneChip} accessible accessibilityLabel="Done">
              <Check size={16} color={colors.onBlack} />
              <AppText variant="chip" color={colors.onBlack}>
                Done
              </AppText>
            </View>
          ) : null}
        </View>
        <PillButton label={isDone ? 'Read again' : 'Start'} arrow onPress={open} />
      </Card>
    </>
  );
}

function Stats({ summary }: { summary: ProgressSummary }) {
  const { level, streak, week, garden, doneDays } = summary;
  return (
    <View style={styles.grid}>
      <View style={styles.gridRow}>
        <StatTile
          label="Level"
          value={level.name}
          sub={level.nextName ? `${level.xpToNext} XP to ${level.nextName}` : 'Top level'}
          background={colors.lavender}
          onPress={() => router.push('/garden')}
        />
        <StatTile
          label="Streak"
          value={`${streak.current}`}
          sub={`best ${streak.best}`}
          background={colors.butter}
          accessibilityLabel={`Streak: ${countOf(streak.current, 'day')}, best ${streak.best}`}
        >
          <DayDots
            size={14}
            dots={week.map((d) => ({ state: d.done ? 'done' : d.isToday ? 'current' : 'todo' }))}
            accessibilityLabel={`Quiz done on ${week.filter((d) => d.done).length} of the last 7 days`}
          />
          <View style={styles.weekLabels} importantForAccessibility="no-hide-descendants">
            {week.map((d) => (
              <AppText key={d.date} variant="caption" style={styles.weekLabel}>
                {weekdayInitial(d.date)}
              </AppText>
            ))}
          </View>
        </StatTile>
      </View>
      <View style={styles.gridRow}>
        <StatTile
          label="Topics learned"
          value={`${doneDays.length}/${SEASON_LENGTH}`}
          background={colors.mint}
          onPress={() => router.push('/archive')}
        />
        <StatTile
          label="Garden"
          value={`${garden.length}`}
          sub={garden.length === 1 ? 'plant' : 'plants'}
          background={colors.pink}
          accessibilityLabel={`Garden: ${countOf(garden.length, 'plant')}`}
          onPress={() => router.push('/garden')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.ms },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  decor: { position: 'absolute', top: -16, right: -12 },
  doneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: colors.black,
    borderRadius: radius.pill,
    paddingHorizontal: space.ms,
    paddingVertical: space.xs,
  },
  grid: { gap: space.ms },
  gridRow: { flexDirection: 'row', gap: space.ms },
  weekLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  weekLabel: { width: 14, textAlign: 'center', fontSize: 10 },
});
