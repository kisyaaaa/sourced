import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { Topic } from '@/domain/types';
import { AppText } from '@/ui/components/AppText';
import { Blob, Flower, Scallop } from '@/ui/components/Shape';
import { categoryColors, colors, radius, space } from '@/ui/theme';
import { topicImages } from '@/ui/topicImages';

type Props = {
  topic: Pick<Topic, 'day' | 'category'>;
  variant?: 'hero' | 'thumb';
  /** Show the credit line under the hero image. */
  showCredit?: boolean;
};

const SHAPES = [Blob, Scallop, Flower];

/**
 * DESIGN.md §2/§5: 4:3 frame on the category pastel. Missing image → a category shape on the
 * pastel (never a broken image). Thumbnails are 56 × 56, radius 16.
 */
export function TopicImage({ topic, variant = 'hero', showCredit = true }: Props) {
  const info = topicImages[topic.day];
  const pastel = categoryColors[topic.category].pastel;
  const thumb = variant === 'thumb';
  const ShapeFor = SHAPES[topic.day % SHAPES.length] ?? Blob;

  return (
    <View style={thumb ? undefined : styles.heroWrap}>
      <View
        style={[thumb ? styles.thumb : styles.hero, { backgroundColor: pastel }]}
        accessible={!!info && !thumb}
        accessibilityRole={info && !thumb ? 'image' : undefined}
        accessibilityLabel={info && !thumb ? info.alt : undefined}
        importantForAccessibility={info && !thumb ? 'yes' : 'no-hide-descendants'}
      >
        {info ? (
          <Image
            source={info.source}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <ShapeFor color={colors.paper} size={thumb ? 36 : 140} rotate={(topic.day * 37) % 360} />
        )}
      </View>
      {!thumb && showCredit && info?.credit ? (
        <AppText variant="caption" muted>
          Image: {info.credit}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  heroWrap: { gap: space.xs },
  hero: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.image,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radius.thumb,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
