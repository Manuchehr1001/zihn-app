// Оплаты: кнопка «Принять оплату» сверху, сколько принято сегодня и за месяц, последние оплаты.
import { router } from 'expo-router';
import { RefreshControl, View } from 'react-native';

import { useApp } from '@/lib/app';
import { fdate, money } from '@/lib/fmt';
import type { Key } from '@/lib/i18n';
import { byId, stuName, todayTJ } from '@/lib/model';
import { can, sumPays, ym } from '@/lib/staff';
import { Header } from '@/ui/Header';
import { B, Btn, Card, Empty, Mute, Note, Num, Page, Section, T, Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function Pays() {
  const { db, t, lang, loading, refresh, session } = useApp();
  if (!can(session?.role, 'pays')) return <Page header={<Header title={t('tab_pays')} />}><Note text={t('noRight')} /></Page>;
  const today = todayTJ(), som = t('som');
  const recent = db.pays.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 40);
  return (
    <Page header={<Header title={t('tab_pays')} />} refresh={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={C.lime} />}>
      <Btn icon="money" title={t('aPay')} onPress={() => router.push('/staff/pay')} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Card style={{ flex: 1, gap: 2 }}><Mute style={{ fontSize: 12 }}>{t('pyToday')}</Mute><Num style={{ fontSize: 22 }}>{money(sumPays(db, today), som)}</Num></Card>
        <Card style={{ flex: 1, gap: 2 }}><Mute style={{ fontSize: 12 }}>{t('pyMonth')}</Mute><Num style={{ fontSize: 22, color: C.mint }}>{money(sumPays(db, ym(today) + '-01'), som)}</Num></Card>
      </View>
      <Section label={t('pyRecent')} />
      {!recent.length ? <Empty text={t('pyNone')} icon="money" /> : null}
      <View style={{ gap: 8 }}>
        {recent.map((p) => {
          const s = byId(db.students, p.studentId), g = byId(db.groups, p.groupId);
          return (
            <Tap key={p.id} onPress={() => s && router.push({ pathname: '/staff/student', params: { id: String(s.id) } })} label={stuName(s)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line }}>
              <View style={{ flex: 1 }}>
                <B numberOfLines={1}>{stuName(s)}</B>
                <Mute numberOfLines={1} style={{ fontSize: 12.5 }}>{fdate(lang, p.date)} · {g?.name || '—'} · {t(('m_' + (p.method || 'cash')) as Key)}</Mute>
              </View>
              <T style={{ fontFamily: F.semi, color: C.mint }}>{money(+p.amount || 0, som)}</T>
            </Tap>
          );
        })}
      </View>
    </Page>
  );
}
