/** The Garden (DESIGN.md §4): each passed quiz grows one plant. Pure functions. */
import { PASS_SCORE } from './config';
import type { Category } from './types';

export type Species = 'tulip' | 'sunflower' | 'cosmos' | 'blossom' | 'cactus' | 'fern';
export type Stage = 'bud' | 'bloom' | 'halo';

export type Plant = {
  day: number;
  species: Species;
  stage: Stage;
  plantedAt: string;
  bestScore: 3 | 4 | 5;
};

const SPECIES: Record<Category, Species> = {
  science: 'tulip',
  history: 'sunflower',
  arts: 'cosmos',
  society: 'blossom',
  technology: 'cactus',
  planet: 'fern',
};

export const SPECIES_NAMES: Record<Species, string> = {
  tulip: 'Tulip',
  sunflower: 'Sunflower',
  cosmos: 'Cosmos',
  blossom: 'Blossom bush',
  cactus: 'Cactus',
  fern: 'Fern',
};

export function speciesFor(category: Category): Species {
  return SPECIES[category];
}

/** Inverse of speciesFor: each species belongs to exactly one category (works offline, no topic needed). */
export function categoryFor(species: Species): Category {
  const entry = (Object.entries(SPECIES) as [Category, Species][]).find(([, s]) => s === species);
  return entry ? entry[0] : 'planet';
}

/** 3 → bud, 4 → bloom, 5 → bloom + golden halo; below the pass score → null (no plant). */
export function stageFor(score: number): Stage | null {
  if (score >= 5) return 'halo';
  if (score === 4) return 'bloom';
  if (score >= PASS_SCORE) return 'bud';
  return null;
}

export type PlantChange = 'new' | 'upgraded' | 'none';

/**
 * Apply a quiz score to the garden. A pass plants a new plant; a better score later upgrades it;
 * it never downgrades. A failed quiz changes nothing.
 */
export function plantFromQuiz(
  garden: readonly Plant[],
  day: number,
  category: Category,
  score: number,
  now: string,
): { garden: Plant[]; change: PlantChange; plant: Plant | null } {
  const stage = stageFor(score);
  const existing = garden.find((p) => p.day === day) ?? null;
  if (!stage) return { garden: [...garden], change: 'none', plant: existing };

  const bestScore = Math.min(5, score) as 3 | 4 | 5;
  if (!existing) {
    const plant: Plant = { day, species: speciesFor(category), stage, plantedAt: now, bestScore };
    return { garden: [...garden, plant], change: 'new', plant };
  }
  if (bestScore <= existing.bestScore)
    return { garden: [...garden], change: 'none', plant: existing };

  const upgraded: Plant = { ...existing, stage, bestScore };
  return {
    garden: garden.map((p) => (p.day === day ? upgraded : p)),
    change: 'upgraded',
    plant: upgraded,
  };
}

export const SLOT = { left: 24, column: 96, jitter: 12, rows: 3 } as const;

/** Deterministic pseudo-random in [-1, 1] from the day, so positions never move between launches. */
function seeded(day: number): number {
  const x = Math.sin(day * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Position of the i-th plant: 3 rows × N columns. Row 0 = back (higher, scale 0.85),
 * row 2 = front (scale 1). x includes a jitter of ±12 seeded by the day.
 */
export function slotPosition(
  index: number,
  day: number,
): { x: number; row: number; scale: number } {
  const col = Math.floor(index / SLOT.rows);
  const row = index % SLOT.rows;
  const x = SLOT.left + col * SLOT.column + Math.round(seeded(day) * SLOT.jitter);
  const scale = row === 0 ? 0.85 : row === 1 ? 0.92 : 1;
  return { x, row, scale };
}

/** Canvas width: max(screen width, 48 + columns × 96). */
export function canvasWidth(plantCount: number, screenWidth: number): number {
  const columns = Math.ceil(plantCount / SLOT.rows);
  return Math.max(screenWidth, 48 + columns * SLOT.column);
}
