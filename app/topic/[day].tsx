import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { LevelUpModal } from '@/ui/components/LevelUpModal';
import { Toast, useToast } from '@/ui/components/Toast';
import { useTopicXp } from '@/ui/hooks/useTopicXp';
import { TopicScreen } from '@/ui/screens/TopicScreen';

export default function TopicRoute() {
  const { day } = useLocalSearchParams<{ day: string }>();
  const n = Number.parseInt(day ?? '', 10);
  const valid = Number.isFinite(n) ? n : -1;
  const toast = useToast();
  const xp = useTopicXp(valid, toast.show);

  return (
    <View style={{ flex: 1 }}>
      <TopicScreen
        day={valid}
        onSummaryEnd={xp.onSummaryEnd}
        onAllFactsRevealed={xp.onAllFactsRevealed}
        onDeepDiveOpened={xp.onDeepDiveOpened}
        onVideoWatched={xp.onVideoWatched}
      />
      <Toast message={toast.message} />
      <LevelUpModal level={xp.levelUp} onClose={xp.closeLevelUp} />
    </View>
  );
}
