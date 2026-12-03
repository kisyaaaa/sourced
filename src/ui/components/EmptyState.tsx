import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/components/AppText';
import { PillButton } from '@/ui/components/PillButton';
import { colors, radius, size, space } from '@/ui/theme';

type Props = {
  icon: LucideIcon;
  title: string;
  message?: string;
  action?: { label: string; onPress: () => void };
};

export function EmptyState({ icon: Icon, title, message, action }: Props) {
  return (
    <View style={styles.root}>
      <View
        style={styles.textBlock}
        accessible
        accessibilityLabel={message ? `${title}. ${message}` : title}
      >
        <View style={styles.iconWrap}>
          <Icon size={size.icon * 1.5} color={colors.ink} />
        </View>
        <AppText variant="h2" style={styles.center}>
          {title}
        </AppText>
        {message ? (
          <AppText muted style={styles.center}>
            {message}
          </AppText>
        ) : null}
      </View>
      {action ? <PillButton label={action.label} onPress={action.onPress} arrow /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.lg, paddingVertical: space.xxl, paddingHorizontal: space.md },
  textBlock: { alignItems: 'center', gap: space.sm },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.butter,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  center: { textAlign: 'center' },
});
