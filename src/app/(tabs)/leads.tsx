// Заявки (руководство и админ): с сайта, из бота и приложения — те же, что в системе.
// Позвонить, написать в WhatsApp, сменить статус, записать студентом.
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, RefreshControl, ScrollView, View } from 'react-native';

import { useApp } from '@/lib/app';
import { cname, fdate } from '@/lib/fmt';
import type { Key } from '@/lib/i18n';
import { byId, type Lead } from '@/lib/model';
import { can, digits, LSTAT, waLink } from '@/lib/staff';
import { Header } from '@/ui/Header';
import { B, Btn, Card, Chip, Empty, Mute, Note, Page, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

type Filter = 'all' | 'new' | 'trial' | 'opening' | 'done';
const ST_COL: Record<string, string> = { new: C.amber, contacted: C.blue, trial: C.lime, enrolled: C.mint, lost: C.coral };

export default function Leads() {
  const { db, t, lang, loading, refresh, push, session } = useApp();
  const [f, setF] = useState<Filter>('all');
  const [err, setErr] = useState('');
  if (!can(session?.role, 'leads')) return <Page header={<Header title={t('tab_leads')} />}><Note text={t('noRight')} /></Page>;
  const list = db.leads.slice()
    .filter((l) => f === 'all' ? l.status !== 'lost' && l.status !== 'enrolled' : f === 'new' ? l.status === 'new' : f === 'done' ? l.status === 'enrolled' || l.status === 'lost' : l.event === f)
    .sort((a, b) => (a.status === 'new' ? 0 : 1) - (b.status === 'new' ? 0 : 1) || b.date.localeCompare(a.date) || b.id - a.id).slice(0, 150);
  const count = (x: Filter) => db.leads.filter((l) => (x === 'new' ? l.status === 'new' : l.event === x)).length;

  const setStatus = async (l: Lead, status: string) => {
    setErr('');
    try { await push([{ coll: 'leads', id: String(l.id), data: { ...l, status } }]); } catch { setErr(t('sendFail')); }
  };

  return (
    <Page header={<Header title={t('tab_leads')} />} refresh={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={C.lime} />}>
      <Btn icon="plus" title={t('aAddLead')} onPress={() => router.push('/staff/lead')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 20 }} style={{ marginHorizontal: -20, paddingLeft: 20, flexGrow: 0 }}>
        <Chip title={t('stAll')} on={f === 'all'} onPress={() => setF('all')} />
        <Chip title={`${t('ls_new')} · ${count('new')}`} on={f === 'new'} onPress={() => setF('new')} />
        <Chip title={`${t('evTrial')} · ${count('trial')}`} on={f === 'trial'} onPress={() => setF('trial')} />
        <Chip title={`${t('evOpening')} · ${count('opening')}`} on={f === 'opening'} onPress={() => setF('opening')} />
        <Chip title={`${t('ls_enrolled')} / ${t('ls_lost')}`} on={f === 'done'} onPress={() => setF('done')} />
      </ScrollView>
      {err ? <Note text={err} color={C.coral} /> : null}
      {!list.length ? <Empty text={t('ldNone')} icon="inbox" /> : null}
      {list.map((l) => {
        const c = byId(db.courses, l.courseId ?? undefined);
        return (
          <Card key={l.id} accent={l.status === 'new' ? C.amber : undefined} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <B style={{ fontSize: 16 }}>{l.name}</B>
                <Mute style={{ fontSize: 13 }}>{l.phone || '—'}{c ? ` · ${cname(lang, c)}` : ''}</Mute>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <T style={{ color: ST_COL[l.status] || C.soft, fontFamily: F.semi, fontSize: 13 }}>{t(('ls_' + l.status) as Key)}</T>
                <Mute style={{ fontSize: 12 }}>{fdate(lang, l.date)}</Mute>
              </View>
            </View>
            <Mute style={{ fontSize: 12.5 }}>
              {[l.event === 'trial' ? t('evTrial') : l.event === 'opening' ? t('evOpening') : '', l.ticket ? `${t('ldTicket')} ${l.ticket}` : '',
                l.source ? t(('src_' + l.source) as Key) : '', l.note || ''].filter(Boolean).join(' · ')}
            </Mute>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {l.phone ? <Btn small kind="line" icon="phone" title={t('ldCall')} onPress={() => Linking.openURL('tel:' + digits(l.phone))} style={{ flex: 1 }} /> : null}
              {l.phone ? <Btn small kind="line" icon="chat" title="WhatsApp" onPress={() => Linking.openURL(waLink(l.phone))} style={{ flex: 1 }} /> : null}
            </View>
            {l.status !== 'enrolled' && can(session?.role, 'students') ? (
              <Btn small title={t('ldEnroll')} onPress={() => router.push({ pathname: '/staff/new-student', params: { lead: String(l.id) } })} />
            ) : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {LSTAT.map((s) => <Chip key={s} title={t(('ls_' + s) as Key)} on={l.status === s} color={ST_COL[s]} onPress={() => setStatus(l, s)} />)}
            </ScrollView>
          </Card>
        );
      })}
    </Page>
  );
}
