import { router } from 'expo-router';
import { ChevronLeft, Flame, Info, Sprout } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Species, Stage } from '@/domain/garden';
import type { Claim, Topic } from '@/domain/types';
import { CATEGORIES } from '@/domain/types';
import { DayDots } from '@/ui/components/DayDots';
import { FactCard } from '@/ui/components/FactCard';
import { PlantView } from '@/ui/components/PlantView';
import { ProgressBar, ProgressRing } from '@/ui/components/ProgressRing';
import { QuizOption } from '@/ui/components/QuizOption';
import { StatTile } from '@/ui/components/StatTile';
import { TopicCard } from '@/ui/components/TopicCard';
import { AppText } from '@/ui/components/AppText';
import { Card } from '@/ui/components/Card';
import { CategoryChip, Chip } from '@/ui/components/Chip';
import { EmptyState } from '@/ui/components/EmptyState';
import { ErrorState } from '@/ui/components/ErrorState';
import { IconCircle } from '@/ui/components/IconCircle';
import { PillButton } from '@/ui/components/PillButton';
import { Screen } from '@/ui/components/Screen';
import { Blob, Flower, Scallop } from '@/ui/components/Shape';
import { Sheet } from '@/ui/components/Sheet';
import { Skeleton } from '@/ui/components/Skeleton';
import { TopicImage } from '@/ui/components/TopicImage';
import { colors, pastelRotation, radius, space } from '@/ui/theme';

/** Demo-only "Design gallery" (DESIGN.md "Done means"): every component in every state. */
export function GalleryScreen() {
  const [sheet, setSheet] = useState(false);
  const [selected, setSelected] = useState(0);
  const [revealed, setRevealed] = useState(false);

  return (
    <Screen withBottomBar={false}>
      <View style={styles.row}>
        <IconCircle icon={ChevronLeft} label="Back" onPress={() => router.back()} />
        <AppText variant="h1">Gallery</AppText>
      </View>

      <Section title="Type">
        <AppText variant="display">
          One topic a day, <AppText variant="displayAccent">just for your curiosity</AppText>
        </AppText>
        <AppText variant="h1">h1 Title</AppText>
        <AppText variant="h2">h2 Section</AppText>
        <AppText variant="h3">h3 Card title</AppText>
        <AppText variant="body">body — summary reading text, 17/26.</AppText>
        <AppText variant="ui">ui — buttons and lists</AppText>
        <AppText variant="caption" muted>
          caption — meta, credits
        </AppText>
        <AppText variant="stat">1,240</AppText>
      </Section>

      <Section title="Colours">
        <View style={styles.wrap}>
          {(['bg', 'paper', 'black', 'accent', ...pastelRotation, 'coral'] as const).map((k) => (
            <View key={k} style={[styles.swatch, { backgroundColor: colors[k] }]}>
              <AppText variant="caption" color={k === 'black' ? colors.onBlack : colors.ink}>
                {k}
              </AppText>
            </View>
          ))}
        </View>
      </Section>

      <Section title="PillButton">
        <PillButton label="Primary" arrow onPress={() => {}} />
        <PillButton label="Secondary" variant="secondary" onPress={() => {}} />
        <PillButton label="Disabled" disabled onPress={() => {}} />
        <PillButton label="Loading" loading onPress={() => {}} />
      </Section>

      <Section title="IconCircle">
        <View style={styles.row}>
          <IconCircle icon={Info} label="Default" onPress={() => {}} />
          <IconCircle icon={Sprout} label="Active" active onPress={() => {}} />
          <IconCircle icon={Info} label="Disabled" disabled onPress={() => {}} />
          <IconCircle
            icon={Flame}
            label="With badge"
            onPress={() => {}}
            badge={
              <View style={styles.badge}>
                <AppText variant="caption" color={colors.onBlack}>
                  7
                </AppText>
              </View>
            }
          />
        </View>
      </Section>

      <Section title="Chip">
        <View style={styles.wrap}>
          {['All', 'Done', 'Not done'].map((l, i) => (
            <Chip key={l} label={l} selected={selected === i} onPress={() => setSelected(i)} />
          ))}
        </View>
        <View style={styles.wrap}>
          {CATEGORIES.map((c) => (
            <CategoryChip key={c} category={c} />
          ))}
        </View>
      </Section>

      <Section title="Card">
        <Card
          title="Paper card"
          trailing={<IconCircle icon={Info} label="Info" onPress={() => {}} />}
        >
          <AppText>Paper cards have a soft shadow.</AppText>
        </Card>
        <Card background={colors.lavender} large title="Pastel card">
          <AppText>Pastel cards have no shadow.</AppText>
        </Card>
      </Section>

      <Section title="Shapes (max 2 per screen)">
        <View style={styles.row}>
          <Blob color={colors.pink} size={80} />
          <Scallop color={colors.butter} size={80} rotate={12} />
          <Flower color={colors.lavender} size={80} />
        </View>
      </Section>

      <Section title="TopicImage (missing image → shape)">
        <TopicImage topic={{ day: 2, category: 'history' }} />
        <View style={styles.row}>
          {CATEGORIES.map((c, i) => (
            <TopicImage key={c} topic={{ day: i, category: c }} variant="thumb" />
          ))}
        </View>
      </Section>

      <Section title="Skeleton · Empty · Error">
        <Skeleton height={60} rounded={radius.tile} />
        <EmptyState
          icon={Sprout}
          title="Empty state"
          message="Nothing here yet."
          action={{ label: 'Do something', onPress: () => {} }}
        />
        <ErrorState message="It failed." onRetry={() => {}} />
      </Section>

      <Section title="QuizOption">
        <QuizOption label="Default" state="default" onPress={() => {}} />
        <QuizOption label="Selected" state="selected" onPress={() => {}} />
        <QuizOption label="Correct answer" state="correct" onPress={() => {}} disabled />
        <QuizOption label="Wrong pick" state="wrong" onPress={() => {}} disabled />
        <QuizOption label="Other option (dimmed)" state="dimmed" onPress={() => {}} disabled />
      </Section>

      <Section title="DayDots">
        <DayDots
          accessibilityLabel="Quiz progress example"
          size={28}
          dots={[
            { state: 'done' },
            { state: 'wrong' },
            { state: 'current' },
            { state: 'todo' },
            { state: 'todo' },
          ]}
        />
      </Section>

      <Section title="StatTile · ProgressRing · ProgressBar">
        <View style={styles.row}>
          <StatTile
            label="Level"
            value="Learner"
            sub="120 XP to Explorer"
            background={colors.lavender}
          />
          <StatTile
            label="Garden"
            value="4"
            sub="plants"
            background={colors.pink}
            onPress={() => {}}
          />
        </View>
        <View style={[styles.row, styles.ring]}>
          <ProgressRing
            progress={0.62}
            value="62%"
            caption="to Explorer"
            accessibilityLabel="62 percent"
          />
        </View>
        <ProgressBar progress={0.4} label="40 percent" />
      </Section>

      <Section title="TopicCard (open · done · locked)">
        <TopicCard topic={SAMPLE} onPress={() => {}} />
        <TopicCard topic={SAMPLE} onPress={() => {}} done />
        <TopicCard topic={SAMPLE} onPress={() => {}} lockedUntil="10 Dec" />
      </Section>

      <Section title="FactCard (hidden · revealed)">
        <FactCard
          topic={SAMPLE}
          fact={SAMPLE.facts[0] as Claim}
          index={0}
          background={colors.butter}
          revealed={revealed}
          onReveal={() => setRevealed(true)}
          onCitePress={() => {}}
        />
        <FactCard
          topic={SAMPLE}
          fact={SAMPLE.facts[0] as Claim}
          index={1}
          background={colors.mint}
          revealed
          onReveal={() => {}}
          onCitePress={() => {}}
        />
      </Section>

      <Section title="Plants (bud · bloom · halo)">
        {SPECIES.map((species) => (
          <View key={species} style={styles.row}>
            {STAGES.map((stage) => (
              <PlantView key={stage} plant={{ species, stage }} height={72} />
            ))}
          </View>
        ))}
      </Section>

      <Section title="Sheet">
        <PillButton label="Open sheet" variant="secondary" onPress={() => setSheet(true)} />
        <Sheet
          visible={sheet}
          onClose={() => setSheet(false)}
          title="A sheet"
          footer={<PillButton label="Close" onPress={() => setSheet(false)} />}
        >
          <AppText>Paper, radius 28 top, grabber.</AppText>
        </Sheet>
      </Section>
    </Screen>
  );
}

const SPECIES: Species[] = ['tulip', 'sunflower', 'cosmos', 'blossom', 'cactus', 'fern'];
const STAGES: Stage[] = ['bud', 'bloom', 'halo'];

const fake = (text: string): Claim => ({ text, citations: [{ source: 'fake-1', quote: 'FAKE' }] });

/** FAKE sample topic for the gallery only (never shown to users). */
const SAMPLE = {
  day: 99,
  slug: 'fake-sample',
  title: 'FAKE sample topic',
  category: 'science',
  hook: fake('FAKE hook sentence.'),
  summary: [fake('FAKE summary sentence one.'), fake('FAKE summary sentence two.')],
  facts: [fake('FAKE fun fact with a citation number.')],
  sources: [
    {
      id: 'fake-1',
      title: 'FAKE source',
      publisher: 'FAKE publisher',
      url: 'https://example.org',
      tier: 'B',
      language: 'en',
      doi: null,
      accessedOn: '2026-12-03',
    },
  ],
} as unknown as Topic;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="h2">{title}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.ms, marginTop: space.lg },
  ring: {
    justifyContent: 'center',
    backgroundColor: colors.lavender,
    borderRadius: radius.tile,
    padding: space.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.ms, flexWrap: 'wrap' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  swatch: {
    width: 96,
    height: 56,
    borderRadius: radius.thumb,
    padding: space.sm,
    justifyContent: 'flex-end',
    borderWidth: 1,
    borderColor: colors.line,
  },
  badge: {
    minWidth: 20,
    height: 22,
    borderRadius: radius.pill,
    // White on accent is 4.3:1 (too low for small text): black badge with an accent ring.
    backgroundColor: colors.black,
    borderWidth: 2,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
});
