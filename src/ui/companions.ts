/**
 * The 4 companions of assistant mode (FR-18, DESIGN.md art direction): flat pastel shapes with a
 * simple face, no realistic features. Each pairs a pastel body with its deep companion colour
 * (contrast ≥ 7:1 for the face).
 */
import type { AvatarId } from '@/domain/ports';
import { colors } from '@/ui/theme';

export type CompanionShape = 'circle' | 'square' | 'triangle' | 'blob';

export type Companion = {
  id: AvatarId;
  name: string;
  body: string;
  face: string;
  shape: CompanionShape;
  /** Vertical centre of the face, as a share of the avatar height. */
  faceY: number;
};

export const COMPANIONS: Record<AvatarId, Companion> = {
  luna: {
    id: 'luna',
    name: 'Luna',
    body: colors.lavender,
    face: colors.lavenderDeep,
    shape: 'circle',
    faceY: 0.5,
  },
  pip: {
    id: 'pip',
    name: 'Pip',
    body: colors.peach,
    face: colors.peachDeep,
    shape: 'square',
    faceY: 0.5,
  },
  sprout: {
    id: 'sprout',
    name: 'Sprout',
    body: colors.mint,
    face: colors.mintDeep,
    shape: 'triangle',
    faceY: 0.66,
  },
  mochi: {
    id: 'mochi',
    name: 'Mochi',
    body: colors.pink,
    face: colors.pinkDeep,
    shape: 'blob',
    faceY: 0.52,
  },
};
