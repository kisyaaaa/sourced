import * as WebBrowser from 'expo-web-browser';
import { ExternalLink } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { TIER_LABELS, sourceNumber } from '@/domain/topic';
import type { Claim, Source, Topic } from '@/domain/types';
import { AppText } from '@/ui/components/AppText';
import { PillButton } from '@/ui/components/PillButton';
import { Sheet } from '@/ui/components/Sheet';
import { colors, radius, space } from '@/ui/theme';

export type SheetFocus = { claim: Claim; sourceId: string } | { claim: null; sourceId: null };

type Props = { topic: Topic; focus: SheetFocus | null; onClose: () => void };

const TIER_BG: Record<Source['tier'], string> = {
  A: colors.lavender,
  B: colors.mint,
  C: colors.butter,
};

/** The tapped sentence with its supporting quotes, then every source of the topic. */
export function SourceSheet({ topic, focus, onClose }: Props) {
  const claim = focus?.claim ?? null;
  const cited = claim
    ? [...new Set(claim.citations.map((c) => c.source))].sort((a, b) =>
        a === focus?.sourceId ? -1 : b === focus?.sourceId ? 1 : 0,
      )
    : [];

  return (
    <Sheet
      visible={focus !== null}
      onClose={onClose}
      title={claim ? 'Where this comes from' : 'Sources'}
    >
      {claim ? (
        <>
          <View style={styles.sentence}>
            <AppText variant="body">{claim.text}</AppText>
          </View>
          {cited.map((id) => {
            const source = topic.sources.find((s) => s.id === id);
            if (!source) return null;
            const quotes = claim.citations.filter((c) => c.source === id).map((c) => c.quote);
            return (
              <SourceItem
                key={id}
                number={sourceNumber(topic, id)}
                source={source}
                quotes={quotes}
                highlighted={id === focus?.sourceId}
              />
            );
          })}
          <AppText variant="h3" style={styles.allTitle}>
            All sources of this topic
          </AppText>
        </>
      ) : null}
      {topic.sources.map((source, i) => (
        <SourceItem key={source.id} number={i + 1} source={source} quotes={[]} />
      ))}
    </Sheet>
  );
}

function SourceItem({
  number,
  source,
  quotes,
  highlighted,
}: {
  number: number;
  source: Source;
  quotes: string[];
  highlighted?: boolean;
}) {
  return (
    <View style={[styles.item, highlighted && styles.itemHighlighted]}>
      <View style={styles.itemHead}>
        <View style={styles.badge}>
          <AppText variant="chip" color={colors.onBlack}>
            {number}
          </AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="uiStrong">{source.title}</AppText>
          <AppText variant="caption" muted>
            {source.publisher}
          </AppText>
        </View>
      </View>
      <View style={[styles.tier, { backgroundColor: TIER_BG[source.tier] }]}>
        <AppText variant="chip">
          Tier {source.tier} · {TIER_LABELS[source.tier]}
          {source.language === 'fr' ? ' · in French' : ''}
        </AppText>
      </View>
      {quotes.map((q, i) => (
        <AppText key={i} variant="body" style={styles.quote}>
          “{q}”
        </AppText>
      ))}
      <PillButton
        label="Open source"
        icon={ExternalLink}
        variant="secondary"
        onPress={() => WebBrowser.openBrowserAsync(source.url)}
        accessibilityHint={`Opens ${source.publisher} in the browser`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sentence: { backgroundColor: colors.butter, borderRadius: radius.tile, padding: space.md },
  allTitle: { marginTop: space.sm },
  item: {
    backgroundColor: colors.bg,
    borderRadius: radius.tile,
    padding: space.md,
    gap: space.ms,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  itemHighlighted: { borderColor: colors.black },
  itemHead: { flexDirection: 'row', gap: space.ms, alignItems: 'flex-start' },
  badge: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  tier: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: space.ms,
    paddingVertical: space.xs,
  },
  quote: { fontStyle: 'italic' },
});
