import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import type { AvatarId } from '@/domain/ports';
import { COMPANIONS, type CompanionShape } from '@/ui/companions';
import { SHAPE_PATHS } from '@/ui/components/Shape';

/** The 4 states of FR-18 / AC13.2; each one looks different even with Reduce Motion on. */
export type AvatarState = 'idle' | 'listening' | 'thinking' | 'speaking';

const STATE_WORD: Record<AvatarState, string> = {
  idle: 'resting',
  listening: 'listening',
  thinking: 'thinking',
  speaking: 'speaking',
};

type Props = { avatar: AvatarId; state: AvatarState; size?: number };

/**
 * Assistant companion (SCR-10, SCR-11). Idle: eyes closed · listening: eyes open + turning dashed
 * ring · thinking: eyes up + flat mouth + dots · speaking: open mouth that moves + soft halo.
 */
export function CompanionAvatar({ avatar, state, size = 160 }: Props) {
  const c = COMPANIONS[avatar];
  const [pulse] = useState(() => new Animated.Value(0));
  const [spin] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let loops: Animated.CompositeAnimation[] = [];
    let alive = true;
    pulse.setValue(state === 'idle' ? 0 : 1);
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || !alive || state === 'idle') return;
      const ms = state === 'speaking' ? 180 : 600;
      loops = [
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulse, { toValue: 0, duration: ms, useNativeDriver: true }),
            Animated.timing(pulse, { toValue: 1, duration: ms, useNativeDriver: true }),
          ]),
        ),
      ];
      if (state === 'listening') {
        spin.setValue(0);
        loops.push(
          Animated.loop(
            Animated.timing(spin, {
              toValue: 1,
              duration: 8000,
              easing: Easing.linear,
              useNativeDriver: true,
            }),
          ),
        );
      }
      loops.forEach((l) => l.start());
    });
    return () => {
      alive = false;
      loops.forEach((l) => l.stop());
    };
  }, [state, pulse, spin]);

  const box = size * 1.3;
  const inset = (box - size) / 2;
  const faceCY = inset + c.faceY * size;
  const eyesW = size * 0.4;
  const eyesH = size * 0.12;
  const mouthW = size * 0.24;
  const mouthH = size * 0.12;

  return (
    <View
      style={{ width: box, height: box }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${c.name} is ${STATE_WORD[state]}`}
    >
      {state === 'speaking' ? (
        <Animated.View
          style={[
            styles.abs,
            {
              left: (box - size * 1.2) / 2,
              top: (box - size * 1.2) / 2,
              width: size * 1.2,
              height: size * 1.2,
              borderRadius: size * 0.6,
              backgroundColor: c.body,
              opacity: 0.5,
              transform: [
                { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.06] }) },
              ],
            },
          ]}
        />
      ) : null}

      {state === 'listening' ? (
        <Animated.View
          style={[
            styles.abs,
            {
              left: 0,
              top: 0,
              transform: [
                {
                  rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }),
                },
              ],
            },
          ]}
        >
          <Svg width={box} height={box}>
            <Circle
              cx={box / 2}
              cy={box / 2}
              r={box / 2 - 3}
              stroke={c.face}
              strokeWidth={3}
              strokeDasharray={`${size * 0.05} ${size * 0.06}`}
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </Animated.View>
      ) : null}

      <View style={[styles.abs, { left: inset, top: inset }]}>
        <Body shape={c.shape} color={c.body} size={size} />
      </View>

      <View
        style={[styles.abs, { left: inset + size * 0.3, top: faceCY - size * 0.13 }]}
        pointerEvents="none"
      >
        <Svg width={eyesW} height={eyesH} viewBox="0 0 40 12">
          {state === 'idle' ? (
            <>
              <Path
                d="M5 5 Q10 10 15 5"
                stroke={c.face}
                strokeWidth={2.4}
                fill="none"
                strokeLinecap="round"
              />
              <Path
                d="M25 5 Q30 10 35 5"
                stroke={c.face}
                strokeWidth={2.4}
                fill="none"
                strokeLinecap="round"
              />
            </>
          ) : state === 'thinking' ? (
            <>
              <Circle cx={12} cy={3.8} r={3.6} fill={c.face} />
              <Circle cx={32} cy={3.8} r={3.6} fill={c.face} />
            </>
          ) : (
            <>
              <Circle cx={10} cy={6} r={4} fill={c.face} />
              <Circle cx={30} cy={6} r={4} fill={c.face} />
            </>
          )}
        </Svg>
      </View>

      <Animated.View
        style={[
          styles.abs,
          {
            left: inset + size * 0.38,
            top: faceCY + size * 0.03,
            transform:
              state === 'speaking'
                ? [{ scaleY: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }]
                : [],
          },
        ]}
        pointerEvents="none"
      >
        <Svg width={mouthW} height={mouthH} viewBox="0 0 24 12">
          {state === 'speaking' ? (
            <Ellipse cx={12} cy={6} rx={5} ry={5} fill={c.face} />
          ) : state === 'thinking' ? (
            <Path d="M7 6 L17 6" stroke={c.face} strokeWidth={2.4} strokeLinecap="round" />
          ) : state === 'idle' ? (
            <Path
              d="M7 4 Q12 8 17 4"
              stroke={c.face}
              strokeWidth={2.4}
              fill="none"
              strokeLinecap="round"
            />
          ) : (
            <Path
              d="M4 3 Q12 11 20 3"
              stroke={c.face}
              strokeWidth={2.4}
              fill="none"
              strokeLinecap="round"
            />
          )}
        </Svg>
      </Animated.View>

      {state === 'thinking'
        ? [0, 1, 2].map((i) => (
            <Animated.View
              key={i}
              pointerEvents="none"
              style={[
                styles.abs,
                {
                  left: inset + size * (0.8 + i * 0.1),
                  top: inset - size * (0.02 + i * 0.07),
                  width: size * (0.05 + i * 0.015),
                  height: size * (0.05 + i * 0.015),
                  borderRadius: size,
                  backgroundColor: c.face,
                  opacity: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: i === 1 ? [1, 0.35] : [0.35, 1],
                  }),
                },
              ]}
            />
          ))
        : null}
    </View>
  );
}

function Body({ shape, color, size }: { shape: CompanionShape; color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      {shape === 'circle' ? (
        <Circle cx={100} cy={100} r={92} fill={color} />
      ) : shape === 'square' ? (
        <Rect x={14} y={14} width={172} height={172} rx={52} fill={color} />
      ) : shape === 'triangle' ? (
        <Path
          d="M84 30 Q100 4 116 30 L184 150 Q198 180 166 180 L34 180 Q2 180 16 150 Z"
          fill={color}
        />
      ) : (
        <Path d={SHAPE_PATHS.blob} fill={color} transform="translate(-6 -4) scale(1.06)" />
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
});
