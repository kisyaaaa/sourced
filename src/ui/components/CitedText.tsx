import { Fragment } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type TextStyle,
} from 'react-native';

import { claimSourceIds, findSource, sourceNumber } from '@/domain/topic';
import type { Claim, Topic } from '@/domain/types';
import { colors, fonts, size, type } from '@/ui/theme';

export type CitePress = (claim: Claim, sourceId: string) => void;

type Props = {
  topic: Topic;
  claims: Claim[];
  onCitePress: CitePress;
  variant?: 'body' | 'ui' | 'h3';
  style?: TextStyle;
};

/**
 * A paragraph of cited sentences. Each sentence ends with its source numbers drawn as small black
 * circles (DESIGN.md §3). Tapping a number opens the sources sheet at that source; tapping the
 * sentence opens it at its first source — the large target that keeps the 48 dp rule, since an
 * inline 18 px circle cannot have a 48 px hit area without overlapping the next line.
 */
export function CitedText({ topic, claims, onCitePress, variant = 'body', style }: Props) {
  const { fontScale } = useWindowDimensions();
  const d = Math.round(size.citation * Math.min(fontScale, 1.6));

  return (
    <Text style={[type[variant], { color: colors.ink }, style]}>
      {claims.map((claim, i) => {
        const ids = claimSourceIds(claim);
        const first = ids[0];
        return (
          <Fragment key={i}>
            {i > 0 ? ' ' : null}
            <Text
              onPress={first ? () => onCitePress(claim, first) : undefined}
              suppressHighlighting={false}
            >
              {claim.text}
            </Text>
            {ids.map((id) => {
              const n = sourceNumber(topic, id);
              const publisher = findSource(topic, id)?.publisher ?? 'unknown';
              return (
                <Fragment key={id}>
                  {' '}
                  <Pressable
                    onPress={() => onCitePress(claim, id)}
                    hitSlop={15} // 18 dp badge + 2 × 15 = 48 dp touch target (SPEC §11.3)
                    accessibilityRole="link"
                    accessibilityLabel={`Source ${n}: ${publisher}`}
                  >
                    <View
                      style={[
                        styles.circle,
                        {
                          width: d,
                          height: d,
                          borderRadius: d / 2,
                          transform: [{ translateY: d * 0.15 }],
                        },
                      ]}
                    >
                      <Text
                        allowFontScaling={false}
                        style={[styles.digit, { fontSize: Math.round(d * 0.6), lineHeight: d }]}
                      >
                        {n}
                      </Text>
                    </View>
                  </Pressable>
                </Fragment>
              );
            })}
          </Fragment>
        );
      })}
    </Text>
  );
}

const styles = StyleSheet.create({
  circle: { backgroundColor: colors.black, alignItems: 'center', justifyContent: 'center' },
  digit: { color: colors.onBlack, fontFamily: fonts.bold, textAlign: 'center' },
});
