import { Image } from 'expo-image';
import { View } from 'react-native';

import { categoryFor, type Plant } from '@/domain/garden';
import { PlantArt } from '@/ui/components/PlantArt';
import { PLANT_GROUND_RATIO, plantImages } from '@/ui/gardenArt';
import { categoryColors } from '@/ui/theme';

type Props = {
  plant: Pick<Plant, 'species' | 'stage'>;
  height: number;
};

/**
 * One plant whose ground line sits on the bottom edge of the box. Uses the illustrated PNG when the
 * batch provides it, otherwise the SVG drawing in the category colours.
 */
export function PlantView({ plant, height }: Props) {
  const image = plantImages[`${plant.species}-${plant.stage}`];
  if (image) {
    const imgH = height / PLANT_GROUND_RATIO;
    const imgW = imgH * 0.75;
    return (
      <View
        style={{ width: imgW, height, overflow: 'visible' }}
        importantForAccessibility="no-hide-descendants"
      >
        <Image source={image} style={{ width: imgW, height: imgH }} contentFit="contain" />
      </View>
    );
  }
  const c = categoryColors[categoryFor(plant.species)];
  return (
    <PlantArt
      species={plant.species}
      stage={plant.stage}
      color={c.pastel}
      deep={c.deep}
      height={height}
    />
  );
}
