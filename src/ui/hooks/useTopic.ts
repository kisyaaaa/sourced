import { useCases } from '@/services';
import { useAsync } from '@/ui/hooks/useAsync';
import { useFocusAsync } from '@/ui/hooks/useFocusAsync';

const loadArchive = () => useCases.getArchive();
const loadToday = () => useCases.getToday();

/** One topic: open, locked (future) or missing. */
export function useTopic(day: number) {
  return useAsync(useCases.openTopic, day);
}

export function useArchive() {
  return useFocusAsync(loadArchive);
}

export function useToday() {
  return useFocusAsync(loadToday);
}
