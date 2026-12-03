import { router, useLocalSearchParams } from 'expo-router';
import { List, Sprout } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { Image } from 'expo-image';

import { CATEGORIES } from '@/domain/types';
import { SPECIES_NAMES, canvasWidth, categoryFor, slotPosition, type Plant } from '@/domain/garden';
import type { Topic } from '@/domain/types';
import type { ProgressSummary } from '@/domain/useCases/progress';
import { AppText } from '@/ui/components/AppText';
import { Card } from '@/ui/components/Card';
import { CATEGORY_META, CategoryChip, Chip } from '@/ui/components/Chip';
import { DayDots } from '@/ui/components/DayDots';
import { ErrorState } from '@/ui/components/ErrorState';
import { PillButton } from '@/ui/components/PillButton';
import { PlantView } from '@/ui/components/PlantView';
import { ProgressRing } from '@/ui/components/ProgressRing';
import { Screen } from '@/ui/components/Screen';
import { Sheet } from '@/ui/components/Sheet';
import { Skeleton } from '@/ui/components/Skeleton';
import { useProgress } from '@/ui/hooks/useProgress';
import { useArchive } from '@/ui/hooks/useTopic';
import {
  FALLS_WIDTH,
  RIVER_TILE_WIDTH,
  fallsImage,
  riverTileImage,
  signImage,
} from '@/ui/gardenArt';
import { categoryColors, colors, radius, space } from '@/ui/theme';

const CANVAS_H = 320;
const PLANT_H = 72;
/** Bottom of each row's plants (row 0 = back). */
const ROW_BASE = [232, 266, 300];
const WEEKDAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function GardenScreen() {
  const progress = useProgress();
  const archive = useArchive();
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const focusDay = focus ? Number(focus) : null;

  const topics = useMemo(() => {
    const map = new Map<number, Topic>();
    if (archive.status === 'ready') archive.data.topics.forEach((t) => map.set(t.day, t));
    return map;
  }, [archive]);

  return (
    <Screen>
      <AppText variant="h1" accessibilityRole="header">
        Garden
      </AppText>
      {progress.status === 'loading' ? (
        <>
          <Skeleton height={200} rounded={radius.card} color={colors.lavender} />
          <Skeleton height={CANVAS_H} rounded={radius.card} />
        </>
      ) : progress.status === 'error' ? (
        <ErrorState message="Your garden could not be loaded." onRetry={progress.reload} />
      ) : (
        <GardenContent summary={progress.data} topics={topics} focusDay={focusDay} />
      )}
    </Screen>
  );
}

function GardenContent({
  summary,
  topics,
  focusDay,
}: {
  summary: ProgressSummary;
  topics: Map<number, Topic>;
  focusDay: number | null;
}) {
  const [selected, setSelected] = useState<Plant | null>(null);
  const [asList, setAsList] = useState(false);
  const { level, streak, week, totalXp, garden } = summary;
  const selectedTopic = selected ? topics.get(selected.day) : undefined;

  return (
    <>
      <Card background={colors.lavender} large>
        <View style={styles.progressRow}>
          <ProgressRing
            progress={level.progress}
            value={`${Math.round(level.progress * 100)}%`}
            caption={level.nextName ? `to ${level.nextName}` : 'top level'}
            accessibilityLabel={`${Math.round(level.progress * 100)} percent to the next level`}
          />
          <View style={styles.flex}>
            <AppText variant="caption">LEVEL {level.index + 1}</AppText>
            <AppText variant="h2">{level.name}</AppText>
            <AppText variant="stat">{totalXp.toLocaleString('en-US')}</AppText>
            <AppText variant="caption">total XP</AppText>
          </View>
        </View>
        <AppText variant="uiStrong">
          Streak: {streak.current} {streak.current === 1 ? 'day' : 'days'} · best {streak.best}
        </AppText>
        <DayDots
          dots={week.map((d) => ({
            state: d.done ? 'done' : d.isToday ? 'current' : 'todo',
            label: WEEKDAY[new Date(`${d.date}T12:00:00`).getDay()],
          }))}
          size={32}
          accessibilityLabel={`Last 7 days: quiz done on ${week.filter((d) => d.done).length} of them`}
        />
      </Card>

      {garden.length === 0 ? (
        <EmptyGarden />
      ) : asList ? (
        <PlantList garden={garden} topics={topics} onSelect={setSelected} />
      ) : (
        <GardenCanvas garden={garden} topics={topics} focusDay={focusDay} onSelect={setSelected} />
      )}

      {garden.length > 0 ? (
        <PillButton
          label={asList ? 'View as garden' : 'View as list'}
          icon={asList ? Sprout : List}
          variant="secondary"
          onPress={() => setAsList((v) => !v)}
        />
      ) : null}

      <AppText variant="h2" style={styles.section}>
        By category
      </AppText>
      <View style={styles.chips}>
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={`${CATEGORY_META[c].short} ${summary.categories[c].grown}/${summary.categories[c].total}`}
            icon={CATEGORY_META[c].icon}
            background={categoryColors[c].pastel}
            accessibilityLabel={`${CATEGORY_META[c].label}: ${summary.categories[c].grown} plants out of ${summary.categories[c].total} topics`}
          />
        ))}
      </View>

      <Sheet
        visible={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? SPECIES_NAMES[selected.species] : ''}
        footer={
          selected ? (
            <>
              <PillButton
                label="Open the topic"
                arrow
                onPress={() => {
                  const day = selected.day;
                  setSelected(null);
                  router.push({ pathname: '/topic/[day]', params: { day: String(day) } });
                }}
              />
              <PillButton label="Close" variant="secondary" onPress={() => setSelected(null)} />
            </>
          ) : null
        }
      >
        {selected ? (
          <>
            <View
              style={[
                styles.bigPlant,
                {
                  backgroundColor: categoryColors[categoryFor(selected.species)].pastel,
                },
              ]}
            >
              <PlantView plant={selected} height={150} />
            </View>
            <AppText>
              Grown on {formatDate(selected.plantedAt)} from the quiz on{' '}
              <AppText variant="uiStrong">{selectedTopic?.title ?? `day ${selected.day}`}</AppText>.
            </AppText>
            <AppText variant="h3">Best score: {selected.bestScore}/5</AppText>
            <CategoryChip category={categoryFor(selected.species)} />
          </>
        ) : null}
      </Sheet>
    </>
  );
}

function plantLabel(p: Plant, topic: Topic | undefined) {
  return `${SPECIES_NAMES[p.species]}, from the quiz on ${topic?.title ?? `day ${p.day}`}, ${p.bestScore} out of 5. Opens the plant details.`;
}

function GardenCanvas({
  garden,
  topics,
  focusDay,
  onSelect,
}: {
  garden: Plant[];
  topics: Map<number, Topic>;
  focusDay: number | null;
  onSelect: (p: Plant) => void;
}) {
  const { width: screenW } = useWindowDimensions();
  const viewW = screenW - space.screen * 2;
  // The waterfall takes the first FALLS_WIDTH; plants grow to its right.
  const width = FALLS_WIDTH + canvasWidth(garden.length, viewW - FALLS_WIDTH);
  const scroll = useRef<ScrollViewInstance>(null);
  const [pulse] = useState(() => new Animated.Value(1));

  // Arriving from a quiz: scroll to the new plant and pulse it twice (≤ 3 pulses per second).
  useEffect(() => {
    if (focusDay === null) return;
    const i = garden.findIndex((p) => p.day === focusDay);
    if (i < 0) return;
    const { x } = slotPosition(i, focusDay);
    const t = setTimeout(
      () =>
        scroll.current?.scrollTo({ x: Math.max(0, FALLS_WIDTH + x - viewW / 2), animated: true }),
      200,
    );
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return;
      const one = [
        Animated.timing(pulse, { toValue: 1.15, duration: 200, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 200, useNativeDriver: true }),
      ];
      Animated.sequence([Animated.delay(500), ...one, ...one]).start();
    });
    return () => clearTimeout(t);
  }, [focusDay, garden, viewW, pulse]);

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.canvasFrame}
      contentContainerStyle={{ width, height: CANVAS_H }}
    >
      <Backdrop width={width} />
      {garden.map((p, i) => {
        const pos = slotPosition(i, p.day);
        const h = PLANT_H * pos.scale;
        const topic = topics.get(p.day);
        const focused = p.day === focusDay;
        return (
          <Animated.View
            key={p.day}
            style={[
              styles.plant,
              { left: FALLS_WIDTH + pos.x, top: (ROW_BASE[pos.row] ?? 296) - h, zIndex: pos.row },
              focused && { transform: [{ scale: pulse }] },
            ]}
          >
            <Pressable
              onPress={() => onSelect(p)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={plantLabel(p, topic)}
            >
              <PlantView plant={p} height={h} />
            </Pressable>
          </Animated.View>
        );
      })}
    </ScrollView>
  );
}

/** Waterfall on the left, then the river band repeated to the canvas width (never stretched). */
function Backdrop({ width }: { width: number }) {
  const tiles = Math.max(1, Math.ceil((width - FALLS_WIDTH) / RIVER_TILE_WIDTH));
  return (
    <View style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: tiles }, (_, i) => (
        <Image
          key={i}
          source={riverTileImage}
          style={[styles.tile, { left: FALLS_WIDTH + i * RIVER_TILE_WIDTH }]}
          accessible={false}
        />
      ))}
      <Image source={fallsImage} style={styles.falls} accessible={false} />
    </View>
  );
}

function PlantList({
  garden,
  topics,
  onSelect,
}: {
  garden: Plant[];
  topics: Map<number, Topic>;
  onSelect: (p: Plant) => void;
}) {
  return (
    <View style={styles.list}>
      {garden.map((p) => {
        const topic = topics.get(p.day);
        return (
          <Pressable
            key={p.day}
            onPress={() => onSelect(p)}
            accessibilityRole="button"
            accessibilityLabel={plantLabel(p, topic)}
            style={({ pressed }) => [
              styles.listItem,
              { backgroundColor: categoryColors[categoryFor(p.species)].pastel },
              { transform: [{ scale: pressed ? 0.98 : 1 }] },
            ]}
          >
            <PlantView plant={p} height={48} />
            <View style={styles.flex}>
              <AppText variant="h3">{SPECIES_NAMES[p.species]}</AppText>
              <AppText variant="caption">
                {topic?.title ?? `Day ${p.day}`} · {p.bestScore}/5
              </AppText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

function EmptyGarden() {
  const { width: screenW } = useWindowDimensions();
  const viewW = screenW - space.screen * 2;
  return (
    <View style={styles.empty}>
      <View
        style={[styles.canvasFrame, { height: CANVAS_H }]}
        importantForAccessibility="no-hide-descendants"
      >
        <Backdrop width={viewW} />
        <Image
          source={signImage}
          style={[styles.sign, { left: FALLS_WIDTH + Math.max(0, (viewW - FALLS_WIDTH) / 2 - 60) }]}
          contentFit="contain"
          accessible={false}
        />
      </View>
      <AppText variant="h3" style={styles.center}>
        Pass your first quiz to plant your first flower
      </AppText>
      <PillButton label="Go to today's topic" arrow onPress={() => router.push('/today')} />
    </View>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  section: { marginTop: space.sm },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: space.ml },
  // Sky = bg (DESIGN.md §4.3); the hills give the canvas its shape.
  canvasFrame: { borderRadius: radius.card, backgroundColor: colors.bg, overflow: 'hidden' },
  plant: { position: 'absolute' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  bigPlant: { alignItems: 'center', borderRadius: radius.tile, paddingVertical: space.md },
  list: { gap: space.sm },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.ms,
    borderRadius: radius.tile,
    padding: space.ms,
  },
  empty: { gap: space.md },
  tile: { position: 'absolute', top: 0, width: RIVER_TILE_WIDTH, height: CANVAS_H },
  falls: { position: 'absolute', top: 0, left: 0, width: FALLS_WIDTH, height: CANVAS_H },
  // 240×320 art drawn at 120×160, ground line at 150: stand it on the meadow at y = 280.
  sign: { position: 'absolute', top: 280 - 150, width: 120, height: 160 },
});
