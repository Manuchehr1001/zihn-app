// Zihn Club: клубная карта, как получить монеты, обмен монет на награды.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { rpc } from '@/lib/api';
import { useApp } from '@/lib/app';
import { Header } from '@/ui/Header';
import { B, Btn, Card, Mute, Note, Page, T, H2 } from '@/ui/kit';
import { C, F } from '@/ui/theme';

type Reward = { id: string; cost: number; name: { ru: string; tj?: string } };

export default function Club() {
  const { t, lang, role, me, session, refreshMe } = useApp();
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState('');
  useFocusEffect(useCallback(() => { rpc<Reward[]>('app_rewards_list').then(setRewards).catch(() => {}); setToast(''); }, []));
  const coins = me?.coins ?? 0, member = role === 'student' || role === 'parent';
  const holder = role === 'parent' ? session?.kidName : session?.name;
  const redeem = async (r: Reward) => {
    if (!session) return;
    setBusy(r.id);
    try {
      const res = await rpc<{ ok: boolean }>('app_redeem', { p_token: session.token, p_reward: r.id });
      setToast(res.ok ? t('redeemed', { r: r.name[lang] || r.name.ru }) : t('notEnough'));
      refreshMe();
    } catch { setToast(t('offline')); }
    setBusy('');
  };
  return (
    <Page header={<Header title="Zihn Club" />}>
      <View style={{ borderRadius: 24, padding: 22, backgroundColor: C.lime, height: 200, overflow: 'hidden' }}>
        <Svg width={220} height={220} viewBox="0 0 100 100" style={{ position: 'absolute', right: -50, top: -40, opacity: 0.14 }}>
          <Circle cx={50} cy={50} r={46} fill="none" stroke={C.limeInk} strokeWidth={6} />
          <Circle cx={50} cy={50} r={28} fill="none" stroke={C.limeInk} strokeWidth={6} />
        </Svg>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: F.headX, fontSize: 20, color: C.limeInk }}>ZIHN CLUB</Text>
          <Text style={{ fontFamily: F.logo, fontSize: 28, color: C.limeInk }}>Z<Text style={{ fontSize: 14 }}>ai</Text></Text>
        </View>
        <Text style={{ fontFamily: F.semi, fontSize: 13, color: C.limeInk, opacity: 0.75, marginTop: 30 }}>{member ? t('clubMember') : t('clubGuest')}</Text>
        <Text style={{ fontFamily: F.head, fontSize: 20, color: C.limeInk }} numberOfLines={1}>{member ? holder : t('clubBecome')}</Text>
        {member ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
            <Text style={{ fontFamily: F.mono, color: C.limeInk }}>№ Z-{String(session?.studentId || 0).slice(-4).padStart(4, '0')}</Text>
            <Text style={{ fontFamily: F.mono, color: C.limeInk }}>{coins} {t('coins')}</Text>
          </View>
        ) : null}
      </View>
      <Card>
        <B>{t('howCoins')}</B>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, rowGap: 8 }}>
          {[[t('cAtt'), '+10'], [t('cHw'), '+20'], [t('cGame'), '+10'], [t('cFriend'), '+200']].map(([a, b]) => (
            <Mute key={a} style={{ width: '50%', fontSize: 14 }}>{a} <Text style={{ fontFamily: F.mono, color: C.lime }}>{b}</Text></Mute>
          ))}
        </View>
      </Card>
      <H2 style={{ fontSize: 16, marginTop: 4 }}>{t('rewards')}</H2>
      {role === 'parent' ? <Mute style={{ fontSize: 13 }}>{t('clubOnlyStudents')}</Mute> : null}
      {rewards.map((r) => {
        const can = role === 'student' && coins >= r.cost;
        return (
          <Card key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
            <View style={{ flex: 1 }}><T style={{ fontFamily: F.semi }}>{r.name[lang] || r.name.ru}</T><Text style={{ fontFamily: F.mono, color: C.lime, fontSize: 13 }}>{r.cost} {t('coins')}</Text></View>
            {role === 'student' ? <Btn kind={can ? 'main' : 'ghost'} title={can ? t('redeem') : t('save')} onPress={can ? () => redeem(r) : undefined} disabled={!can} busy={busy === r.id} style={{ minHeight: 40 }} /> : null}
          </Card>
        );
      })}
      {toast ? <Note text={toast} /> : null}
    </Page>
  );
}
