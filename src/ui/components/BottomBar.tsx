import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { Library, Settings2, Sprout, Sun, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, size, space } from '@/ui/theme';

const ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  today: { icon: Sun, label: 'Today' },
  archive: { icon: Library, label: 'Archive' },
  garden: { icon: Sprout, label: 'Garden' },
  settings: { icon: Settings2, label: 'Settings' },
};

/** Space a screen must leave at the bottom so content is not hidden under the floating bar. */
export function useBottomBarSpace(): number {
  const insets = useSafeAreaInsets();
  return size.bottomBar + space.md * 2 + insets.bottom;
}

/** Floating black pill, 4 icons; active = icon inside a white circle. Labels for screen readers only. */
export function BottomBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { bottom: space.md + insets.bottom }]} accessibilityRole="tablist">
      {state.routes.map((route, index) => {
        const meta = ICONS[route.name];
        if (!meta) return null;
        const focused = state.index === index;
        const Icon = meta.icon;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={meta.label}
            accessibilityState={{ selected: focused }}
            onPress={() => {
              if (!focused) navigateToTab(route.key);
            }}
            style={styles.item}
          >
            <View style={[styles.circle, focused && styles.circleActive]}>
              <Icon size={size.icon} color={focused ? colors.ink : colors.onBlack} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    height: size.bottomBar,
    borderRadius: radius.pill,
    backgroundColor: colors.black,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: space.sm,
  },
  item: {
    minWidth: size.minTarget + space.sm,
    height: size.bottomBar,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: size.iconCircle,
    height: size.iconCircle,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleActive: { backgroundColor: colors.onBlack },
});
