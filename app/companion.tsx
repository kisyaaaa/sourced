import { useLocalSearchParams } from 'expo-router';

import { CompanionScreen } from '@/ui/screens/CompanionScreen';

export default function CompanionRoute() {
  const { first } = useLocalSearchParams<{ first?: string }>();
  return <CompanionScreen first={first === '1'} />;
}
