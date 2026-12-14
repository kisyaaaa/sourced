import { Image } from 'expo-image';
import { View } from 'react-native';

import type { Plant } from '@/domain/garden';
import { PLANT_GROUND_RATIO, plantImages } from '@/ui/gardenArt';

type Props = {
  plant: Pick<Plant, 'species' | 'stage'>;
  height: number;
};

/** One plant (its illustrated PNG) whose ground line sits on the bottom edge of the box. */
export function PlantView({ plant, height }: Props) {
  const imgH = height / PLANT_GROUND_RATIO;
  const imgW = imgH * 0.75;
  return (
    <View
      style={{ width: imgW, height, overflow: 'visible' }}
      importantForAccessibility="no-hide-descendants"
    >
      <Image
        source={plantImages[`${plant.species}-${plant.stage}`]}
        style={{ width: imgW, height: imgH }}
        contentFit="contain"
      />
    </View>
  );
}
