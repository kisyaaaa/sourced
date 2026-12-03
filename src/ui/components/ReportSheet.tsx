import { Check, CircleCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { REPORT_MAX_CHARS, type ReportTarget } from '@/domain/useCases/report';
import { useCases } from '@/services';
import { AppText } from '@/ui/components/AppText';
import { PillButton } from '@/ui/components/PillButton';
import { Sheet } from '@/ui/components/Sheet';
import { colors, fonts, radius, space, type } from '@/ui/theme';

type Props = {
  /** Topic day, or APP_REPORT_DAY (0) for a problem with the app itself. */
  day: number;
  targets: ReportTarget[];
  visible: boolean;
  onClose: () => void;
  title?: string;
};

/**
 * User story 10: choose the sentence or question, describe the problem (max 500 characters).
 * Saved on the phone first, so it works offline; sent anonymously when a connection is back.
 * States: form (send disabled until both fields are set) · sending · sent · error.
 */
export function ReportSheet({ day, targets, visible, onClose, title = 'Report an error' }: Props) {
  const [path, setPath] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'form' | 'sending' | 'sent' | 'error'>('form');

  const close = () => {
    onClose();
    // Reset after the slide-out so the user does not see the form flash.
    setTimeout(() => {
      setPath(null);
      setMessage('');
      setState('form');
    }, 300);
  };

  const send = async () => {
    if (!path) return;
    setState('sending');
    try {
      const r = await useCases.reportError(day, path, message);
      setState(r.ok ? 'sent' : 'error');
    } catch {
      setState('error');
    }
  };

  if (state === 'sent') {
    return (
      <Sheet
        visible={visible}
        onClose={close}
        title="Thank you"
        footer={<PillButton label="Close" onPress={close} />}
      >
        <View style={styles.done}>
          <CircleCheck size={48} color={colors.ink} />
        </View>
        <AppText>
          Your report is saved. It is sent anonymously as soon as your phone is online. Thank you
          for helping keep Sourced correct.
        </AppText>
      </Sheet>
    );
  }

  const ready = path !== null && message.trim().length > 0;

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={title}
      footer={
        <>
          {state === 'error' ? (
            <AppText variant="uiStrong">Could not save your report. Please try again.</AppText>
          ) : null}
          <PillButton
            label="Send report"
            disabled={!ready}
            loading={state === 'sending'}
            onPress={send}
          />
        </>
      }
    >
      <AppText variant="h3">1. What is wrong?</AppText>
      <View accessibilityRole="radiogroup" style={styles.list}>
        {targets.map((t) => {
          const selected = t.path === path;
          return (
            <Pressable
              key={t.path}
              onPress={() => setPath(t.path)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`${t.label}: ${t.text}`}
              style={[styles.item, selected && styles.itemSelected]}
            >
              <View style={styles.flex}>
                <AppText variant="chip" color={selected ? colors.onBlack : colors.ink}>
                  {t.label}
                </AppText>
                <AppText
                  variant="caption"
                  numberOfLines={2}
                  color={selected ? colors.onBlack : colors.ink}
                >
                  {t.text}
                </AppText>
              </View>
              {selected ? <Check size={20} color={colors.onBlack} /> : null}
            </Pressable>
          );
        })}
      </View>
      <AppText variant="h3">2. Tell us more</AppText>
      <TextInput
        value={message}
        onChangeText={setMessage}
        maxLength={REPORT_MAX_CHARS}
        multiline
        placeholder="For example: the source says 1771, not 1772."
        placeholderTextColor={colors.inkMuted}
        accessibilityLabel="Describe the error"
        style={styles.input}
      />
      <AppText variant="caption" muted style={styles.counter}>
        {message.length}/{REPORT_MAX_CHARS} · anonymous, no account needed
      </AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 56,
    padding: space.ms,
    borderRadius: radius.tile,
    backgroundColor: colors.bg,
  },
  itemSelected: { backgroundColor: colors.black },
  flex: { flex: 1, gap: 2 },
  input: {
    ...type.body,
    fontFamily: fonts.regular,
    color: colors.ink,
    minHeight: 120,
    textAlignVertical: 'top',
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    padding: space.md,
  },
  counter: { textAlign: 'right' },
  done: { alignItems: 'center', paddingVertical: space.md },
});
