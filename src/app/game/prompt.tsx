// Промпт-баттл: 3 раунда, в каждом выбрать лучший промпт. XP и монеты начисляет база (до 5 игр в день).
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { rpc } from '@/lib/api';
import { useApp } from '@/lib/app';
import { PROMPT_ROUNDS } from '@/lib/i18n';
import { Bar, Btn, Card, Chip, Icon, Label, Mute, Num, Tap, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

const N = 3;
const pickRounds = (n: number, total: number) => {
  const idx = Array.from({ length: total }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, n);
};

export default function PromptBattle() {
  const { t, lang, role, session, refreshMe } = useApp();
  const ins = useSafeAreaInsets();
  const [seed, setSeed] = useState(0);
  const order = useMemo(() => pickRounds(N, PROMPT_ROUNDS.ru.length), [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [res, setRes] = useState<null | { rewarded: boolean; xp?: number; coins?: number; reason?: string }>(null);
  const [busy, setBusy] = useState(false);
  const done = res !== null;
  const r = PROMPT_ROUNDS[lang][order[i]];
  const right = picked !== null && picked === r.ok;

  const choose = (k: number) => { if (picked !== null) return; setPicked(k); if (k === r.ok) setCorrect((c) => c + 1); };
  const next = async () => {
    if (i < N - 1) { setI(i + 1); setPicked(null); return; }
    setBusy(true);
    let out: { rewarded: boolean; xp?: number; coins?: number; reason?: string } = { rewarded: false, reason: 'guest' };
    if (role === 'student' && session) {
      try { out = await rpc('app_game', { p_token: session.token, p_game: 'prompt', p_correct: correct, p_total: N }); refreshMe(); }
      catch { out = { rewarded: false, reason: 'offline' }; }
    }
    setRes(out); setBusy(false);
  };
  const again = () => { setSeed(seed + 1); setI(0); setPicked(null); setCorrect(0); setRes(null); };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 18, paddingTop: ins.top + 10, paddingBottom: ins.bottom + 30, gap: 12 }}>
      {!done ? (
        <>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Chip title={`← ${t('exit')}`} onPress={() => router.back()} />
            <Mute style={{ fontSize: 13 }}>{t('round', { i: i + 1, n: N })} · <Text style={{ color: C.lime, fontFamily: F.mono }}>+{correct * 20} XP</Text></Mute>
          </View>
          <Bar pct={((i + (picked !== null ? 1 : 0)) / N) * 100} height={6} />
          <Card fill={C.bg3}>
            <Label>{t('task')}</Label>
            <Text style={{ fontFamily: F.head, color: C.ink, fontSize: 18, lineHeight: 24, marginTop: 6 }}>{r.task}</Text>
            <Mute style={{ fontSize: 14, marginTop: 6 }}>{t('whichPrompt')}</Mute>
          </Card>
          {[r.a, r.b].map((text, k) => {
            const border = picked === null ? C.line : k === r.ok ? C.mint : k === picked ? C.coral : C.line;
            return (
              <Tap key={k} onPress={() => choose(k)} label={text} disabled={picked !== null}>
                <Card accent={border} style={{ backgroundColor: picked !== null && k === r.ok ? C.bg3 : C.bg2 }}>
                  <Text style={{ fontFamily: F.head, fontSize: 11, color: C.mute }}>{k ? t('promptB') : t('promptA')}</Text>
                  <T style={{ marginTop: 6 }}>{text}</T>
                </Card>
              </Tap>
            );
          })}
          {picked !== null ? (
            <>
              <Card accent={right ? C.mint : C.coral}>
                <T style={{ color: right ? C.mint : C.coral, fontFamily: F.bold }}>{right ? t('right') : t('wrong')}</T>
                <T style={{ fontSize: 14, marginTop: 4 }}>{r.why}</T>
              </Card>
              <Btn title={i < N - 1 ? t('nextRound') : t('result')} onPress={next} busy={busy} />
            </>
          ) : null}
        </>
      ) : (
        <View style={{ alignItems: 'stretch', gap: 14, paddingTop: 30 }}>
          <View style={{ width: 110, height: 110, borderRadius: 99, backgroundColor: C.lime, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="rank" color={C.limeInk} size={56} />
          </View>
          <Text style={{ fontFamily: F.headX, color: C.ink, fontSize: 26, textAlign: 'center' }}>{correct === N ? t('perfect') : t('goodGame')}</Text>
          <Mute style={{ textAlign: 'center' }}>{t('correct', { c: correct, n: N })}</Mute>
          {res?.rewarded ? (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Card style={{ flex: 1, alignItems: 'center' }}><Num style={{ color: C.lime }}>+{res.xp}</Num><Mute style={{ fontSize: 12 }}>XP</Mute></Card>
              <Card style={{ flex: 1, alignItems: 'center' }}><Num style={{ color: C.mint }}>+{res.coins}</Num><Mute style={{ fontSize: 12 }}>{t('coinsWord')}</Mute></Card>
            </View>
          ) : <Card><Mute style={{ textAlign: 'center' }}>{res?.reason === 'limit' ? t('limitGame') : res?.reason === 'offline' ? t('offline') : t('guestGame')}</Mute></Card>}
          <Btn title={t('again')} onPress={again} />
          {role === 'student' ? <Btn kind="ghost" title={t('myRank')} onPress={() => router.replace('/rank')} /> : null}
          <Btn kind="ghost" title={t('exit')} onPress={() => router.back()} />
        </View>
      )}
    </ScrollView>
  );
}
