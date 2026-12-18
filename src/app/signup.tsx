// Самостоятельная регистрация студента: карточка сразу появляется в системе центра («Студенты»),
// логин — ID студента (Z0001…), пароль придумывает сам студент.
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/lib/app';
import { BackBar, Btn, Card, Glow, H1, inputStyle, Mute, Rise, Serif } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <View style={{ gap: 6 }}><Mute style={{ fontSize: 13 }}>{label}</Mute>{children}</View>;
}

export default function Signup() {
  const { t, signup } = useApp();
  const ins = useSafeAreaInsets();
  const [f, setF] = useState({ first: '', last: '', phone: '+992 ', birth: '', pass: '', pass2: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const submit = async () => {
    const digits = f.phone.replace(/\D/g, '');
    if (f.first.trim().length < 2) { setErr(t('needName')); return; }
    if (digits.length < 9) { setErr(t('needPhone')); return; }
    if (f.pass.length < 6) { setErr(t('passShort')); return; }
    if (f.pass !== f.pass2) { setErr(t('passDiff')); return; }
    setBusy(true); setErr('');
    const r = await signup({ first: f.first.trim(), last: f.last.trim(), phone: f.phone, pass: f.pass, birth: /^\d{4}-\d{2}-\d{2}$/.test(f.birth) ? f.birth : undefined });
    setBusy(false);
    if (r.ok) setDone(r.login || '');
    else setErr(r.exists ? t('suExists') : r.busy ? t('suBusy') : r.offline ? t('offline') : t('sendFail'));
  };

  if (done) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, padding: 24, paddingTop: ins.top + 60, alignItems: 'center' }}>
        <Glow size={420} style={{ top: 0 }} opacity={0.3} />
        <Rise><H1 style={{ textAlign: 'center' }}>{t('suDoneH')}</H1></Rise>
        <Rise delay={120}>
          <Card style={{ marginTop: 22, alignItems: 'center', gap: 6, minWidth: 260 }}>
            <Mute>{t('yourLogin')}</Mute>
            <Text style={{ fontFamily: F.mono, fontSize: 34, color: C.lime, letterSpacing: 2 }}>{done}</Text>
          </Card>
        </Rise>
        <Rise delay={220}><Mute style={{ marginTop: 16, textAlign: 'center', maxWidth: 360 }}>{t('suDoneP', { l: done })}</Mute></Rise>
        <Btn title={`${t('start')}  →`} onPress={() => router.replace('/home')} style={{ marginTop: 26, minWidth: 220 }} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 22, paddingTop: ins.top + 8, paddingBottom: ins.bottom + 40, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Glow size={380} style={{ top: -120, right: -160 }} opacity={0.2} />
        <BackBar onBack={() => router.back()} />
        <H1>{t('suH').split(' ')[0]} <Serif style={{ fontSize: 32 }}>Zihn</Serif></H1>
        <Mute>{t('suP')}</Mute>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label={t('first')}><TextInput value={f.first} onChangeText={set('first')} autoComplete="given-name" style={inputStyle} accessibilityLabel={t('first')} /></Field></View>
          <View style={{ flex: 1 }}><Field label={t('last')}><TextInput value={f.last} onChangeText={set('last')} autoComplete="family-name" style={inputStyle} accessibilityLabel={t('last')} /></Field></View>
        </View>
        <Field label={t('yourPhone')}><TextInput value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" style={inputStyle} accessibilityLabel={t('yourPhone')} /></Field>
        <Field label={t('birth')}><TextInput value={f.birth} onChangeText={set('birth')} placeholder={t('birthPh')} placeholderTextColor={C.dim} keyboardType="numbers-and-punctuation" style={inputStyle} accessibilityLabel={t('birth')} /></Field>
        <Field label={t('passNew')}><TextInput value={f.pass} onChangeText={set('pass')} secureTextEntry autoComplete="new-password" style={inputStyle} accessibilityLabel={t('passNew')} /></Field>
        <Field label={t('pass2')}><TextInput value={f.pass2} onChangeText={set('pass2')} secureTextEntry autoComplete="new-password" onSubmitEditing={submit} style={inputStyle} accessibilityLabel={t('pass2')} /></Field>
        {err ? <Text style={{ color: C.coral, fontFamily: F.semi }}>{err}</Text> : null}
        <Btn title={t('suBtn')} onPress={submit} busy={busy} style={{ marginTop: 4 }} />
        <Btn kind="line" title={t('haveAcc')} onPress={() => router.replace({ pathname: '/login', params: { role: 'student' } })} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
