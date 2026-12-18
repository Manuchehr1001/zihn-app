import { Gelasio_700Bold_Italic } from '@expo-google-fonts/gelasio';
import { JetBrainsMono_500Medium, JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';
import { Onest_400Regular, Onest_500Medium, Onest_600SemiBold, Onest_700Bold, Onest_800ExtraBold, Onest_900Black } from '@expo-google-fonts/onest';
import { Unbounded_600SemiBold, Unbounded_700Bold, Unbounded_800ExtraBold } from '@expo-google-fonts/unbounded';
import { useFonts } from 'expo-font';
import { DarkTheme, ThemeProvider } from 'expo-router';
import Stack from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppProvider, useApp } from '@/lib/app';
import { C, setHeadFonts } from '@/ui/theme';

SplashScreen.preventAutoHideAsync();

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, primary: C.lime, text: C.ink, border: C.line } };

function Root() {
  const { ready, lang } = useApp();
  setHeadFonts(lang);
  const [fonts] = useFonts({
    Gelasio_700Bold_Italic, JetBrainsMono_700Bold, Onest_400Regular, Onest_500Medium, Onest_600SemiBold, Onest_700Bold, Onest_800ExtraBold, Onest_900Black,
    Unbounded_600SemiBold, Unbounded_700Bold, Unbounded_800ExtraBold, JetBrainsMono_500Medium,
  });
  const ok = ready && fonts;
  useEffect(() => { if (ok) SplashScreen.hideAsync(); }, [ok]);
  if (!ok) return null;
  return (
    <Stack key={lang} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'fade_from_bottom' }} />
  );
}

export default function Layout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <AppProvider>
          <StatusBar style="light" />
          <Root />
        </AppProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
