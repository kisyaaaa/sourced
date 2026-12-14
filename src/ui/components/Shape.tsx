import Svg, { Circle, Path } from 'react-native-svg';

/**
 * Decorative shapes (DESIGN.md §2) — paths from the art batch (assets/shapes/*.svg, viewBox 200),
 * recoloured here. Max 2 per screen, never behind body text, hidden from screen readers.
 */
type ShapeProps = { color: string; size?: number; rotate?: number };

export const SHAPE_PATHS = {
  blob: 'M178.3 124.2 C169.7 152.2 140.2 163.2 115.6 168.8 C91.1 174.4 57.7 181.1 36.8 158.5 C15.9 135.9 21.7 103.4 29.5 78.2 C37.3 53.0 52.3 25.1 81.5 18.4 C110.6 11.8 135.4 32.0 152.9 51.0 C170.5 69.9 187.0 96.2 178.3 124.2 Z',
  scallop:
    'M157.3 84.7 Q185.1 100.0 157.3 115.3 Q173.7 142.6 141.9 141.9 Q142.6 173.7 115.3 157.3 Q100.0 185.1 84.7 157.3 Q57.4 173.7 58.1 141.9 Q26.3 142.6 42.7 115.3 Q14.9 100.0 42.7 84.7 Q26.3 57.4 58.1 58.1 Q57.4 26.3 84.7 42.7 Q100.0 14.9 115.3 42.7 Q142.6 26.3 141.9 58.1 Q173.7 57.4 157.3 84.7 Z',
  flower:
    'M81.8 74.9 C58.8 29.3 141.2 29.3 118.2 74.9 C154.5 39.0 180.0 117.4 129.5 109.6 C174.9 133.0 108.2 181.4 100.0 131.0 C91.8 181.4 25.1 133.0 70.5 109.6 C20.0 117.4 45.5 39.0 81.8 74.9 Z',
} as const;

function ShapeSvg({ color, size = 120, rotate = 0, d }: ShapeProps & { d: string | null }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      style={{ transform: [{ rotate: `${rotate}deg` }] }}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {d ? <Path d={d} fill={color} /> : <Circle cx={100} cy={100} r={88} fill={color} />}
    </Svg>
  );
}

export function Blob(props: ShapeProps) {
  return <ShapeSvg {...props} d={SHAPE_PATHS.blob} />;
}

/** 12-point rounded star (the "Festival" badge). */
export function Scallop(props: ShapeProps) {
  return <ShapeSvg {...props} d={SHAPE_PATHS.scallop} />;
}

/** 5-lobe flower. */
export function Flower(props: ShapeProps) {
  return <ShapeSvg {...props} d={SHAPE_PATHS.flower} />;
}

export function CircleShape(props: ShapeProps) {
  return <ShapeSvg {...props} d={null} />;
}
