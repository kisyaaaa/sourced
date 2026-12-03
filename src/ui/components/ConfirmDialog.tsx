import { AppText } from '@/ui/components/AppText';
import { PillButton } from '@/ui/components/PillButton';
import { Sheet } from '@/ui/components/Sheet';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Error prevention (Nielsen): confirm destructive or progress-losing actions. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: Props) {
  return (
    <Sheet
      visible={visible}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <PillButton label={cancelLabel} onPress={onCancel} />
          <PillButton label={confirmLabel} variant="secondary" onPress={onConfirm} />
        </>
      }
    >
      <AppText>{message}</AppText>
    </Sheet>
  );
}
