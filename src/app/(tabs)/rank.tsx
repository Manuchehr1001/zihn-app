// Рейтинг центра: пьедестал с фото и медалями, уровни, XP. Видят все студенты — мотивация подняться выше.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Animated, Easing, RefreshControl, Text, View } from 'react-native';

import { rpc } from '@/lib/api';
import { useApp } from '@/lib/app';
import { Medal } from '@/ui/art';
import { Header } from '@/ui/Header';
import { Avatar, Card, Empty, Glow, Loading, Mute, NATIVE, Page, Rise, Segs, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

type Row = { name: string; xp: number; me: boolean | null; av?: string | null; lvl?: number };
type Scope = 'center' | 'month' | 'group';

function Pillar({ r, place, h }: { r: Row; place: 1 | 2 | 3; h: number }) {
  const { t } = useApp();
  const v = useState(() => new Animated.Value(0))[0];
  useFocusEffect(useCallback(() => {
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 800, delay: place === 1 ? 300 : place === 2 ? 150 : 0, easing: Easing.out(Easing.back(1.2)), useNativeDriver: NATIVE }).start();
  }, [v, place]));
  const col = place === 1 ? C.gold : place === 2 ? C.silver : C.bronze;
  const size = place === 1 ? 84 : 66;
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Animated.View style={{ alignItems: 'center', opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }}>
        {place === 1 ? <Text style={{ fontSize: 26, marginBottom: -4 }}>👑</Text> : null}
        <View>
          <Avatar uri={r.av} name={r.name} size={size} ring={col} />
          <View style={{ position: 'absolute', right: -4, bottom: -4 }}><Medal place={place} size={28} /></View>
        </View>
        <T numberOfLines={1} style={{ fontFamily: F.bold, fontSize: 13.5, marginTop: 8, color: r.me ? C.lime : C.ink, maxWidth: 110 }}>{r.name}</T>
        <Text style={{ fontFamily: F.mono, color: col, fontSize: 12.5 }}>{r.xp.toLocaleString('ru-RU')} XP</Text>
        {r.lvl ? <Mute style={{ fontSize: 11 }}>{t('rLvl', { n: r.lvl })}</Mute> : null}
      </Animated.View>
      <Animated.View style={{ height: h, alignSelf: 'stretch', marginTop: 10, borderTopLeftRadius: 18, borderTopRightRadius: 18, backgroundColor: C.bg3, borderWidth: 1, borderBottomWidth: 0, borderColor: place === 1 ? col : C.line,
        alignItems: 'center', paddingTop: 10, overflow: 'hidden', transform: [{ scaleY: v }], transformOrigin: 'bottom' as any }}>
        <Glow color={col} size={160} style={{ top: -80 }} opacity={0.35} />
        <Text style={{ fontFamily: F.headX, fontSize: 30, color: col }}>{place}</Text>
      </Animated.View>
    </View>
  );
}

export default function Rank() {
  const { t, session } = useApp();
  const [scope, setScope] = useState<Scope>('center');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (sc: Scope = scope) => {
    if (!session) { setRows([]); return; }
    setBusy(true);
    try { setRows(await rpc<Row[]>('app_rank', { p_token: session.token, p_scope: sc })); } catch { setRows([]); }
    setBusy(false);
  }, [session, scope]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const pick = (sc: Scope) => { setScope(sc); setRows(null); load(sc); };
  const top = (rows || []).slice(0, 3), rest = (rows || []).slice(3);
  const meIdx = (rows || []).findIndex((r) => r.me);
  return (
    <Page header={<Header title={t('tab_rank')} sub={t('rTitle')} />} refresh={<RefreshControl refreshing={busy} onRefresh={() => load()} tintColor={C.lime} />}>
      <Mute style={{ fontSize: 13.5 }}>{t('rSub')}</Mute>
      <Segs value={scope} onChange={pick} items={[{ k: 'center', t: t('rCenter') }, { k: 'month', t: t('rMonth') }, { k: 'group', t: t('rGroup') }]} />
      {rows === null ? <Loading /> : !rows.length ? <Empty text={t('rEmpty')} icon="rank" /> : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 14 }}>
            {top[1] ? <Pillar r={top[1]} place={2} h={92} /> : <View style={{ flex: 1 }} />}
            {top[0] ? <Pillar r={top[0]} place={1} h={128} /> : null}
            {top[2] ? <Pillar r={top[2]} place={3} h={70} /> : <View style={{ flex: 1 }} />}
          </View>
          {meIdx >= 3 ? (
            <Card accent={C.lime} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
              <Text style={{ fontFamily: F.mono, color: C.lime, width: 30, fontSize: 16 }}>{meIdx + 1}</Text>
              <Avatar uri={rows[meIdx].av} name={rows[meIdx].name} size={40} ring={C.lime} />
              <T style={{ flex: 1, fontFamily: F.bold, color: C.lime }}>{t('rYou')}</T>
              <Text style={{ fontFamily: F.mono, color: C.lime }}>{rows[meIdx].xp.toLocaleString('ru-RU')}</Text>
            </Card>
          ) : null}
          {rest.length ? (
            <Card style={{ paddingVertical: 4, paddingHorizontal: 12 }}>
              {rest.map((r, k) => (
                <Rise key={k} delay={Math.min(k, 12) * 40}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: k < rest.length - 1 ? 1 : 0, borderBottomColor: C.line }}>
                    <Text style={{ fontFamily: F.mono, color: r.me ? C.lime : C.mute, width: 26 }}>{k + 4}</Text>
                    <Avatar uri={r.av} name={r.name} size={38} ring={r.me ? C.lime : undefined} />
                    <View style={{ flex: 1 }}>
                      <T numberOfLines={1} style={{ fontFamily: r.me ? F.bold : F.semi, color: r.me ? C.lime : C.ink }}>{r.name}</T>
                      {r.lvl ? <Mute style={{ fontSize: 11.5 }}>{t('rLvl', { n: r.lvl })}</Mute> : null}
                    </View>
                    <Text style={{ fontFamily: F.mono, color: r.me ? C.lime : C.ink }}>{r.xp.toLocaleString('ru-RU')}</Text>
                  </View>
                </Rise>
              ))}
            </Card>
          ) : null}
        </>
      )}
      <Mute style={{ fontSize: 12.5, textAlign: 'center' }}>{t('rNote')}</Mute>
    </Page>
  );
}
