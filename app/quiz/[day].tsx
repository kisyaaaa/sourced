import { useLocalSearchParams } from 'expo-router';

import { QuizScreen } from '@/ui/screens/QuizScreen';

export default function QuizRoute() {
  const { day } = useLocalSearchParams<{ day: string }>();
  const n = Number.parseInt(day ?? '', 10);
  return <QuizScreen day={Number.isFinite(n) ? n : -1} />;
}
