// «Приложение и бот» с телефона (руководство): открыть/закрыть запись на пробный урок и день открытия,
// включить/выключить разделы приложения. Тексты, даты и контакты — в полной системе.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { rpc } from '@/lib/api';
import { useApp } from '@/lib/app';
import type { Key } from '@/lib/i18n';
import { can } from '@/lib/staff';
import { B, BackBar, Card, Label, Loading, Mute, Note } from '@/ui/kit';
import { C } from '@/ui/theme';

type S = { trial?: any; opening?: any; features?: Record<string, boolean> };
const FEATS = ['shop', 'library', 'games', 'feed', 'gifts'] as const;

function Row({ title, sub, value, onChange }: { title: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
      <View style={{ flex: 1 }}><B>{title}</B>{sub ? <Mute style={{ fontSize: 12.5 }}>{sub}</Mute> : null}</View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.lime, false: C.bg3 }} thumbColor={value ? C.limeInk : C.soft} accessibilityLabel={title} />
    </View>
  );
}

export default function StaffSettings() {
  const { t, session, refresh } = useApp();
  const ins = useSafeAreaInsets();
  const [s, setS] = useState<S | null>(null);
  const [err, setErr] = useState('');
  const token = session?.token;
  useEffect(() => {
    if (!token) return;
    rpc<S>('sys_settings', { p_token: token }).then((r) => setS(r || {})).catch(() => { setS({}); setErr(t('setFail')); });
  }, [token, t]);

  const save = async (key: 'trial' | 'opening' | 'features', value: any) => {
    if (!token) return;
    setErr('');
    const prev = s;
    setS((x) => ({ ...(x || {}), [key]: value }));
    try {
      const r = await rpc('sys_settings_set', { p_token: token, p_key: key, p_value: value });
      setS((x) => ({ ...(x || {}), [key]: r }));
      refresh();
    } catch { setS(prev); setErr(t('setFail')); }
  };

  const tr = s?.trial || {}, op = s?.opening || {}, ft = s?.features || {};
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingTop: ins.top + 8, paddingBottom: ins.bottom + 40, gap: 14, maxWidth: 620, width: '100%', alignSelf: 'center' }}>
      <BackBar title={t('setH')} onBack={() => router.back()} />
      {!can(session?.role, 'settings') ? <Note text={t('noRight')} /> : !s ? <Loading /> : (
        <>
          <Mute>{t('setP')}</Mute>
          {err ? <Note text={err} color={C.coral} /> : null}
          <Card style={{ paddingVertical: 4 }}>
            <Row title={t('setTrial')} sub={tr.on !== false ? t('setOn') : t('setOff')} value={tr.on !== false} onChange={(v) => save('trial', { ...tr, on: v })} />
            <View style={{ height: 1, backgroundColor: C.line }} />
            <Row title={t('setOpening')} sub={op.open ? t('setOn') : t('setOff')} value={!!op.open} onChange={(v) => save('opening', { ...op, open: v })} />
          </Card>
          <Label>{t('setSections')}</Label>
          <Card style={{ paddingVertical: 4 }}>
            {FEATS.map((k, i) => (
              <View key={k}>
                {i ? <View style={{ height: 1, backgroundColor: C.line }} /> : null}
                <Row title={t(('f_' + k) as Key)} value={ft[k] !== false} onChange={(v) => save('features', { ...ft, [k]: v })} />
              </View>
            ))}
          </Card>
          <Mute style={{ fontSize: 13 }}>{t('setMore')}</Mute>
        </>
      )}
    </ScrollView>
  );
}
