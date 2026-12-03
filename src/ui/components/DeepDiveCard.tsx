import * as WebBrowser from 'expo-web-browser';
import { ExternalLink } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import type { Topic } from '@/domain/types';
import { AppText } from '@/ui/components/AppText';
import { Card } from '@/ui/components/Card';
import { PillButton } from '@/ui/components/PillButton';
import { colors, size, space } from '@/ui/theme';

type Props = { deepDive: Topic['deepDive']; onOpen?: () => void };

/** "Go deeper": a butter card, opens the article or study in the in-app browser. */
export function DeepDiveCard({ deepDive, onOpen }: Props) {
  return (
    <Card background={colors.butter} large>
      <View style={styles.row}>
        <AppText variant="chip" style={styles.flex}>
          {deepDive.type === 'study' ? 'STUDY' : 'ARTICLE'} · {deepDive.publisher}
        </AppText>
        <ExternalLink size={size.iconSmall} color={colors.ink} />
      </View>
      <AppText variant="h3">{deepDive.title}</AppText>
      <AppText muted>{deepDive.whyRead}</AppText>
      <PillButton
        label={deepDive.type === 'study' ? 'Read the study' : 'Read the article'}
        arrow
        onPress={() => {
          onOpen?.();
          WebBrowser.openBrowserAsync(deepDive.url);
        }}
        accessibilityHint={`Opens ${deepDive.publisher} in the browser`}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
});
