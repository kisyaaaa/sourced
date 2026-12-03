import { useCallback, useEffect, useState } from 'react';

export type AsyncState<T> =
  { status: 'loading' } | { status: 'error'; error: Error } | { status: 'ready'; data: T };

type Settled<T> = { token: string; state: Exclude<AsyncState<T>, { status: 'loading' }> };

/**
 * Runs an async use case for `key` and exposes loading / error / ready + retry. No silent failures.
 * `load` must be stable (a module-level use case); "loading" is derived, never set in the effect.
 */
export function useAsync<T, K extends string | number>(
  load: (key: K) => Promise<T>,
  key: K,
): AsyncState<T> & { retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const token = `${key}#${attempt}`;

  useEffect(() => {
    let alive = true;
    load(key).then(
      (data) => alive && setSettled({ token, state: { status: 'ready', data } }),
      (e: unknown) =>
        alive &&
        setSettled({
          token,
          state: { status: 'error', error: e instanceof Error ? e : new Error(String(e)) },
        }),
    );
    return () => {
      alive = false;
    };
  }, [load, key, token]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const state: AsyncState<T> =
    settled && settled.token === token ? settled.state : { status: 'loading' };
  return { ...state, retry };
}
