import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import type { LevelInfo } from '@/domain/levels';
import { AppText } from '@/ui/components/AppText';
import { PillButton } from '@/ui/components/PillButton';
import { Scallop } from '@/ui/components/Shape';
import { withArticle } from '@/ui/format';
import { colors, radius, space } from '@/ui/theme';

type Props = { level: LevelInfo | null; onClose: () => void };

/** Shown when an XP gain crosses a level threshold (user story 6). */
export function LevelUpModal({ level, onClose }: Props) {
  useEffect(() => {
    if (level) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [level]);

  return (
    <Modal visible={level !== null} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.scrim}>
        <View style={styles.card} accessibilityViewIsModal>
          <View style={styles.badge}>
            <Scallop color={colors.butter} size={140} rotate={8} />
            <View style={[StyleSheet.absoluteFill, styles.center]}>
              <AppText variant="stat">{(level?.index ?? 0) + 1}</AppText>
            </View>
          </View>
          <AppText variant="caption">NEW LEVEL</AppText>
          <AppText variant="h1" style={styles.centerText} accessibilityRole="header">
            You are now {withArticle(level?.name ?? '')}
          </AppText>
          {level?.nextName ? (
            <AppText muted style={styles.centerText}>
              {level.xpToNext} XP to {level.nextName}.
            </AppText>
          ) : (
            <AppText muted style={styles.centerText}>
              The highest level. Well done!
            </AppText>
          )}
          <View style={styles.button}>
            <PillButton label="Keep learning" arrow onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: colors.scrim,
    justifyContent: 'center',
    padding: space.screen,
  },
  card: {
    backgroundColor: colors.lavender,
    borderRadius: radius.card,
    padding: space.lg,
    alignItems: 'center',
    gap: space.sm,
  },
  badge: { width: 140, height: 140, marginBottom: space.sm },
  center: { alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
  button: { alignSelf: 'stretch', marginTop: space.md },
});
