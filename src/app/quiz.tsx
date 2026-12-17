// Тест «Какой курс вам подходит?» — 4 вопроса, как на сайте и в боте.
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/lib/app';
import { cname, loc } from '@/lib/fmt';
import { QUIZ } from '@/lib/i18n';
import { Bar, Btn, Card, Chip, H1, Mute, Tap, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function Quiz() {
  const { t, lang, catalog } = useApp();
  const ins = useSafeAreaInsets();
  const Q = QUIZ[lang];
  const [i, setI] = useState(0);
  const [score, setScore] = useState<Record<string, number>>({});
  const done = i >= Q.length;
  const pick = (w: Record<string, number>) => {
    const sc = { ...score };
    for (const [k, v] of Object.entries(w)) sc[k] = (sc[k] || 0) + v;
    setScore(sc); setI(i + 1);
  };
  const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0]?.[0] || 'ai';
  const c: any = (catalog?.courses || []).find((x: any) => x.site?.key === best);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 18, paddingTop: ins.top + 10, paddingBottom: ins.bottom + 30, gap: 12 }}>
      <Chip title={`← ${t('back')}`} onPress={() => router.back()} />
      <H1 style={{ fontSize: 24, lineHeight: 30 }}>{t('quizTitle')}</H1>
      {!done ? (
        <>
          <Mute>{t('quizQ', { i: i + 1, n: Q.length })}</Mute>
          <Bar pct={(i / Q.length) * 100} height={6} />
          <Card fill={C.bg3}><Text style={{ fontFamily: F.head, color: C.ink, fontSize: 19, lineHeight: 25 }}>{Q[i].q}</Text></Card>
          {Q[i].o.map(([label, w], j) => (
            <Tap key={j} onPress={() => pick(w)} label={label}><Card><T style={{ fontFamily: F.semi }}>{label}</T></Card></Tap>
          ))}
        </>
      ) : (
        <>
          <Mute>{t('quizRes')}</Mute>
          {c ? (
            <Card fill={c.col || C.lime}>
              <Text style={{ fontFamily: F.headX, fontSize: 24, color: C.limeInk }}>{cname(lang, c)}</Text>
              <Text style={{ fontFamily: F.med, color: C.limeInk, marginTop: 8, lineHeight: 21 }}>{loc(lang, c.site?.desc)}</Text>
            </Card>
          ) : null}
          {c ? <Btn title={t('open')} onPress={() => router.replace({ pathname: '/course/[id]', params: { id: String(c.id) } })} /> : null}
          <Btn kind="ghost" title={t('quizAgain')} onPress={() => { setI(0); setScore({}); }} />
          <View />
        </>
      )}
    </ScrollView>
  );
}
