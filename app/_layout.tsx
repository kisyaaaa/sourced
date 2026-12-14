import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_500Medium_Italic,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useCases } from '@/services';
import { OfflineBanner } from '@/ui/components/OfflineBanner';
import { colors } from '@/ui/theme';

SplashScreen.preventAutoHideAsync();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.black,
    background: colors.bg,
    card: colors.paper,
    text: colors.ink,
    border: colors.line,
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_500Medium_Italic,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const [ready, setReady] = useState(false);

  // Start-up (demo date shift, day 1 on the first launch) before the first screen reads the clock.
  useEffect(() => {
    useCases
      .init()
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if ((fontsLoaded || fontError) && ready) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError, ready]);

  // Daily reminder tapped (cold start or while running) → today's topic.
  useEffect(() => {
    if (!ready) return;
    // Small delay on a cold start: let the first redirect (index → Today) happen before pushing.
    return useCases.onReminderTap((day) =>
      setTimeout(
        () => router.push({ pathname: '/topic/[day]', params: { day: String(day) } }),
        400,
      ),
    );
  }, [ready]);

  // If fonts fail, continue with system fonts rather than blocking the app.
  if ((!fontsLoaded && !fontError) || !ready) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider value={navTheme}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="topic/[day]" />
          <Stack.Screen name="quiz/[day]" options={{ gestureEnabled: false }} />
          <Stack.Screen name="assistant" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="companion" />
          <Stack.Screen name="dev/gallery" />
        </Stack>
        <OfflineBanner />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
