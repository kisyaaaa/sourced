import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCases } from '@/services';
import { AppText } from '@/ui/components/AppText';
import { PillButton } from '@/ui/components/PillButton';
import { onboardingImages } from '@/ui/gardenArt';
import { colors, radius, space } from '@/ui/theme';

const CARDS = [
  {
    bold: 'One topic a day, ',
    italic: 'just for your curiosity',
    text: 'Five minutes, every day: a short summary, three fun facts, a video and a quiz.',
    alt: 'Illustration: a playful collage of a pink scalloped star, a yellow card and a lavender circle.',
    bg: colors.pink,
  },
  {
    bold: 'Every fact has a source — ',
    italic: 'tap the numbers',
    text: 'Each sentence links to a free, trusted page: research, institutions, reference works.',
    alt: 'Illustration: a magnifying glass enlarging a small pink citation dot at the end of a line on a page.',
    bg: colors.mint,
  },
  {
    bold: 'Day 1 opens the day you start, ',
    italic: 'then one new topic every day',
    text: 'Past topics never close, so you can always catch up. Pass a quiz to grow your garden.',
    alt: 'Illustration: small colourful topic cards fanned out like a deck.',
    bg: colors.lavender,
  },
];

/** First launch (3 cards); also reachable from the Info button on Today. */
export function OnboardingScreen() {
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const last = page === CARDS.length - 1;

  const finish = async () => {
    await useCases.finishOnboarding().catch(() => undefined);
    if (router.canGoBack()) router.back();
    else router.replace('/today');
  };

  const goTo = (i: number) => {
    scroll.current?.scrollTo({ x: i * width, animated: true });
    setPage(i);
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <AppText variant="h3">Sourced</AppText>
        {!last ? (
          <PillButton label="Skip" variant="secondary" onPress={finish} />
        ) : (
          <View style={styles.skipSpace} />
        )}
      </View>
      <ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {CARDS.map((c, i) => (
          <ScrollView
            key={i}
            style={{ width }}
            contentContainerStyle={styles.page}
            accessibilityLabel={`Page ${i + 1} of ${CARDS.length}`}
          >
            <View style={[styles.imageFrame, { backgroundColor: c.bg }]}>
              <Image
                source={onboardingImages[i]}
                style={styles.image}
                contentFit="contain"
                accessibilityLabel={c.alt}
              />
            </View>
            <AppText variant="display" accessibilityRole="header">
              {c.bold}
              <AppText variant="displayAccent">{c.italic}</AppText>
            </AppText>
            <AppText variant="body" muted>
              {c.text}
            </AppText>
          </ScrollView>
        ))}
      </ScrollView>
      <View style={styles.bottom}>
        <View
          style={styles.dots}
          accessible
          accessibilityLabel={`Page ${page + 1} of ${CARDS.length}`}
        >
          {CARDS.map((_, i) => (
            <View key={i} style={[styles.dot, i === page && styles.dotActive]} />
          ))}
        </View>
        <PillButton
          label={last ? 'Start' : 'Next'}
          arrow
          onPress={() => (last ? finish() : goTo(page + 1))}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.screen,
    paddingVertical: space.sm,
    minHeight: 72,
  },
  skipSpace: { height: 56 },
  page: { paddingHorizontal: space.screen, gap: space.lg, paddingBottom: space.lg },
  imageFrame: {
    borderRadius: radius.card,
    aspectRatio: 4 / 3,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.screen,
    paddingBottom: space.lg,
    paddingTop: space.sm,
  },
  dots: { flexDirection: 'row', gap: space.sm },
  dot: { width: 10, height: 10, borderRadius: radius.pill, backgroundColor: colors.inkMuted },
  dotActive: { width: 28, backgroundColor: colors.black },
});
