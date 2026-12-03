import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { AsyncState } from '@/ui/hooks/useAsync';

/**
 * Runs a use case each time the screen comes into focus (after a quiz, a reset, a date shift…).
 * `load` must be stable (module-level). Keeps the previous data while refreshing (no flicker).
 */
export function useFocusAsync<T>(load: () => Promise<T>): AsyncState<T> & { reload: () => void } {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' });
  const [tick, setTick] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      load().then(
        (data) => alive && setState({ status: 'ready', data }),
        (e: unknown) =>
          alive &&
          setState({ status: 'error', error: e instanceof Error ? e : new Error(String(e)) }),
      );
      return () => {
        alive = false;
      };
      // `tick` forces a new run on reload().
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load, tick]),
  );

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
