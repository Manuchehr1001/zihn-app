// Новая заявка с телефона (например, на мероприятии или на улице): имя, телефон, курс, откуда, комментарий.
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/lib/app';
import { cname } from '@/lib/fmt';
import type { Key } from '@/lib/i18n';
import { nid, todayTJ, type Lead } from '@/lib/model';
import { can, SRC } from '@/lib/staff';
import { Field } from '../signup';
import { BackBar, Btn, Chip, inputStyle, Note } from '@/ui/kit';
import { C } from '@/ui/theme';

export default function NewLead() {
  const { db, t, lang, push, session } = useApp();
  const ins = useSafeAreaInsets();
  const [f, setF] = useState({ name: '', phone: '+992 ', course: null as number | null, src: 'event', note: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);
  const set = (k: keyof typeof f) => (v: any) => { setF((x) => ({ ...x, [k]: v })); setOk(false); };

  const save = async () => {
    if (f.name.trim().length < 2 || f.phone.replace(/\D/g, '').length < 9) { setErr(t('ldNeed')); return; }
    setBusy(true); setErr('');
    const l: Lead = { id: nid(), name: f.name.trim(), phone: f.phone.trim(), courseId: f.course, branchId: db.branches[0]?.id, source: f.src, status: 'new', date: todayTJ(), note: f.note.trim() };
    try { await push([{ coll: 'leads', id: String(l.id), data: l }]); setOk(true); setF({ name: '', phone: '+992 ', course: f.course, src: f.src, note: '' }); }
    catch { setErr(t('sendFail')); }
    setBusy(false);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: ins.top + 8, paddingBottom: ins.bottom + 40, gap: 14, maxWidth: 620, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <BackBar title={t('aAddLead')} onBack={() => router.back()} />
        {!can(session?.role, 'leads') ? <Note text={t('noRight')} /> : (
          <>
            <Field label={t('ldName')}><TextInput value={f.name} onChangeText={set('name')} style={inputStyle} accessibilityLabel={t('ldName')} /></Field>
            <Field label={t('ldPhone')}><TextInput value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" style={inputStyle} accessibilityLabel={t('ldPhone')} /></Field>
            {err ? <Note text={err} color={C.coral} /> : null}
            {ok ? <Note text={'✓ ' + t('ldSaved')} /> : null}
            <Btn title={t('ldSave')} onPress={save} busy={busy} />
            <Field label={t('ldCourse')}>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <Chip title={t('ldNoCourse')} on={f.course == null} onPress={() => set('course')(null)} />
                {db.courses.map((c) => <Chip key={c.id} title={cname(lang, c)} on={f.course === c.id} onPress={() => set('course')(c.id)} />)}
              </View>
            </Field>
            <Field label={t('nsSource')}>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {SRC.map((x) => <Chip key={x} title={t(('src_' + x) as Key)} on={f.src === x} onPress={() => set('src')(x)} />)}
              </View>
            </Field>
            <Field label={t('ldNote')}><TextInput value={f.note} onChangeText={set('note')} multiline style={[inputStyle, { minHeight: 80, paddingTop: 14 }]} accessibilityLabel={t('ldNote')} /></Field>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
