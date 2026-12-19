// Приём оплаты с телефона: студент → обучение → сумма (подставляется сама) → способ → «Принять».
// Оплата сразу попадает в систему, у студента и родителя исчезает долг.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/lib/app';
import { cname, fdate, money } from '@/lib/fmt';
import type { Key } from '@/lib/i18n';
import { byId, courseOf, nid, payInfo, stuName, todayTJ } from '@/lib/model';
import { can, debts, METH } from '@/lib/staff';
import { Field } from '../signup';
import { B, BackBar, Btn, Card, Chip, Icon, inputStyle, Mute, Note, T, Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function Pay() {
  const { sid: sidP } = useLocalSearchParams<{ sid?: string }>();
  const { db, t, lang, push, session } = useApp();
  const ins = useSafeAreaInsets();
  const [sid, setSid] = useState<number | null>(sidP ? +sidP : null);
  const [q, setQ] = useState('');
  const [gid, setGid] = useState<number | null>(null);
  const [sum, setSum] = useState('');
  const [meth, setMeth] = useState<string>('cash');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const som = t('som');
  const s = sid ? byId(db.students, sid) : undefined;
  const enrs = s ? db.enr.filter((e) => e.studentId === s.id).sort((a, b) => (a.status === 'active' ? 0 : 1) - (b.status === 'active' ? 0 : 1)) : [];

  // выбор обучения: сумма подставляется по долгу или следующему месяцу
  const pick = (groupId: number) => {
    setGid(groupId);
    const e = enrs.find((x) => x.groupId === groupId), pi = e ? payInfo(db, e) : null;
    const c = courseOf(db, byId(db.groups, groupId));
    setSum(String(pi && pi.amount ? pi.amount : c?.price || ''));
  };
  const choose = (id: number) => { setSid(id); setGid(null); setSum(''); setDone(''); setErr(''); };
  if (s && gid == null && enrs.length) pick(enrs[0].groupId);

  const save = async () => {
    const amount = Math.round(+sum.replace(/[^\d.]/g, ''));
    if (!s || !gid || !amount) { setErr(t('pyNeed')); return; }
    setBusy(true); setErr('');
    try {
      const p = { id: nid(), studentId: s.id, groupId: gid, amount, date: todayTJ(), method: meth, note: note.trim() };
      await push([{ coll: 'pays', id: String(p.id), data: p }]);
      setDone(t('pyDone', { s: money(amount, som) })); setNote('');
    } catch { setErr(t('sendFail')); }
    setBusy(false);
  };

  if (!can(session?.role, 'pays')) return <View style={{ flex: 1, backgroundColor: C.bg, padding: 20, paddingTop: ins.top + 8 }}><BackBar onBack={() => router.back()} /><Note text={t('noRight')} /></View>;

  // список для выбора: сначала должники
  const dm = new Map<number, number>();
  for (const d of debts(db)) dm.set(d.e.studentId, (dm.get(d.e.studentId) || 0) + d.amount);
  const n = q.trim().toLowerCase(), dg = n.replace(/\D/g, '');
  const found = db.students.filter((x) => !n || stuName(x).toLowerCase().includes(n) || (x.code || '').toLowerCase().includes(n)
    || (dg.length >= 3 && String(x.phone || '').replace(/\D/g, '').includes(dg)))
    .sort((a, b) => (dm.get(b.id) || 0) - (dm.get(a.id) || 0) || stuName(a).localeCompare(stuName(b))).slice(0, 40);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: ins.top + 8, paddingBottom: ins.bottom + 40, gap: 14, maxWidth: 620, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <BackBar title={t('pyH')} onBack={() => router.back()} />
        {!s ? (
          <>
            <Field label={t('pyPick')}>
              <TextInput value={q} onChangeText={setQ} placeholder={t('stuSearch')} placeholderTextColor={C.dim} autoFocus style={inputStyle} accessibilityLabel={t('stuSearch')} />
            </Field>
            {found.map((x) => (
              <Tap key={x.id} onPress={() => choose(x.id)} label={stuName(x)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 18, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line }}>
                <View style={{ flex: 1 }}><B>{stuName(x)}</B><Mute style={{ fontSize: 12.5 }}>{x.code || ''}{x.phone ? ' · ' + x.phone : ''}</Mute></View>
                {dm.get(x.id) ? <T style={{ color: C.coral, fontFamily: F.semi, fontSize: 13 }}>{t('debtS', { s: money(dm.get(x.id)!, som) })}</T> : <Icon name="next" size={18} color={C.dim} />}
              </Tap>
            ))}
          </>
        ) : (
          <>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}><B style={{ fontSize: 17 }}>{stuName(s)}</B><Mute style={{ fontSize: 13 }}>{s.code || ''}</Mute></View>
              {!sidP ? <Btn small kind="line" title={t('pyChange')} onPress={() => setSid(null)} /> : null}
            </Card>
            {!enrs.length ? <Note text={t('pyNoEnr')} color={C.amber} /> : (
              <Field label={t('pyGroup')}>
                <View style={{ gap: 8 }}>
                  {enrs.map((e) => {
                    const g = byId(db.groups, e.groupId), pi = payInfo(db, e);
                    return (
                      <Tap key={e.id} onPress={() => pick(e.groupId)} label={g?.name || ''}
                        style={{ padding: 14, borderRadius: 18, borderWidth: 1.5, borderColor: gid === e.groupId ? C.lime : C.line, backgroundColor: C.bg2 }}>
                        <B>{cname(lang, courseOf(db, g))} · {g?.name}</B>
                        <Mute style={{ fontSize: 12.5, color: pi?.state === 'over' ? C.coral : C.soft }}>
                          {pi?.state === 'over' ? t('payDebt', { s: money(pi.amount, som) }) : pi?.state === 'done' ? t('payDone') : pi?.date ? t('payNext', { s: money(pi.amount, som), d: fdate(lang, pi.date) }) : ''}
                        </Mute>
                      </Tap>
                    );
                  })}
                </View>
              </Field>
            )}
            {enrs.length ? (
              <>
                <Field label={t('pySum')}>
                  <TextInput value={sum} onChangeText={setSum} keyboardType="numeric" style={[inputStyle, { fontFamily: F.bold, fontSize: 22 }]} accessibilityLabel={t('pySum')} />
                </Field>
                <Field label={t('pyMethod')}>
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                    {METH.map((m) => <Chip key={m} title={t(('m_' + m) as Key)} on={meth === m} onPress={() => setMeth(m)} />)}
                  </View>
                </Field>
                <TextInput value={note} onChangeText={setNote} placeholder={t('pyNote')} placeholderTextColor={C.dim} style={inputStyle} accessibilityLabel={t('pyNote')} />
                {err ? <Note text={err} color={C.coral} /> : null}
                {done ? <Note text={'✓ ' + done} /> : null}
                <Btn title={t('pySave', { s: money(+sum.replace(/[^\d.]/g, '') || 0, som) })} onPress={save} busy={busy} disabled={!!done} />
                {done ? <Btn kind="ghost" title={t('nsOpen')} onPress={() => router.replace({ pathname: '/staff/student', params: { id: String(s.id) } })} /> : null}
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
