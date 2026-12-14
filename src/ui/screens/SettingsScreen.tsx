import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Flag, Headphones, Palette, Trash2, UserRound, Zap } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import type { LevelInfo } from '@/domain/levels';
import { useCases } from '@/services';
import { AppText } from '@/ui/components/AppText';
import { Card } from '@/ui/components/Card';
import { ConfirmDialog } from '@/ui/components/ConfirmDialog';
import { DateShiftSheet } from '@/ui/components/DateShiftSheet';
import { LevelUpModal } from '@/ui/components/LevelUpModal';
import { PillButton } from '@/ui/components/PillButton';
import { ReminderCard } from '@/ui/components/ReminderCard';
import { ReportSheet } from '@/ui/components/ReportSheet';
import { APP_REPORT_DAY, APP_REPORT_TARGETS } from '@/domain/useCases/report';
import { Screen } from '@/ui/components/Screen';
import { Toast, useToast } from '@/ui/components/Toast';

/** Plain paper cards, no decorative shapes. */
export function SettingsScreen() {
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [levelUp, setLevelUp] = useState<LevelInfo | null>(null);
  const [dateShift, setDateShift] = useState(false);
  const [reporting, setReporting] = useState(false);
  const toast = useToast();

  const reset = async () => {
    setConfirmReset(false);
    setBusy(true);
    try {
      await useCases.resetProgress();
      toast.show('Progress reset');
    } catch {
      toast.show('Could not reset your progress');
    } finally {
      setBusy(false);
    }
  };

  const debugXp = async () => {
    const g = await useCases.addDebugXp(300);
    toast.show(`+${g.xp} XP (demo)`);
    if (g.leveledUp) setLevelUp(g.levelAfter);
  };

  return (
    <>
      <Screen>
        <AppText variant="h1" accessibilityRole="header">
          Settings
        </AppText>
        <ReminderCard onMessage={toast.show} />
        <Card title="Assistant mode">
          <AppText muted>
            For when you can&apos;t look at the screen: your companion reads the verified topics
            aloud, with their sources.
          </AppText>
          <PillButton
            label="Open assistant mode"
            icon={Headphones}
            onPress={() => router.push('/assistant')}
          />
          <PillButton
            label="Change companion and voice"
            icon={UserRound}
            variant="secondary"
            onPress={() => router.push('/companion')}
          />
        </Card>
        <Card title="Your progress">
          <AppText muted>
            Your progress is stored on this phone only. Deleting the app deletes your progress.
          </AppText>
          <PillButton
            label="Reset progress"
            icon={Trash2}
            variant="secondary"
            loading={busy}
            onPress={() => setConfirmReset(true)}
          />
        </Card>
        <Card title="Help us improve">
          <AppText muted>
            Found a bug or a fact that looks wrong? Tell us. Reports are anonymous and work offline.
          </AppText>
          <PillButton
            label="Report a problem"
            icon={Flag}
            variant="secondary"
            onPress={() => setReporting(true)}
          />
        </Card>
        <Card title="Text size">
          <AppText muted>Sourced follows the text size of your phone settings.</AppText>
        </Card>
        <Card title="Sources policy">
          <AppText muted>
            Every fact links to a free source from a reviewed list: research papers, institutions
            and reference works. Wikipedia, blogs and social media are never used as sources.
          </AppText>
        </Card>
        {useCases.demoTools ? (
          <Card title="Demo tools">
            <PillButton
              label="Design gallery"
              icon={Palette}
              variant="secondary"
              onPress={() => router.push('/dev/gallery')}
            />
            <PillButton label="Add 300 XP" icon={Zap} variant="secondary" onPress={debugXp} />
          </Card>
        ) : null}
        <Pressable
          onLongPress={useCases.demoTools ? () => setDateShift(true) : undefined}
          accessibilityRole={useCases.demoTools ? 'button' : 'text'}
          accessibilityHint={useCases.demoTools ? 'Long press to change the demo date' : undefined}
          style={styles.version}
        >
          <AppText variant="caption" muted>
            Sourced {Constants.expoConfig?.version ?? ''} · Season 1
          </AppText>
        </Pressable>
      </Screen>
      <DateShiftSheet visible={dateShift} onClose={() => setDateShift(false)} />
      <ReportSheet
        day={APP_REPORT_DAY}
        targets={APP_REPORT_TARGETS}
        title="Report a problem"
        visible={reporting}
        onClose={() => setReporting(false)}
      />
      <ConfirmDialog
        visible={confirmReset}
        title="Reset your progress?"
        message="Your XP, streak, quiz results and garden will be deleted from this phone, and the season starts again at day 1 today. This cannot be undone."
        confirmLabel="Reset"
        cancelLabel="Keep my progress"
        onCancel={() => setConfirmReset(false)}
        onConfirm={reset}
      />
      <LevelUpModal level={levelUp} onClose={() => setLevelUp(null)} />
      <Toast message={toast.message} />
    </>
  );
}

const styles = StyleSheet.create({
  version: { alignSelf: 'center', paddingVertical: 14, paddingHorizontal: 24 },
});
