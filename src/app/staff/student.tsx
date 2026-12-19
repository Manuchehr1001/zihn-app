// Карточка студента для руководства и админа: позвонить студенту и родителю, обучение и оплата,
// принять оплату, записать в группу, доступ в приложение (отправить в WhatsApp).
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/lib/app';
import { cname, fdate, money } from '@/lib/fmt';
import type { Key } from '@/lib/i18n';
import { attStats, avgGrade, byId, courseOf, nid, payInfo, stuName, todayTJ, type Enr } from '@/lib/model';
import { can, digits, enrPrices, openGroups, waLink } from '@/lib/staff';
import { CredCard } from './new-student';
import { Avatar, B, BackBar, Btn, Card, Label, Mute, Note, Num, T, Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';

function PhoneRow({ who, phone }: { who: string; phone?: string }) {
  const { t } = useApp();
  if (!phone || phone.replace(/\D/g, '').length < 7) return null;
  return (
    <View style={{ gap: 8, paddingVertical: 8 }}>
      <View><Mute style={{ fontSize: 12 }}>{who}</Mute><T style={{ fontFamily: F.mono }}>{phone}</T></View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Btn small kind="line" icon="phone" title={t('ldCall')} onPress={() => Linking.openURL('tel:' + digits(phone))} style={{ flex: 1 }} />
        <Btn small kind="line" icon="chat" title="WhatsApp" onPress={() => Linking.openURL(waLink(phone))} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

export default function StaffStudent() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, t, lang, push, session } = useApp();
  const ins = useSafeAreaInsets();
  const [enrolling, setEnrolling] = useState(false);
  const [msg, setMsg] = useState('');
  const s = byId(db.students, id);
  const role = session?.role;
  const back = <BackBar title={s ? stuName(s) : ''} onBack={() => router.back()} />;
  if (!s) return <View style={{ flex: 1, backgroundColor: C.bg, padding: 20, paddingTop: ins.top + 8 }}>{back}<Note text={t('stuNone')} /></View>;
  const som = t('som');
  const enrs = db.enr.filter((e) => e.studentId === s.id);
  const pays = db.pays.filter((p) => p.studentId === s.id).sort((a, b) => b.date.localeCompare(a.date));
  const su = byId(db.users, s.userId) || db.users.find((u) => u.role === 'student' && String(u.studentId) === String(s.id));
  const pu = byId(db.users, s.parentUserId) || db.users.find((u) => u.role === 'parent' && String(u.studentId) === String(s.id));
  const avg = avgGrade(db, s.id), att = attStats(db, s.id);
  const free = openGroups(db).filter((g) => !enrs.some((e) => e.groupId === g.id && e.status === 'active'));

  const enroll = async (groupId: number) => {
    setMsg('');
    const e: Enr = { id: nid(), studentId: s.id, groupId, date: todayTJ(), status: 'active', ...enrPrices(db, groupId) };
    try { await push([{ coll: 'enr', id: String(e.id), data: e }]); setEnrolling(false); setMsg(t('scEnrolled')); } catch { setMsg(t('sendFail')); }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingTop: ins.top + 8, paddingBottom: ins.bottom + 40, gap: 14, maxWidth: 620, width: '100%', alignSelf: 'center' }}>
      {back}
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar uri={su?.av || s.av} name={stuName(s)} size={60} ring={C.lime} />
        <View style={{ flex: 1 }}>
          <B style={{ fontSize: 18 }}>{stuName(s)}</B>
          <Mute style={{ fontSize: 13 }}>ID {s.code || '—'}</Mute>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Num style={{ fontSize: 18, color: C.mint }}>{avg ?? '—'}</Num><Mute style={{ fontSize: 11 }}>{t('avg')}</Mute>
          <Num style={{ fontSize: 16 }}>{att == null ? '—' : att + '%'}</Num><Mute style={{ fontSize: 11 }}>{t('att')}</Mute>
        </View>
      </Card>
      {/* главные действия — наверху */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {can(role, 'pays') ? <Btn icon="money" title={t('aPay')} onPress={() => router.push({ pathname: '/staff/pay', params: { sid: String(s.id) } })} style={{ flex: 1 }} /> : null}
        {can(role, 'students') ? <Btn kind="ghost" icon="plus" title={t('scEnroll')} onPress={() => setEnrolling((v) => !v)} style={{ flex: 1 }} /> : null}
      </View>
      {msg ? <Note text={msg} color={msg === t('scEnrolled') ? C.mint : C.coral} /> : null}
      {enrolling ? (
        <Card style={{ gap: 8 }}>
          <Label>{t('scPick')}</Label>
          {free.length ? free.map((g) => (
            <Tap key={g.id} onPress={() => enroll(g.id)} label={g.name} style={{ padding: 12, borderRadius: 16, backgroundColor: C.bg3 }}>
              <B>{cname(lang, courseOf(db, g))} · {g.name}</B>
              <Mute style={{ fontSize: 12.5 }}>{g.time} · {money(enrPrices(db, g.id).p0, som)}</Mute>
            </Tap>
          )) : <Mute>{t('scNoGroups')}</Mute>}
        </Card>
      ) : null}
      <Card style={{ paddingVertical: 8 }}>
        <PhoneRow who={t('scStudent')} phone={s.phone} />
        <PhoneRow who={`${t('scParent')}${pu?.name ? ' · ' + pu.name : ''}`} phone={s.parentPhone} />
      </Card>
      <Card style={{ gap: 4 }}>
        <Label>{t('scGroups')}</Label>
        {enrs.length ? enrs.map((e) => {
          const g = byId(db.groups, e.groupId), pi = payInfo(db, e);
          const col = pi?.state === 'over' ? C.coral : pi?.state === 'done' ? C.mint : C.soft;
          return (
            <View key={e.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <B>{cname(lang, courseOf(db, g))} · {g?.name || '—'}</B>
              <Mute style={{ fontSize: 12.5 }}>{[g?.time, g?.room ? `${t('room')} ${g.room}` : '', e.status === 'active' ? '' : t(('es_' + e.status) as Key)].filter(Boolean).join(' · ')}</Mute>
              <T style={{ color: col, fontSize: 13.5, fontFamily: F.semi, marginTop: 2 }}>
                {pi?.state === 'over' ? t('payDebt', { s: money(pi.amount, som) }) : pi?.state === 'done' ? t('payDone') : pi?.date ? t('payNext', { s: money(pi.amount, som), d: fdate(lang, pi.date) }) : ''}
              </T>
            </View>
          );
        }) : <Mute>{t('stuNoGroup')}</Mute>}
      </Card>
      <Card style={{ gap: 4 }}>
        <Label>{t('scPays')}</Label>
        {pays.length ? pays.slice(0, 12).map((p) => (
          <View key={p.id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <Mute style={{ fontSize: 13 }}>{fdate(lang, p.date)} · {byId(db.groups, p.groupId)?.name || ''} · {t(('m_' + (p.method || 'cash')) as Key)}</Mute>
            <T style={{ fontFamily: F.semi }}>{money(+p.amount || 0, som)}</T>
          </View>
        )) : <Mute>{t('scNoPays')}</Mute>}
      </Card>
      {can(role, 'students') && (su || pu) ? (
        <>
          <Label style={{ marginTop: 4 }}>{t('scAccess')}</Label>
          {su ? <CredCard u={{ ...su, phone: su.phone || s.phone }} title={t('scStudent')} /> : null}
          {pu ? <CredCard u={{ ...pu, phone: pu.phone || s.parentPhone }} title={t('scParent')} /> : null}
        </>
      ) : null}
    </ScrollView>
  );
}
