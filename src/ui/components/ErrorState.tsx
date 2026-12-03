import { TriangleAlert } from 'lucide-react-native';

import { EmptyState } from '@/ui/components/EmptyState';

type Props = { title?: string; message: string; onRetry?: () => void };

/** Error with a recovery action (Nielsen: help users recover from errors). */
export function ErrorState({ title = 'Something went wrong', message, onRetry }: Props) {
  return (
    <EmptyState
      icon={TriangleAlert}
      title={title}
      message={message}
      action={onRetry ? { label: 'Try again', onPress: onRetry } : undefined}
    />
  );
}
