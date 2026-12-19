// Панель руководства и администратора: главные цифры, быстрые действия, уроки дня, должники.
// Всё, что нужно на улице с телефона; остальное — «Полная система» на сайте.
import { router } from 'expo-router';
import { Linking, Text, View } from 'react-native';

import { SITE } from '@/lib/api';
import { useApp } from '@/lib/app';
import { cname, money } from '@/lib/fmt';
import type { Key } from '@/lib/i18n';
import { byId, courseOf, groupStudents, hasLessonOn, stuName, todayTJ } from '@/lib/model';
import { can, debts, digits, openGroups, sumPays, ym } from '@/lib/staff';
import { B, Card, Icon, IconTile, Label, Mute, Num, Rise, Section, T, Tap, type IconName } from '@/ui/kit';
import { C, F } from '@/ui/theme';

function Kpi({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <Card style={{ flex: 1, minWidth: '45%', gap: 2, padding: 16 }}>
      <Mute style={{ fontSize: 12 }}>{label}</Mute>
      <Num style={{ fontSize: 22, color: color || C.ink }}>{value}</Num>
      {sub ? <Mute style={{ fontSize: 12 }}>{sub}</Mute> : null}
    </Card>
  );
}

/** Большая кнопка действия: иконка + подпись (видно сразу, без поиска по меню). */
export function Action({ icon, label, onPress, main, badge }: { icon: IconName; label: string; onPress: () => void; main?: boolean; badge?: number }) {
  return (
    <Tap onPress={onPress} label={label} style={{ flex: 1, minWidth: '45%', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20,
      backgroundColor: main ? C.lime : C.bg2, borderWidth: 1, borderColor: main ? C.lime : C.line }}>
      <IconTile name={icon} size={40} color={main ? C.limeInk : C.bg3} ink={main ? C.lime : C.lime} />
      <Text numberOfLines={2} style={{ flex: 1, fontFamily: F.bold, fontSize: 14.5, color: main ? C.limeInk : C.ink }}>{label}</Text>
      {badge ? <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: C.coral, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
        <Text style={{ fontFamily: F.bold, fontSize: 12, color: '#fff' }}>{badge}</Text></View> : null}
    </Tap>
  );
}

export default function StaffHome() {
  const { db, session, t, lang } = useApp();
  const role = session?.role;
  const today = todayTJ();
  const som = t('som');
  const month = sumPays(db, ym(today) + '-01'), todayIn = sumPays(db, today);
  const newLeads = db.leads.filter((l) => l.status === 'new').length;
  const active = new Set(db.enr.filter((e) => e.status === 'active').map((e) => e.studentId)).size;
  const ds = debts(db), debtSum = ds.reduce((a, d) => a + d.amount, 0);
  const lessons = openGroups(db).filter((g) => hasLessonOn(db, g, today));
  const first = (session?.name || '').split(' ')[0];

  return (
    <>
      <Rise>
        <Card fill={C.bg3} style={{ gap: 4 }}>
          <Mute style={{ fontSize: 13 }}>{t('hi')}, {first}!</Mute>
          <T style={{ fontFamily: F.head, fontSize: 20 }}>{t(('r_' + role) as Key)}</T>
        </Card>
      </Rise>
      {/* быстрые действия — первыми */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {can(role, 'pays') ? <Action main icon="money" label={t('aPay')} onPress={() => router.push('/staff/pay')} /> : null}
        {can(role, 'students') ? <Action icon="plus" label={t('aNewStu')} onPress={() => router.push('/staff/new-student')} /> : null}
        {can(role, 'leads') ? <Action icon="inbox" label={t('aLeads')} badge={newLeads} onPress={() => router.navigate('/leads')} /> : null}
        {can(role, 'leads') ? <Action icon="edit" label={t('aAddLead')} onPress={() => router.push('/staff/lead')} /> : null}
        {can(role, 'settings') ? <Action icon="gear" label={t('aSettings')} onPress={() => router.push('/staff/settings')} /> : null}
        <Action icon="globe" label={t('aSystem')} onPress={() => Linking.openURL(`${SITE}/system/`)} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {can(role, 'money') ? <Kpi label={t('stIncome')} value={money(month, som)} color={C.mint} /> : null}
        <Kpi label={t('stTodayIn')} value={money(todayIn, som)} />
        {can(role, 'leads') ? <Kpi label={t('stNewLeads')} value={String(newLeads)} color={newLeads ? C.amber : undefined} /> : null}
        <Kpi label={t('stActive')} value={String(active)} />
        <Kpi label={t('stDebts')} value={money(debtSum, som)} sub={t('stDebtors', { n: new Set(ds.map((d) => d.e.studentId)).size })} color={debtSum ? C.coral : C.mint} />
      </View>

      <Section label={t('stLessons')} />
      <Card style={{ paddingVertical: 6 }}>
        {lessons.length ? lessons.map((g, i) => (
          <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: i < lessons.length - 1 ? 1 : 0, borderBottomColor: C.line }}>
            <Num style={{ fontSize: 17, color: C.lime, width: 56 }}>{g.time}</Num>
            <View style={{ flex: 1 }}>
              <B numberOfLines={1}>{cname(lang, courseOf(db, g))}</B>
              <Mute style={{ fontSize: 12.5 }}>{g.name}{g.room ? ` · ${t('room')} ${g.room}` : ''} · {byId(db.users, g.teacherId)?.name || '—'}</Mute>
            </View>
            <Mute style={{ fontSize: 12.5 }}>{t('stStudentsN', { n: groupStudents(db, g.id).length })}</Mute>
          </View>
        )) : <Mute style={{ paddingVertical: 10 }}>{t('stNoLessons')}</Mute>}
      </Card>

      <Section label={t('stDebtH')} />
      <Card style={{ paddingVertical: 6 }}>
        {ds.length ? ds.slice(0, 8).map((d, i) => {
          const s = byId(db.students, d.e.studentId), g = byId(db.groups, d.e.groupId);
          return (
            <Tap key={d.e.id} onPress={() => router.push({ pathname: '/staff/student', params: { id: String(d.e.studentId) } })} label={stuName(s)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: i < Math.min(ds.length, 8) - 1 ? 1 : 0, borderBottomColor: C.line }}>
              <View style={{ flex: 1 }}>
                <B numberOfLines={1}>{stuName(s)}</B>
                <Mute style={{ fontSize: 12.5 }}>{g?.name || ''} · {cname(lang, courseOf(db, g))}</Mute>
              </View>
              <T style={{ color: C.coral, fontFamily: F.semi }}>{money(d.amount, som)}</T>
              {s?.parentPhone || s?.phone ? (
                <Tap onPress={() => Linking.openURL('tel:' + digits(s.parentPhone || s.phone))} label={t('ldCall')}
                  style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.bg3, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="phone" size={17} color={C.lime} />
                </Tap>
              ) : null}
            </Tap>
          );
        }) : <Mute style={{ paddingVertical: 10, color: C.mint }}>{t('stNoDebts')} 👍</Mute>}
      </Card>

      <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Icon name="globe" color={C.lime} />
        <View style={{ flex: 1 }}><Label>{t('aSystem')}</Label><Mute style={{ fontSize: 13, marginTop: 4 }}>{t('stSysP')}</Mute></View>
      </Card>
    </>
  );
}
