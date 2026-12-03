import { useCases } from '@/services';
import { useFocusAsync } from '@/ui/hooks/useFocusAsync';

const loadProgress = () => useCases.getProgress();

/** Progress summary, reloaded every time the screen comes into focus. */
export function useProgress() {
  return useFocusAsync(loadProgress);
}
