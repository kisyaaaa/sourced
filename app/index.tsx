import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';

import { useCases } from '@/services';

/** First launch → onboarding; afterwards → Today. */
export default function Index() {
  const [target, setTarget] = useState<'/onboarding' | '/today' | null>(null);

  useEffect(() => {
    useCases.isOnboarded().then(
      (done) => setTarget(done ? '/today' : '/onboarding'),
      () => setTarget('/today'),
    );
  }, []);

  return target ? <Redirect href={target} /> : null;
}
