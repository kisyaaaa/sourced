import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Check, Play } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { VoiceOption } from '@/domain/assistant';
import { AVATARS, type AssistantSettings, type AvatarId } from '@/domain/ports';
import { useCases } from '@/services';
import { COMPANIONS } from '@/ui/companions';
import { AppText } from '@/ui/components/AppText';
import { CompanionAvatar } from '@/ui/components/CompanionAvatar';
import { ErrorState } from '@/ui/components/ErrorState';
import { IconCircle } from '@/ui/components/IconCircle';
import { PillButton } from '@/ui/components/PillButton';
import { Screen } from '@/ui/components/Screen';
import { Skeleton } from '@/ui/components/Skeleton';
import { useAsync } from '@/ui/hooks/useAsync';
import { colors, elevation, radius, size, space } from '@/ui/theme';

type Loaded = { settings: AssistantSettings; voices: VoiceOption[] };

const load = async (): Promise<Loaded> => {
  const [settings, voices] = await Promise.all([
    useCases.getAssistantSettings(),
    useCases.listVoices(),
  ]);
  return { settings, voices };
};

/** SCR-11 — choose a companion and a voice. Shown before the first use; reopened from Settings. */
export function CompanionScreen({ first }: { first: boolean }) {
  const data = useAsync(load, 'companion');
  if (data.status === 'loading') {
    return (
      <Screen withBottomBar={false}>
        <Skeleton height={36} width={260} />
        <Skeleton height={320} rounded={radius.card} />
      </Screen>
    );
  }
  if (data.status === 'error') {
    return (
      <Screen withBottomBar={false}>
        <ErrorState message="Your companions could not be loaded." onRetry={data.retry} />
      </Screen>
    );
  }
  return <Picker first={first} initial={data.data} />;
}

const LANGUAGE: Record<string, string> = {
  'en-us': 'English (US)',
  'en-gb': 'English (UK)',
  'en-au': 'English (Australia)',
  'en-in': 'English (India)',
  'en-ie': 'English (Ireland)',
  'en-za': 'English (South Africa)',
};

const languageLabel = (code: string) =>
  LANGUAGE[code.toLowerCase().replace('_', '-')] ?? `English (${code})`;

function Picker({ first, initial }: { first: boolean; initial: Loaded }) {
  const [avatar, setAvatar] = useState<AvatarId>(initial.settings.avatar);
  const [voice, setVoice] = useState<string | null>(
    initial.voices.some((v) => v.id === initial.settings.voice) ? initial.settings.voice : null,
  );
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const name = COMPANIONS[avatar].name;

  const sample = (id: string | null) => {
    useCases.stopSpeaking();
    useCases
      .speak(`Hi, I'm ${name}. Every fact I tell you comes with its source.`, id)
      .catch(() => undefined);
  };

  const save = async () => {
    setSaving(true);
    setFailed(false);
    try {
      useCases.stopSpeaking();
      await useCases.saveAssistantSettings({ avatar, voice });
      if (first) router.replace('/assistant');
      else router.back();
    } catch {
      setFailed(true);
      setSaving(false);
    }
  };

  const voices: { id: string | null; title: string; sub: string }[] = [
    { id: null, title: 'Phone default', sub: 'The English voice set on this phone' },
    ...initial.voices.map((v, i) => ({
      id: v.id,
      title: `Voice ${i + 1} · ${languageLabel(v.language)}`,
      sub: v.name,
    })),
  ];

  return (
    <Screen withBottomBar={false} edges={['top', 'bottom']}>
      <AppText variant="h1" accessibilityRole="header">
        Choose your companion
      </AppText>
      <AppText muted>
        Your companion talks with you in assistant mode, for when you can&apos;t look at the screen.
      </AppText>

      <View style={styles.grid} accessibilityRole="radiogroup">
        {[AVATARS.slice(0, 2), AVATARS.slice(2)].map((pair) => (
          <View key={pair.join()} style={styles.row}>
            {pair.map((id) => {
              const selected = id === avatar;
              return (
                <Pressable
                  key={id}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => undefined);
                    setAvatar(id);
                  }}
                  accessibilityRole="radio"
                  accessibilityLabel={COMPANIONS[id].name}
                  accessibilityState={{ checked: selected }}
                  style={({ pressed }) => [
                    styles.card,
                    elevation.paper,
                    selected && styles.cardSelected,
                    { transform: [{ scale: pressed ? 0.97 : 1 }] },
                  ]}
                >
                  <CompanionAvatar avatar={id} state={selected ? 'listening' : 'idle'} size={72} />
                  <AppText variant="uiStrong">{COMPANIONS[id].name}</AppText>
                  {selected ? (
                    <View style={styles.check}>
                      <Check size={16} color={colors.onBlack} />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <AppText variant="h3" accessibilityRole="header">
        Voice
      </AppText>
      <View style={styles.voices} accessibilityRole="radiogroup">
        {voices.map((v) => {
          const selected = v.id === voice;
          return (
            <View key={v.id ?? 'default'} style={[styles.voice, selected && styles.voiceSelected]}>
              <Pressable
                onPress={() => setVoice(v.id)}
                accessibilityRole="radio"
                accessibilityLabel={`${v.title}, ${v.sub}`}
                accessibilityState={{ checked: selected }}
                style={styles.voiceMain}
              >
                <View style={[styles.radio, selected && styles.radioOn]}>
                  {selected ? <View style={styles.radioDot} /> : null}
                </View>
                <View style={styles.flex}>
                  <AppText variant="uiStrong">{v.title}</AppText>
                  <AppText variant="caption" muted numberOfLines={1}>
                    {v.sub}
                  </AppText>
                </View>
              </Pressable>
              <IconCircle
                icon={Play}
                label={`Play a sample of ${v.title}`}
                onPress={() => sample(v.id)}
              />
            </View>
          );
        })}
      </View>
      <AppText variant="caption" muted>
        Voices come from your phone.{' '}
        {initial.voices.length === 0
          ? 'This phone did not list its voices, so the default voice is used. '
          : ''}
        You can change your companion later in Settings.
      </AppText>
      {failed ? (
        <AppText variant="caption" color={colors.pinkDeep}>
          Your choice could not be saved. Try again.
        </AppText>
      ) : null}
      <PillButton label={`Use ${name}`} arrow loading={saving} onPress={save} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grid: { gap: space.ms },
  row: { flexDirection: 'row', gap: space.ms },
  card: {
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
    paddingVertical: space.ms,
    borderRadius: radius.tile,
    backgroundColor: colors.paper,
    borderWidth: 2,
    borderColor: colors.paper,
  },
  cardSelected: { borderColor: colors.lavenderDeep },
  check: {
    position: 'absolute',
    top: space.sm,
    right: space.sm,
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voices: { gap: space.sm },
  voice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingRight: space.sm,
    borderRadius: radius.input,
    backgroundColor: colors.paper,
    borderWidth: 2,
    borderColor: colors.line,
  },
  voiceSelected: { borderColor: colors.lavenderDeep },
  voiceMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.ms,
    minHeight: size.minTarget + space.sm,
    paddingLeft: space.md,
    paddingVertical: space.sm,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.inkMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.lavenderDeep },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderDeep,
  },
});
