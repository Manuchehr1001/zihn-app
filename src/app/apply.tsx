// Заявка на курс или пробный урок. Уходит в систему (раздел «Заявки») и в Telegram-чат менеджеров.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sendLead } from '@/lib/api';
import { useApp } from '@/lib/app';
import { cname } from '@/lib/fmt';
import { Btn, Card, Chip, H1, Icon, inputStyle, Mute } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function Apply() {
  const { course, trial } = useLocalSearchParams<{ course?: string; trial?: string }>();
  const { t, lang, catalog, session } = useApp();
  const ins = useSafeAreaInsets();
  const courses = catalog?.courses || [];
  const [cid, setCid] = useState(course || String(courses[0]?.id || ''));
  const [name, setName] = useState(session?.ui === 'parent' ? '' : session?.name || '');
  const [phone, setPhone] = useState('+992 ');
  const [fmt, setFmt] = useState<'off' | 'on'>('off');
  const [who, setWho] = useState<'self' | 'child'>('self');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const isTrial = !!trial;
  const c: any = courses.find((x: any) => String(x.id) === cid);

  const submit = async () => {
    const digits = phone.replace(/\D/g, '');
    if (name.trim().length < 2) { setErr(t('needName')); return; }
    if (digits.length < 9) { setErr(t('needPhone')); return; }
    setBusy(true); setErr('');
    try {
      await sendLead({
        kind: 'course', name: name.trim(), phone: '+' + (digits.length === 9 ? '992' + digits : digits), course: c ? c.name : null,
        format: fmt === 'on' ? 'Онлайн' : 'Оффлайн', who: who === 'child' ? 'Ребёнок' : 'Сам', lang,
        note: [isTrial ? '🎁 Пробный урок' : '', note.trim(), 'Приложение'].filter(Boolean).join(' · '),
        data: { source: 'app', trial: isTrial },
      });
      setDone(true);
    } catch {
      setErr(t('sendFail'));
    } finally { setBusy(false); }
  };

  if (done) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, padding: 24, paddingTop: ins.top + 80, alignItems: 'center', gap: 14 }}>
        <View style={{ width: 84, height: 84, borderRadius: 99, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="check" color={C.bg} size={44} width={3} />
        </View>
        <H1 style={{ textAlign: 'center', fontSize: 24 }}>{isTrial ? t('sentTrialH') : t('sentH')}</H1>
        <Mute style={{ textAlign: 'center' }}>{t('sentP')}</Mute>
        <Btn title={t('back')} onPress={() => router.back()} style={{ alignSelf: 'stretch', marginTop: 10 }} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: ins.top + 10, paddingBottom: ins.bottom + 30, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Chip title={`← ${t('back')}`} onPress={() => router.back()} />
        <H1 style={{ fontSize: 26 }}>{isTrial ? t('formTrialH') : t('formH')}</H1>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {courses.map((x: any) => <Chip key={x.id} title={cname(lang, x)} on={String(x.id) === cid} onPress={() => setCid(String(x.id))} />)}
        </View>
        <Card style={{ gap: 12 }}>
          <View style={{ gap: 6 }}><Mute style={{ fontSize: 13 }}>{t('yourName')}</Mute>
            <TextInput value={name} onChangeText={setName} autoComplete="name" style={inputStyle} accessibilityLabel={t('yourName')} /></View>
          <View style={{ gap: 6 }}><Mute style={{ fontSize: 13 }}>{t('yourPhone')}</Mute>
            <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" style={inputStyle} accessibilityLabel={t('yourPhone')} /></View>
          <View style={{ gap: 6 }}><Mute style={{ fontSize: 13 }}>{t('format')}</Mute>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip title={t('fmtOff')} on={fmt === 'off'} onPress={() => setFmt('off')} />
              <Chip title={t('fmtOn')} on={fmt === 'on'} onPress={() => setFmt('on')} />
            </View></View>
          <View style={{ gap: 6 }}><Mute style={{ fontSize: 13 }}>{t('whoStudies')}</Mute>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip title={t('me')} on={who === 'self'} onPress={() => setWho('self')} />
              <Chip title={t('child')} on={who === 'child'} onPress={() => setWho('child')} />
            </View></View>
          <View style={{ gap: 6 }}><Mute style={{ fontSize: 13 }}>{t('note')}</Mute>
            <TextInput value={note} onChangeText={setNote} multiline style={[inputStyle, { minHeight: 80, paddingTop: 14, textAlignVertical: 'top' }]} accessibilityLabel={t('note')} /></View>
        </Card>
        {err ? <Text style={{ color: C.coral, fontFamily: F.semi }}>{err}</Text> : null}
        <Btn title={t('send')} onPress={submit} busy={busy} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
