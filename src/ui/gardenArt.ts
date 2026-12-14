/**
 * Garden art from the asset set (assets/garden/*.png, 480×640, ground line at y = 600 of 640).
 * One image per species and stage: the type makes a missing one a compile error.
 */
import type { Species, Stage } from '@/domain/garden';

export const plantImages: Record<`${Species}-${Stage}`, number> = {
  'tulip-bud': require('../../assets/garden/tulip-bud.png'),
  'tulip-bloom': require('../../assets/garden/tulip-bloom.png'),
  'tulip-halo': require('../../assets/garden/tulip-halo.png'),
  'sunflower-bud': require('../../assets/garden/sunflower-bud.png'),
  'sunflower-bloom': require('../../assets/garden/sunflower-bloom.png'),
  'sunflower-halo': require('../../assets/garden/sunflower-halo.png'),
  'cosmos-bud': require('../../assets/garden/cosmos-bud.png'),
  'cosmos-bloom': require('../../assets/garden/cosmos-bloom.png'),
  'cosmos-halo': require('../../assets/garden/cosmos-halo.png'),
  'blossom-bud': require('../../assets/garden/blossom-bud.png'),
  'blossom-bloom': require('../../assets/garden/blossom-bloom.png'),
  'blossom-halo': require('../../assets/garden/blossom-halo.png'),
  'cactus-bud': require('../../assets/garden/cactus-bud.png'),
  'cactus-bloom': require('../../assets/garden/cactus-bloom.png'),
  'cactus-halo': require('../../assets/garden/cactus-halo.png'),
  'fern-bud': require('../../assets/garden/fern-bud.png'),
  'fern-bloom': require('../../assets/garden/fern-bloom.png'),
  'fern-halo': require('../../assets/garden/fern-halo.png'),
};

/** Share of the plant image height that is above the ground line (300 / 320). */
export const PLANT_GROUND_RATIO = 300 / 320;

/**
 * Garden backdrop (assets/garden/src/*.svg, rendered @2x): a waterfall fixed on the left, then a river-and-meadow
 * band repeated to the right. Both are 320 high; the river runs at y 192–216, plants stand on the grass below it.
 */
export const fallsImage: number = require('../../assets/garden/falls.webp');
export const riverTileImage: number = require('../../assets/garden/river-tile.webp');
export const FALLS_WIDTH = 200;
export const RIVER_TILE_WIDTH = 320;
export const signImage: number = require('../../assets/garden/sign-empty.png');

export const onboardingImages: number[] = [
  require('../../assets/onboarding/onboarding-1.webp'),
  require('../../assets/onboarding/onboarding-2.webp'),
  require('../../assets/onboarding/onboarding-3.webp'),
];
