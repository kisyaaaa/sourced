/**
 * Sourced design tokens — single source of truth (DESIGN.md §1). No colour is hard-coded elsewhere.
 * Light theme only in v1 (pastel art direction). Dark theme = later fill-in.
 *
 * Contrast (WCAG 2.x, measured):
 *   ink on bg 15.9 · paper 17.1 · lavender 11.1 · butter 12.5 · pink 10.5 · peach 11.7 · mint 11.6 · sage 9.2 · coral 7.3
 *   inkMuted on bg 6.5 · paper 7.0 · lavender 4.5 · butter 5.1 · peach 4.8 · mint 4.7
 *     (fails on pink 4.3, sage 3.8, coral 3.0 → never use inkMuted there)
 *   deep companions on paper / bg: lavender 8.6/8.0 · butter 7.6/7.1 · pink 7.6/7.0 · peach 7.6/7.1 · mint 7.4/6.8 · sage 7.9/7.4
 *   onBlack on black 18.9 · accent on bg 4.0 (decorative / bold ≥ 24 px only, never body text)
 */

export type CategoryId = 'science' | 'history' | 'arts' | 'society' | 'technology' | 'planet';

export const colors = {
  bg: '#FBF4E6',
  paper: '#FFFDF8',
  ink: '#1A1A1A',
  inkMuted: '#5C5852',
  black: '#111111',
  onBlack: '#FFFFFF',
  line: '#1A1A1A14',
  accent: '#D63C83',

  lavender: '#CBCBF6',
  butter: '#F7D96A',
  pink: '#F5B8D7',
  peach: '#F8CCA4',
  mint: '#A9DDD4',
  sage: '#B4C47E',
  coral: '#F28B82',

  lavenderDeep: '#3F3BA8',
  butterDeep: '#6B4E00',
  pinkDeep: '#9C1D5A',
  peachDeep: '#7F4310',
  mintDeep: '#1A5F55',
  sageDeep: '#46561A',

  /** Behind sheets and modals. */
  scrim: '#1A1A1A66',
  /** ProgressRing track. */
  ringTrack: '#FFFFFF80',
  /** Android ripple on black / on light surfaces. */
  rippleOnBlack: '#FFFFFF33',
  rippleOnLight: '#1A1A1A1F',
} as const;

export type Pastel = 'lavender' | 'butter' | 'pink' | 'peach' | 'mint' | 'sage';

export const categoryColors: Record<
  CategoryId,
  { pastel: string; deep: string; pastelName: Pastel }
> = {
  science: { pastel: colors.lavender, deep: colors.lavenderDeep, pastelName: 'lavender' },
  history: { pastel: colors.butter, deep: colors.butterDeep, pastelName: 'butter' },
  arts: { pastel: colors.pink, deep: colors.pinkDeep, pastelName: 'pink' },
  society: { pastel: colors.peach, deep: colors.peachDeep, pastelName: 'peach' },
  technology: { pastel: colors.mint, deep: colors.mintDeep, pastelName: 'mint' },
  planet: { pastel: colors.sage, deep: colors.sageDeep, pastelName: 'sage' },
};

/** Surfaces where inkMuted keeps ≥ 4.5:1. */
export const mutedSafe = new Set<string>([
  colors.bg,
  colors.paper,
  colors.butter,
  colors.lavender,
  colors.peach,
  colors.mint,
]);

/** Font family names as registered by useFonts() in app/_layout.tsx. */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
  italic: 'PlusJakartaSans_500Medium_Italic',
} as const;

/** Type scale (sp). Font scaling stays on: containers grow and scroll, never clip. */
export const type = {
  display: { fontSize: 40, lineHeight: 44, fontFamily: fonts.extraBold },
  displayAccent: { fontSize: 40, lineHeight: 44, fontFamily: fonts.italic },
  h1: { fontSize: 30, lineHeight: 36, fontFamily: fonts.extraBold },
  h2: { fontSize: 22, lineHeight: 28, fontFamily: fonts.bold },
  h3: { fontSize: 18, lineHeight: 24, fontFamily: fonts.bold },
  body: { fontSize: 17, lineHeight: 26, fontFamily: fonts.regular },
  ui: { fontSize: 15, lineHeight: 22, fontFamily: fonts.medium },
  uiStrong: { fontSize: 15, lineHeight: 22, fontFamily: fonts.semiBold },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: fonts.medium },
  chip: { fontSize: 13, lineHeight: 18, fontFamily: fonts.semiBold },
  stat: { fontSize: 36, lineHeight: 40, fontFamily: fonts.extraBold },
} as const;

/** 8 pt grid (4 and 12/20 for tight steps). */
export const space = {
  xs: 4,
  sm: 8,
  ms: 12,
  md: 16,
  ml: 20,
  lg: 24,
  xl: 32,
  xxl: 40,
  /** Screen side padding. */
  screen: 20,
} as const;

export const radius = {
  card: 28,
  tile: 22,
  image: 24,
  input: 16,
  thumb: 16,
  pill: 999,
} as const;

export const size = {
  pill: 56,
  iconCircle: 44,
  chip: 36,
  /** Minimum touch target (Material 48 dp / HIG 44 pt). */
  minTarget: 48,
  icon: 24,
  iconSmall: 20,
  bottomBar: 64,
  citation: 18,
} as const;

/** Paper cards and sheets only; pastel cards have no shadow. */
export const elevation = {
  paper: {
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
} as const;

/** Durations (ms): everything ≤ 400, arrivals ≤ 300. */
export const motion = {
  fast: 150,
  normal: 250,
  slow: 400,
  grow: 600,
} as const;

/** Pastels used in rotation for decorative tiles (fun facts, onboarding). */
export const pastelRotation: Pastel[] = ['butter', 'pink', 'mint', 'lavender', 'peach', 'sage'];
