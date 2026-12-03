import type { ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { Species, Stage } from '@/domain/garden';
import { colors } from '@/ui/theme';

type Props = {
  species: Species;
  stage: Stage;
  /** Category pastel (petals) and deep companion (2 px stroke). */
  color: string;
  deep: string;
  /** Height in px; width is 0.8 × height. */
  height?: number;
};

const W = 64;
const H = 80;
const CX = W / 2;
const S = 2; // stroke width

/** Flat, rounded plant drawings (DESIGN.md §4.3), same style as the decorative shapes. */
export function PlantArt({ species, stage, color, deep, height = 72 }: Props) {
  const bloom = stage !== 'bud';
  return (
    <Svg
      width={(height * W) / H}
      height={height}
      viewBox={`0 0 ${W} ${H}`}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {stage === 'halo' ? <Halo cy={species === 'cactus' ? 24 : 26} /> : null}
      {species === 'cactus' ? (
        <Cactus bloom={bloom} color={color} deep={deep} />
      ) : species === 'fern' ? (
        <Fern bloom={bloom} color={color} deep={deep} />
      ) : species === 'blossom' ? (
        <Blossom bloom={bloom} color={color} deep={deep} />
      ) : (
        <>
          <Stem />
          {HEADS[species]({ bloom, color, deep })}
        </>
      )}
    </Svg>
  );
}

type HeadProps = { bloom: boolean; color: string; deep: string };

function Stem() {
  return (
    <G>
      <Path
        d={`M${CX} ${H - 2} C${CX - 2} 60 ${CX + 2} 44 ${CX} 30`}
        stroke={colors.sageDeep}
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d={`M${CX} 62 C${CX - 14} 60 ${CX - 18} 52 ${CX - 16} 46 C${CX - 8} 48 ${CX - 2} 54 ${CX} 62Z`}
        fill={colors.sage}
        stroke={colors.sageDeep}
        strokeWidth={S}
      />
      <Path
        d={`M${CX} 56 C${CX + 14} 54 ${CX + 18} 46 ${CX + 16} 40 C${CX + 8} 42 ${CX + 2} 48 ${CX} 56Z`}
        fill={colors.sage}
        stroke={colors.sageDeep}
        strokeWidth={S}
      />
    </G>
  );
}

const HEADS: Record<'tulip' | 'sunflower' | 'cosmos', (p: HeadProps) => ReactNode> = {
  tulip: ({ bloom, color, deep }) =>
    bloom ? (
      <Path
        d={`M${CX - 14} 14 L${CX - 7} 20 L${CX} 10 L${CX + 7} 20 L${CX + 14} 14 C${CX + 16} 28 ${CX + 10} 36 ${CX} 36 C${CX - 10} 36 ${CX - 16} 28 ${CX - 14} 14Z`}
        fill={color}
        stroke={deep}
        strokeWidth={S}
        strokeLinejoin="round"
      />
    ) : (
      <Ellipse cx={CX} cy={26} rx={7} ry={10} fill={color} stroke={deep} strokeWidth={S} />
    ),
  sunflower: ({ bloom, color, deep }) =>
    bloom ? (
      <G>
        {Array.from({ length: 12 }, (_, i) => (
          <Ellipse
            key={i}
            cx={CX}
            cy={12}
            rx={4}
            ry={9}
            fill={color}
            stroke={deep}
            strokeWidth={1.5}
            transform={`rotate(${i * 30} ${CX} 24)`}
          />
        ))}
        <Circle cx={CX} cy={24} r={8} fill={deep} />
      </G>
    ) : (
      <G>
        <Circle cx={CX} cy={26} r={8} fill={colors.sage} stroke={colors.sageDeep} strokeWidth={S} />
        <Path
          d={`M${CX - 4} 20 L${CX} 14 L${CX + 4} 20`}
          fill={color}
          stroke={deep}
          strokeWidth={1.5}
        />
      </G>
    ),
  cosmos: ({ bloom, color, deep }) =>
    bloom ? (
      <G>
        {Array.from({ length: 8 }, (_, i) => (
          <Ellipse
            key={i}
            cx={CX}
            cy={13}
            rx={5.5}
            ry={10}
            fill={color}
            stroke={deep}
            strokeWidth={1.5}
            transform={`rotate(${i * 45} ${CX} 24)`}
          />
        ))}
        <Circle
          cx={CX}
          cy={24}
          r={5}
          fill={colors.butter}
          stroke={colors.butterDeep}
          strokeWidth={1.5}
        />
      </G>
    ) : (
      <Circle cx={CX} cy={26} r={7} fill={color} stroke={deep} strokeWidth={S} />
    ),
};

function Blossom({ bloom, color, deep }: HeadProps) {
  const flowers = bloom
    ? [
        [20, 32],
        [40, 26],
        [30, 44],
        [46, 46],
        [16, 50],
      ]
    : [[32, 34]];
  return (
    <G>
      <Path
        d={`M${CX} ${H - 2} L${CX} 60`}
        stroke={colors.sageDeep}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Circle cx={20} cy={48} r={14} fill={colors.sage} stroke={colors.sageDeep} strokeWidth={S} />
      <Circle cx={44} cy={46} r={15} fill={colors.sage} stroke={colors.sageDeep} strokeWidth={S} />
      <Circle cx={32} cy={34} r={16} fill={colors.sage} stroke={colors.sageDeep} strokeWidth={S} />
      {flowers.map(([x, y], i) => (
        <G key={i}>
          {Array.from({ length: 5 }, (_, j) => {
            const a = (j / 5) * Math.PI * 2;
            return (
              <Circle
                key={j}
                cx={(x ?? 0) + 3.5 * Math.cos(a)}
                cy={(y ?? 0) + 3.5 * Math.sin(a)}
                r={3}
                fill={color}
                stroke={deep}
                strokeWidth={1}
              />
            );
          })}
          <Circle cx={x} cy={y} r={1.8} fill={colors.butter} />
        </G>
      ))}
    </G>
  );
}

function Cactus({ bloom, color, deep }: HeadProps) {
  return (
    <G>
      <Path
        d={`M${CX - 10} ${H - 2} L${CX - 10} 30 C${CX - 10} 18 ${CX + 10} 18 ${CX + 10} 30 L${CX + 10} ${H - 2}Z`}
        fill={color}
        stroke={deep}
        strokeWidth={S}
        strokeLinejoin="round"
      />
      <Path
        d={`M${CX - 10} 56 L${CX - 18} 56 C${CX - 22} 56 ${CX - 22} 52 ${CX - 22} 50 L${CX - 22} 40 C${CX - 22} 35 ${CX - 15} 35 ${CX - 15} 40 L${CX - 15} 49 L${CX - 10} 49`}
        fill={color}
        stroke={deep}
        strokeWidth={S}
        strokeLinejoin="round"
      />
      <Path
        d={`M${CX + 10} 50 L${CX + 18} 50 C${CX + 22} 50 ${CX + 22} 46 ${CX + 22} 44 L${CX + 22} 36 C${CX + 22} 31 ${CX + 15} 31 ${CX + 15} 36 L${CX + 15} 43 L${CX + 10} 43`}
        fill={color}
        stroke={deep}
        strokeWidth={S}
        strokeLinejoin="round"
      />
      <Path d={`M${CX} 30 L${CX} ${H - 6}`} stroke={deep} strokeWidth={1} opacity={0.5} />
      {bloom ? (
        <G>
          {Array.from({ length: 5 }, (_, j) => {
            const a = (j / 5) * Math.PI * 2 - Math.PI / 2;
            return (
              <Circle
                key={j}
                cx={CX + 5 * Math.cos(a)}
                cy={18 + 5 * Math.sin(a)}
                r={4}
                fill={colors.pink}
                stroke={colors.pinkDeep}
                strokeWidth={1.2}
              />
            );
          })}
          <Circle cx={CX} cy={18} r={2.5} fill={colors.butter} />
        </G>
      ) : (
        <Ellipse
          cx={CX}
          cy={20}
          rx={3.5}
          ry={5}
          fill={colors.pink}
          stroke={colors.pinkDeep}
          strokeWidth={1.2}
        />
      )}
    </G>
  );
}

function Fern({ bloom, color, deep }: HeadProps) {
  const frond = (angle: number, length: number, key: number) => (
    <G key={key} transform={`rotate(${angle} ${CX} ${H - 2})`}>
      <Path
        d={`M${CX} ${H - 2} L${CX} ${H - 2 - length}`}
        stroke={deep}
        strokeWidth={S}
        strokeLinecap="round"
      />
      {Array.from({ length: Math.floor(length / 8) }, (_, i) => {
        const y = H - 10 - i * 8;
        const w = 9 - i * 0.8;
        return (
          <G key={i}>
            <Ellipse
              cx={CX - w / 1.6}
              cy={y}
              rx={w / 1.6}
              ry={2.8}
              fill={color}
              stroke={deep}
              strokeWidth={1}
            />
            <Ellipse
              cx={CX + w / 1.6}
              cy={y}
              rx={w / 1.6}
              ry={2.8}
              fill={color}
              stroke={deep}
              strokeWidth={1}
            />
          </G>
        );
      })}
    </G>
  );
  if (!bloom) {
    return (
      <G>
        {frond(-22, 34, 0)}
        <Path
          d={`M${CX} ${H - 2} L${CX} 36 C${CX} 26 ${CX + 12} 26 ${CX + 10} 34 C${CX + 8} 38 ${CX + 3} 36 ${CX + 4} 32`}
          stroke={deep}
          strokeWidth={S}
          fill="none"
          strokeLinecap="round"
        />
      </G>
    );
  }
  return <G>{[-30, -10, 10, 30].map((a, i) => frond(a, i === 1 || i === 2 ? 64 : 48, i))}</G>;
}

function Halo({ cy }: { cy: number }) {
  return (
    <G>
      <Circle cx={CX} cy={cy} r={24} stroke={colors.butter} strokeWidth={2.5} fill="none" />
      {[0, 90, 180, 270].map((a) => {
        const r = (a * Math.PI) / 180;
        return (
          <Circle
            key={a}
            cx={CX + 24 * Math.cos(r)}
            cy={cy + 24 * Math.sin(r)}
            r={2.6}
            fill={colors.butter}
            stroke={colors.butterDeep}
            strokeWidth={1}
          />
        );
      })}
    </G>
  );
}
