import { router } from 'expo-router';
import { Inbox, Lock } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { CATEGORIES, type Category } from '@/domain/types';
import { AppText } from '@/ui/components/AppText';
import { CATEGORY_META, Chip } from '@/ui/components/Chip';
import { EmptyState } from '@/ui/components/EmptyState';
import { ErrorState } from '@/ui/components/ErrorState';
import { Screen } from '@/ui/components/Screen';
import { Skeleton } from '@/ui/components/Skeleton';
import { TopicCard } from '@/ui/components/TopicCard';
import { formatDay } from '@/ui/format';
import { useProgress } from '@/ui/hooks/useProgress';
import { useArchive } from '@/ui/hooks/useTopic';
import { categoryColors, colors, radius, size, space } from '@/ui/theme';

/** Open topics newest first, category filter, done markers, and the next 3 locked days. */
export function ArchiveScreen() {
  const state = useArchive();
  const progress = useProgress();
  const [filter, setFilter] = useState<Category | null>(null);
  const done = new Set(progress.status === 'ready' ? progress.data.doneDays : []);

  return (
    <Screen>
      <AppText variant="h1" accessibilityRole="header">
        Archive
      </AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.chipRow}
      >
        <Chip label="All" selected={filter === null} onPress={() => setFilter(null)} />
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={CATEGORY_META[c].short}
            icon={CATEGORY_META[c].icon}
            selected={filter === c}
            background={categoryColors[c].pastel}
            onPress={() => setFilter(filter === c ? null : c)}
            accessibilityLabel={`Show ${CATEGORY_META[c].label} only`}
          />
        ))}
      </ScrollView>

      {state.status === 'loading' ? (
        <>
          <Skeleton height={80} rounded={radius.tile} />
          <Skeleton height={80} rounded={radius.tile} />
          <Skeleton height={80} rounded={radius.tile} />
        </>
      ) : state.status === 'error' ? (
        <ErrorState message="The archive could not be loaded." onRetry={state.reload} />
      ) : (
        <>
          {filter === null
            ? // Newest first: the furthest locked day on top, then today, then the past.
              [...state.data.upcoming]
                .reverse()
                .map((u) => <LockedCard key={u.day} day={u.day} opensOn={u.opensOn} />)
            : null}
          {(() => {
            const list = state.data.topics.filter((t) => filter === null || t.category === filter);
            if (list.length === 0) {
              return (
                <EmptyState
                  icon={Inbox}
                  title="No topics here yet"
                  message={
                    filter
                      ? `No open topic in ${CATEGORY_META[filter].label} yet.`
                      : 'Topics will appear here.'
                  }
                />
              );
            }
            return list.map((topic) => (
              <TopicCard
                key={topic.day}
                topic={topic}
                done={done.has(topic.day)}
                onPress={() =>
                  router.push({ pathname: '/topic/[day]', params: { day: String(topic.day) } })
                }
              />
            ));
          })()}
        </>
      )}
    </Screen>
  );
}

/** A future topic: lock + date only (its content is not readable before its date). */
function LockedCard({ day, opensOn }: { day: number; opensOn: string }) {
  return (
    <View
      style={styles.locked}
      accessible
      accessibilityLabel={`Day ${day}, locked. Opens on ${formatDay(opensOn)}.`}
    >
      <View style={styles.lockIcon}>
        <Lock size={size.iconSmall} color={colors.ink} />
      </View>
      <View style={styles.flex}>
        <AppText variant="h3">Day {day}</AppText>
        <AppText variant="caption" muted>
          Opens on {formatDay(opensOn)}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chipRow: { marginHorizontal: -space.screen },
  chips: { gap: space.sm, paddingHorizontal: space.screen, paddingVertical: space.xs },
  flex: { flex: 1 },
  locked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.ms,
    borderRadius: radius.tile,
    padding: space.ms,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.inkMuted,
  },
  lockIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.thumb,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
