// Вход по логину и паролю системы центра.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TG_BOT, WA } from '@/lib/api';
import { useApp, type UiRole } from '@/lib/app';
import { BackBar, Btn, Glow, H1, inputStyle, Mute, Serif } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function Login() {
  const { role: r } = useLocalSearchParams<{ role: UiRole }>();
  const role: UiRole = r === 'parent' || r === 'teacher' || r === 'staff' ? r : 'student';
  const { t, login } = useApp();
  const ins = useSafeAreaInsets();
  const [lg, setLg] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const roleName = t(role === 'parent' ? 'iParent' : role === 'teacher' ? 'iTeacher' : role === 'staff' ? 'iStaff' : 'iStudent');

  const submit = async () => {
    if (!lg.trim() || !pw) { setErr(t('badLogin')); return; }
    setBusy(true); setErr('');
    const res = await login(role, lg, pw);
    setBusy(false);
    if (res === 'ok') router.replace('/home');
    else setErr(res === 'role' ? t('wrongRole', { r: roleName }) : res === 'offline' ? t('offline') : t('badLogin'));
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 22, paddingTop: ins.top + 8, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Glow size={380} style={{ top: -120, right: -160 }} opacity={0.2} />
        <BackBar onBack={() => router.back()} />
        <H1 style={{ marginTop: 8 }}>{t('loginH')} <Serif style={{ fontSize: 32 }}>Zihn</Serif></H1>
        <Text style={{ fontFamily: F.semi, color: C.lime, fontSize: 15 }}>{roleName}</Text>
        <Mute>{t('loginSub')}</Mute>
        <View style={{ gap: 6, marginTop: 6 }}>
          <Mute style={{ fontSize: 13 }}>{t('login')}</Mute>
          <TextInput value={lg} onChangeText={setLg} autoCapitalize="none" autoCorrect={false} autoComplete="username"
            placeholder="Z0001" placeholderTextColor={C.dim} style={inputStyle} accessibilityLabel={t('login')} />
        </View>
        <View style={{ gap: 6 }}>
          <Mute style={{ fontSize: 13 }}>{t('password')}</Mute>
          <TextInput value={pw} onChangeText={setPw} secureTextEntry autoComplete="password" onSubmitEditing={submit}
            placeholderTextColor={C.dim} style={inputStyle} accessibilityLabel={t('password')} />
        </View>
        {err ? <Text style={{ color: C.coral, fontFamily: F.semi }}>{err}</Text> : null}
        <Btn title={t('signIn')} onPress={submit} busy={busy} style={{ marginTop: 6 }} />
        {role === 'student' ? <Btn kind="ghost" title={t('signUp')} onPress={() => router.replace('/signup')} /> : null}
        <Mute style={{ fontSize: 13, textAlign: 'center', marginTop: 8 }}>{t('noAccount')}</Mute>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn kind="line" title="Telegram" onPress={() => Linking.openURL(TG_BOT)} style={{ flex: 1 }} />
          <Btn kind="line" title="WhatsApp" onPress={() => Linking.openURL(WA)} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
