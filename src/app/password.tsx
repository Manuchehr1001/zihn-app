// Смена пароля — для всех (студент, родитель, учитель, руководство): как в системе, вход тот же.
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/lib/app';
import { Field } from './signup';
import { BackBar, Btn, Glow, H2, inputStyle, Mute, Note } from '@/ui/kit';
import { C } from '@/ui/theme';

export default function Password() {
  const { t, changePass, session } = useApp();
  const ins = useSafeAreaInsets();
  const [f, setF] = useState({ old: '', a: '', b: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const save = async () => {
    if (f.a !== f.b) { setMsg({ ok: false, text: t('pwDiff') }); return; }
    if (f.a.length < 6 || !/\d/.test(f.a) || !/[^\d\s]/.test(f.a)) { setMsg({ ok: false, text: t('pwWeak') }); return; }
    setBusy(true); setMsg(null);
    const r = await changePass(f.old, f.a);
    setBusy(false);
    if (r === 'ok') { setMsg({ ok: true, text: t('pwOk') }); setF({ old: '', a: '', b: '' }); }
    else setMsg({ ok: false, text: t(r === 'wrong' ? 'pwWrong' : r === 'weak' ? 'pwWeak' : r === 'same' ? 'pwSame' : 'pwFail') });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: ins.top + 8, paddingBottom: ins.bottom + 40, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Glow size={360} style={{ top: -140, right: -160 }} opacity={0.18} />
        <BackBar onBack={() => router.back()} />
        <H2>{t('pwH')}</H2>
        <Mute>{session?.name}</Mute>
        <Field label={t('pwOld')}><TextInput value={f.old} onChangeText={set('old')} secureTextEntry autoComplete="current-password" style={inputStyle} accessibilityLabel={t('pwOld')} /></Field>
        <Field label={t('pwNew')}><TextInput value={f.a} onChangeText={set('a')} secureTextEntry autoComplete="new-password" style={inputStyle} accessibilityLabel={t('pwNew')} /></Field>
        <Field label={t('pwNew2')}><TextInput value={f.b} onChangeText={set('b')} secureTextEntry autoComplete="new-password" onSubmitEditing={save} style={inputStyle} accessibilityLabel={t('pwNew2')} /></Field>
        <Mute style={{ fontSize: 13 }}>{t('pwRule')}</Mute>
        {msg ? <Note text={msg.text} color={msg.ok ? C.mint : C.coral} /> : null}
        <Btn icon="key" title={t('pwSave')} onPress={save} busy={busy} disabled={!f.old || !f.a} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
