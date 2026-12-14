import * as Haptics from 'expo-haptics';
import { Redirect, router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  BookOpen,
  ChevronsRight,
  ExternalLink,
  MessageSquareText,
  RotateCcw,
  Sparkles,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { lastReply, spokenPublisher, type AssistantPhase } from '@/domain/assistant';
import type { AssistantSettings } from '@/domain/ports';
import { useCases } from '@/services';
import { COMPANIONS } from '@/ui/companions';
import { AppText } from '@/ui/components/AppText';
import { Chip } from '@/ui/components/Chip';
import { CompanionAvatar, type AvatarState } from '@/ui/components/CompanionAvatar';
import { ErrorState } from '@/ui/components/ErrorState';
import { IconCircle } from '@/ui/components/IconCircle';
import { Sheet } from '@/ui/components/Sheet';
import { Skeleton } from '@/ui/components/Skeleton';
import { useFocusAsync } from '@/ui/hooks/useFocusAsync';
import { useAssistant } from '@/ui/hooks/useAssistant';
import { colors, radius, size, space, type as typeScale } from '@/ui/theme';

const loadSettings = () => useCases.getAssistantSettings();

/** SCR-10 — assistant mode: one companion, a few big questions, one very large Stop button. */
export function AssistantScreen() {
  const settings = useFocusAsync(loadSettings);

  if (settings.status === 'loading') {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.loading}>
          <Skeleton height={220} width={220} rounded={radius.pill} color={colors.lavender} />
        </View>
      </SafeAreaView>
    );
  }
  if (settings.status === 'error') {
    return (
      <SafeAreaView style={styles.root}>
        <ErrorState message="Assistant mode could not start." onRetry={settings.reload} />
      </SafeAreaView>
    );
  }
  // First use: choose a companion and a voice (SCR-11).
  if (!settings.data.chosen) {
    return <Redirect href={{ pathname: '/companion', params: { first: '1' } }} />;
  }
  return <Conversation settings={settings.data} />;
}

const STATUS: Record<AssistantPhase, { title: string; hint: string }> = {
  idle: { title: 'Ready', hint: 'Tap Start. Your companion greets you, then you pick a question.' },
  listening: { title: 'Your turn', hint: 'Tap a question below.' },
  thinking: { title: 'Thinking…', hint: 'Finding a verified answer.' },
  speaking: { title: 'Speaking…', hint: 'Tap Stop at any time.' },
  error: { title: 'Something went wrong', hint: 'Tap a question to try again.' },
};

const AVATAR_STATE: Record<AssistantPhase, AvatarState> = {
  idle: 'idle',
  listening: 'listening',
  thinking: 'thinking',
  speaking: 'speaking',
  error: 'idle',
};

function Conversation({ settings }: { settings: AssistantSettings }) {
  const { state, start, stop, repeat, ask, canRepeat } = useAssistant(settings);
  const [transcript, setTranscript] = useState(false);
  const companion = COMPANIONS[settings.avatar];
  const paused = state.phase === 'idle' && state.turns.length > 0;
  const status = paused
    ? { title: 'Paused', hint: 'Tap Start again, or pick a question.' }
    : STATUS[state.phase];
  const last = lastReply(state);
  const lastSource = last?.sources?.[0];
  const active = state.phase !== 'idle';
  const busy = state.phase === 'thinking';

  const tap = (action: () => void) => () => {
    Haptics.selectionAsync().catch(() => undefined);
    action();
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Chip label="Reading mode" icon={BookOpen} onPress={() => router.back()} />
        <View style={styles.flex} />
        <IconCircle
          icon={MessageSquareText}
          label="Show the transcript"
          onPress={() => setTranscript(true)}
          disabled={state.turns.length === 0}
        />
        <IconCircle
          icon={UserRound}
          label="Change companion and voice"
          onPress={() => {
            stop();
            router.push('/companion');
          }}
        />
      </View>

      <View style={styles.stage}>
        <CompanionAvatar avatar={settings.avatar} state={AVATAR_STATE[state.phase]} size={168} />
        <View style={styles.status} accessibilityLiveRegion="polite">
          <AppText variant="h2" accessibilityRole="header" style={styles.center}>
            {status.title}
          </AppText>
          <AppText variant="caption" muted style={styles.center}>
            {state.phase === 'error' && state.error ? `${state.error} ` : ''}
            {status.hint}
          </AppText>
          {lastSource ? (
            <AppText variant="caption" muted style={styles.center}>
              Last answer · Source: {spokenPublisher(lastSource.publisher)}
            </AppText>
          ) : null}
        </View>
      </View>

      <View style={styles.grid}>
        <View style={styles.row}>
          <Ask
            icon={Sparkles}
            label="Something fun"
            background={colors.butter}
            disabled={busy}
            onPress={tap(() => ask('Something fun'))}
          />
          <Ask
            icon={ChevronsRight}
            label="Tell me more"
            background={colors.mint}
            disabled={busy}
            onPress={tap(() => ask('Tell me more'))}
          />
        </View>
        <View style={styles.row}>
          <Ask
            icon={BookOpen}
            label="Where's it from?"
            background={colors.lavender}
            disabled={busy}
            onPress={tap(() => ask('Where is that from?'))}
          />
          <Ask
            icon={RotateCcw}
            label="Repeat"
            background={colors.peach}
            disabled={busy || !canRepeat}
            onPress={tap(repeat)}
          />
        </View>
      </View>

      <Pressable
        onPress={tap(active ? stop : start)}
        accessibilityRole="button"
        accessibilityLabel={active ? 'Stop' : `Start talking with ${companion.name}`}
        android_ripple={{ color: colors.rippleOnBlack }}
        style={({ pressed }) => [styles.big, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
      >
        <AppText style={styles.bigLabel} color={colors.onBlack}>
          {active ? 'Stop' : state.turns.length > 0 ? 'Start again' : 'Start'}
        </AppText>
      </Pressable>

      <Sheet visible={transcript} onClose={() => setTranscript(false)} title="Transcript">
        <AppText variant="caption" muted>
          Read it only when you are parked. Answers come from the verified topics.
        </AppText>
        {state.turns.map((turn, i) => (
          <View key={i} style={styles.turn}>
            <AppText variant="chip" muted>
              {turn.role === 'user' ? 'You' : companion.name}
            </AppText>
            <AppText>{turn.text}</AppText>
            {(turn.sources ?? []).map((s) => (
              <Pressable
                key={s.url}
                onPress={() => WebBrowser.openBrowserAsync(s.url)}
                accessibilityRole="link"
                accessibilityLabel={`Open source: ${s.publisher}, ${s.title}`}
                style={styles.source}
              >
                <ExternalLink size={size.iconSmall} color={colors.lavenderDeep} />
                <AppText variant="caption" color={colors.lavenderDeep} style={styles.flex}>
                  {spokenPublisher(s.publisher)} — {s.title}
                </AppText>
              </Pressable>
            ))}
          </View>
        ))}
      </Sheet>
    </SafeAreaView>
  );
}

function Ask({
  icon: Icon,
  label,
  background,
  disabled,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  background: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      android_ripple={{ color: colors.rippleOnLight }}
      style={({ pressed }) => [
        styles.ask,
        { backgroundColor: background, opacity: disabled ? 0.4 : 1 },
        { transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
    >
      <Icon size={size.icon} color={colors.ink} />
      <AppText variant="uiStrong" style={styles.flex}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.screen,
    paddingTop: space.md,
  },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm },
  status: { gap: space.xs, paddingHorizontal: space.xl, alignItems: 'center' },
  grid: { gap: space.ms, paddingHorizontal: space.screen },
  row: { flexDirection: 'row', gap: space.ms },
  ask: {
    flex: 1,
    minHeight: 64,
    borderRadius: radius.tile,
    paddingHorizontal: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    overflow: 'hidden',
  },
  big: {
    marginHorizontal: space.screen,
    marginTop: space.md,
    marginBottom: space.md,
    minHeight: 128,
    borderRadius: radius.card,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bigLabel: { ...typeScale.display },
  turn: { gap: space.xs, paddingVertical: space.sm },
  source: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: size.minTarget,
  },
});
