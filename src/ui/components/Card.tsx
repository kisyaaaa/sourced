import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/ui/components/AppText';
import { colors, elevation, radius, space } from '@/ui/theme';

type Props = {
  children: ReactNode;
  /** A pastel token value, or paper (default, with soft shadow). */
  background?: string;
  large?: boolean;
  title?: string;
  /** Trailing element of the title row (e.g. an IconCircle). */
  trailing?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** DESIGN.md §2: radius 28, padding 20 (24 large). Pastel cards have no shadow. */
export function Card({
  children,
  background = colors.paper,
  large,
  title,
  trailing,
  style,
}: Props) {
  const isPaper = background === colors.paper;
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: background, padding: large ? space.lg : space.ml },
        isPaper && elevation.paper,
        style,
      ]}
    >
      {title || trailing ? (
        <View style={styles.titleRow}>
          {title ? (
            <AppText variant="h3" accessibilityRole="header" style={styles.flex}>
              {title}
            </AppText>
          ) : (
            <View style={styles.flex} />
          )}
          {trailing}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, gap: space.ms },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
});
