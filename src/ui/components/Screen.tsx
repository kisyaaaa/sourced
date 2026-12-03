import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useBottomBarSpace } from '@/ui/components/BottomBar';
import { colors, space } from '@/ui/theme';

type Props = {
  children: ReactNode;
  /** Scrollable content (default) or a fixed layout. */
  scroll?: boolean;
  edges?: Edge[];
  /** Leave room for the floating bottom bar (tab screens). */
  withBottomBar?: boolean;
  background?: string;
};

/** Base screen: cream background, safe areas, 20 pt side padding. */
export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  withBottomBar = true,
  background = colors.bg,
}: Props) {
  const barSpace = useBottomBarSpace();
  const bottom = withBottomBar ? barSpace : space.lg;
  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: background }]}>
      {scroll ? (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom }]}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill, { paddingBottom: bottom }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  content: { paddingHorizontal: space.screen, paddingTop: space.md, gap: space.md },
});
