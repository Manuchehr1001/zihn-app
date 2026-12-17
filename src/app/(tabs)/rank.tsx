// Рейтинг по XP: группа, весь центр, текущий месяц. Имена — «Имя Ф.».
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';

import { rpc } from '@/lib/api';
import { useApp } from '@/lib/app';
import { Header } from '@/ui/Header';
import { Card, Chip, Loading, Mute, Page, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

type Row = { name: string; xp: number; me: boolean | null };

export default function Rank() {
  const { t, session } = useApp();
  const [scope, setScope] = useState<'group' | 'center' | 'month'>('group');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (sc = scope) => {
    if (!session) { setRows([]); return; }
    setBusy(true);
    try { setRows(await rpc<Row[]>('app_rank', { p_token: session.token, p_scope: sc })); } catch { setRows([]); }
    setBusy(false);
  }, [session, scope]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const pick = (sc: typeof scope) => { setScope(sc); setRows(null); load(sc); };
  const top = (rows || []).slice(0, 3), rest = (rows || []).slice(3);
  const ring = [C.lime, '#e8f1ec', C.amber];
  const podium = [1, 0, 2].filter((i) => top[i]);
  return (
    <Page header={<Header title={t('tab_rank')} />} refresh={<RefreshControl refreshing={busy} onRefresh={() => load()} tintColor={C.lime} />}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip title={t('rGroup')} on={scope === 'group'} onPress={() => pick('group')} />
        <Chip title={t('rCenter')} on={scope === 'center'} onPress={() => pick('center')} />
        <Chip title={t('rMonth')} on={scope === 'month'} onPress={() => pick('month')} />
      </View>
      {rows === null ? <Loading /> : !rows.length ? <Card><Mute style={{ textAlign: 'center' }}>{t('rEmpty')}</Mute></Card> : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 8 }}>
            {podium.map((i) => {
              const p = top[i], size = i === 0 ? 72 : 58;
              return (
                <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                  <View style={{ width: size, height: size, borderRadius: 99, backgroundColor: C.bg3, borderWidth: 3, borderColor: ring[i], alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: F.head, color: C.ink, fontSize: 16 }}>{p.name[0]}</Text>
                  </View>
                  <T style={{ fontFamily: F.bold, fontSize: 13, marginTop: 6, color: p.me ? C.lime : C.ink }} numberOfLines={1}>{p.name}</T>
                  <Text style={{ fontFamily: F.mono, color: C.lime, fontSize: 12 }}>{p.xp.toLocaleString('ru-RU')} XP</Text>
                  <View style={{ height: i === 0 ? 96 : i === 1 ? 70 : 54, alignSelf: 'stretch', marginTop: 8, borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: C.bg3, borderWidth: 1, borderBottomWidth: 0, borderColor: C.line, alignItems: 'center', paddingTop: 8 }}>
                    <Text style={{ fontFamily: F.headX, fontSize: 22, color: ring[i] }}>{i + 1}</Text>
                  </View>
                </View>
              );
            })}
          </View>
          {rest.length ? (
            <Card style={{ paddingVertical: 6 }}>
              {rest.map((r, k) => (
                <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: k < rest.length - 1 ? 1 : 0, borderBottomColor: C.line }}>
                  <Text style={{ fontFamily: F.mono, color: r.me ? C.lime : C.ink, width: 24 }}>{k + 4}</Text>
                  <T style={{ flex: 1, fontFamily: r.me ? F.bold : F.med, color: r.me ? C.lime : C.ink }}>{r.name}</T>
                  <Text style={{ fontFamily: F.mono, color: r.me ? C.lime : C.ink }}>{r.xp.toLocaleString('ru-RU')}</Text>
                </View>
              ))}
            </Card>
          ) : null}
        </>
      )}
      <Mute style={{ fontSize: 13, textAlign: 'center' }}>{t('rNote')}</Mute>
    </Page>
  );
}
