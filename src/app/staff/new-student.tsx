// Новый студент с телефона (как в системе): ID Z0001 = логин, пароль создаётся сам, вход для родителя,
// запись в группу по обычной цене. Из заявки — имя, телефон и курс подставляются, заявка становится «Записан».
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SITE } from '@/lib/api';
import { useApp } from '@/lib/app';
import { cname, money } from '@/lib/fmt';
import type { Key } from '@/lib/i18n';
import { byId, courseOf, nid, todayTJ, type Enr, type Student, type SysUser } from '@/lib/model';
import { can, enrPrices, makePass, nextCode, openGroups, SRC, waLink } from '@/lib/staff';
import { Field } from '../signup';
import { B, BackBar, Btn, Card, Chip, H2, inputStyle, Label, Mute, Note, T, Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export function CredCard({ u, title }: { u: SysUser; title: string }) {
  const { t } = useApp();
  const msg = t('credMsg', { n: u.name, u: `${SITE}/app`, l: u.login || '', p: u.pass || '' });
  return (
    <Card style={{ gap: 6 }}>
      <Label>{title}</Label>
      <B style={{ fontSize: 16 }}>{u.name}</B>
      <View style={{ flexDirection: 'row', gap: 16, marginTop: 2 }}>
        <View><Mute style={{ fontSize: 12 }}>{t('scLogin')}</Mute><T style={{ fontFamily: F.mono, fontSize: 17 }}>{u.login}</T></View>
        <View><Mute style={{ fontSize: 12 }}>{t('scPass')}</Mute><T style={{ fontFamily: F.mono, fontSize: 17 }}>{u.pass || '••••••'}</T></View>
      </View>
      {u.pass ? <Btn small icon="chat" title={t('scSend')} onPress={() => Linking.openURL(waLink(u.phone, msg))} style={{ marginTop: 6 }} /> : null}
    </Card>
  );
}

export default function NewStudent() {
  const { lead: leadP } = useLocalSearchParams<{ lead?: string }>();
  const { db, t, lang, push, session } = useApp();
  const ins = useSafeAreaInsets();
  const lead = leadP ? db.leads.find((l) => String(l.id) === leadP) : undefined;
  const groups = openGroups(db);
  const [f, setF] = useState(() => {
    const [first, ...rest] = String(lead?.name || '').trim().split(/\s+/);
    const g = lead?.courseId ? groups.find((x) => x.courseId === lead.courseId) : undefined;
    return { first: first || '', last: rest.join(' '), phone: lead?.phone || '+992 ', pname: '', pphone: '+992 ', gid: g?.id ?? null as number | null,
      src: (lead?.source && (SRC as readonly string[]).includes(lead.source) ? lead.source : 'insta') as string };
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<{ st: Student; su: SysUser; pu?: SysUser } | null>(null);
  const set = (k: keyof typeof f) => (v: any) => setF((x) => ({ ...x, [k]: v }));

  const save = async () => {
    const phone = f.phone.trim(), digits = phone.replace(/\D/g, '');
    if (f.first.trim().length < 2 || f.last.trim().length < 2 || digits.length < 9) { setErr(t('nsNeed')); return; }
    if (!session) return;
    setBusy(true); setErr('');
    try {
      const code = await nextCode(db, session.token), base = nid(), g = f.gid ? byId(db.groups, f.gid) : undefined;
      const branchId = g?.branchId ?? db.branches[0]?.id;
      const pphone = f.pphone.replace(/\D/g, '').length >= 9 ? f.pphone.trim() : '';
      const st: Student = { id: base, first: f.first.trim(), last: f.last.trim(), phone, parentPhone: pphone, code, created: todayTJ(), branchId,
        ...({ patr: '', source: f.src } as any) };
      const su: SysUser = { id: base + 1, login: code, pass: makePass(), role: 'student', name: `${st.first} ${st.last}`, phone, studentId: st.id, branchId };
      st.userId = su.id;
      let pu: SysUser | undefined;
      if (f.pname.trim() || pphone) {
        pu = { id: base + 2, login: code + 'P', pass: makePass(), role: 'parent', name: f.pname.trim() || `${t('scParent')} ${st.first}`, phone: pphone, studentId: st.id, branchId };
        st.parentUserId = pu.id;
      }
      const rows: { coll: string; id: string; data: any }[] = [
        { coll: 'students', id: String(st.id), data: st }, { coll: 'users', id: String(su.id), data: su },
      ];
      if (pu) rows.push({ coll: 'users', id: String(pu.id), data: pu });
      if (g) {
        const e: Enr = { id: base + 3, studentId: st.id, groupId: g.id, date: todayTJ(), status: 'active', ...enrPrices(db, g.id) };
        rows.push({ coll: 'enr', id: String(e.id), data: e });
      }
      if (lead) rows.push({ coll: 'leads', id: String(lead.id), data: { ...lead, status: 'enrolled' } });
      await push(rows);
      setDone({ st, su, pu });
    } catch { setErr(t('sendFail')); }
    setBusy(false);
  };

  const wrap = (body: React.ReactNode) => (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: ins.top + 8, paddingBottom: ins.bottom + 40, gap: 14, maxWidth: 620, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <BackBar title={t('nsH')} onBack={() => router.back()} />
        {body}
      </ScrollView>
    </KeyboardAvoidingView>
  );
  if (!can(session?.role, 'students')) return wrap(<Note text={t('noRight')} />);
  if (done) return wrap(
    <>
      <Card accent={C.mint} style={{ gap: 4 }}><H2>✓ {t('nsDoneH')}</H2><Mute>{t('nsDoneP')}</Mute></Card>
      <CredCard u={done.su} title={t('scStudent')} />
      {done.pu ? <CredCard u={done.pu} title={t('scParent')} /> : null}
      <Btn title={t('nsOpen')} onPress={() => router.replace({ pathname: '/staff/student', params: { id: String(done.st.id) } })} />
      <Btn kind="ghost" title={t('aPay')} onPress={() => router.replace({ pathname: '/staff/pay', params: { sid: String(done.st.id) } })} />
    </>,
  );

  return wrap(
    <>
      {lead ? <Note text={`${t('nsFromLead')}: ${lead.name}${lead.phone ? ' · ' + lead.phone : ''}`} /> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label={t('first')}><TextInput value={f.first} onChangeText={set('first')} style={inputStyle} accessibilityLabel={t('first')} /></Field></View>
        <View style={{ flex: 1 }}><Field label={t('last')}><TextInput value={f.last} onChangeText={set('last')} style={inputStyle} accessibilityLabel={t('last')} /></Field></View>
      </View>
      <Field label={t('ldPhone')}><TextInput value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" style={inputStyle} accessibilityLabel={t('ldPhone')} /></Field>
      {/* кнопка — сразу под главными полями, чтобы не искать её внизу */}
      {err ? <Note text={err} color={C.coral} /> : null}
      <Btn title={t('nsSave')} onPress={save} busy={busy} />
      <Field label={t('nsGroup')}>
        <View style={{ gap: 8 }}>
          {groups.length ? groups.map((g) => {
            const c = courseOf(db, g), on = f.gid === g.id;
            return (
              <Tap key={g.id} onPress={() => set('gid')(on ? null : g.id)} label={g.name}
                style={{ padding: 14, borderRadius: 18, borderWidth: 1.5, borderColor: on ? C.lime : C.line, backgroundColor: C.bg2 }}>
                <B>{cname(lang, c)} · {g.name}</B>
                <Mute style={{ fontSize: 12.5 }}>{g.time}{g.room ? ` · ${t('room')} ${g.room}` : ''} · {money(enrPrices(db, g.id).p0, t('som'))}</Mute>
              </Tap>
            );
          }) : <Mute>{t('scNoGroups')}</Mute>}
          <Chip title={t('nsNoGroup')} on={f.gid == null} onPress={() => set('gid')(null)} />
        </View>
      </Field>
      <Label style={{ marginTop: 6 }}>{t('nsParent')}</Label>
      <TextInput value={f.pname} onChangeText={set('pname')} placeholder={t('nsParentName')} placeholderTextColor={C.dim} style={inputStyle} accessibilityLabel={t('nsParentName')} />
      <Field label={t('parentPhone')}><TextInput value={f.pphone} onChangeText={set('pphone')} keyboardType="phone-pad" style={inputStyle} accessibilityLabel={t('parentPhone')} /></Field>
      <Field label={t('nsSource')}>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {SRC.map((x) => <Chip key={x} title={t(('src_' + x) as Key)} on={f.src === x} onPress={() => set('src')(x)} />)}
        </View>
      </Field>
      <Btn title={t('nsSave')} onPress={save} busy={busy} />
    </>,
  );
}
