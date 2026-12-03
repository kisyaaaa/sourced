import { WifiOff } from 'lucide-react-native';
import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/ui/components/AppText';
import { useOnline } from '@/ui/hooks/useOnline';
import { colors, radius, size, space } from '@/ui/theme';

/** Global banner (SPEC.md §5): "Offline — saved topics only". Progress is always saved locally. */
export function OfflineBanner() {
  const online = useOnline();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!online) AccessibilityInfo.announceForAccessibility('Offline. Saved topics only.');
  }, [online]);

  if (online) return null;
  return (
    <View
      pointerEvents="none"
      style={[styles.banner, { top: insets.top + space.xs }]}
      accessibilityLiveRegion="polite"
    >
      <WifiOff size={size.iconSmall} color={colors.onBlack} />
      <AppText variant="uiStrong" color={colors.onBlack}>
        Offline — saved topics only
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.black,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
});
