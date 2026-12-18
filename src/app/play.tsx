// Прохождение уровня игры: квиз (4 ответа, код или эмодзи в вопросе) или «Собери код» (строки по порядку).
// Верный ответ — зелёная вспышка, неверный — встряска и правильный вариант. В конце — XP, конфетти и (иногда) отзыв.
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Animated, Text, View } from 'react-native';

import { rpc } from '@/lib/api';
import { useApp } from '@/lib/app';
import { GAMES, shuffle, type OrderPuzzle, type Q } from '@/lib/games';
import { Confetti } from '@/ui/art';
import { BackBar, Bar, Btn, Card, Glow, H1, Mute, NATIVE, Page, Rise, Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';
import { ReviewSheet } from '@/screens/parts';

function Code({ src }: { src: string }) {
  return (
    <View style={{ borderRadius: 16, backgroundColor: '#020c08', borderWidth: 1, borderColor: C.line, padding: 14 }}>
      <Text style={{ fontFamily: F.monoM, fontSize: 13.5, lineHeight: 20, color: C.mint }}>{src}</Text>
    </View>
  );
}

export default function Play() {
  const { g, l } = useLocalSearchParams<{ g: string; l: string }>();
  const game = GAMES.find((x) => x.id === g) || GAMES[0];
  const level = Math.max(1, Math.min(game.levels.length, Number(l) || 1));
  const { t, lang, session, role, refreshLevels, refreshMe, refreshGifts, reviewed } = useApp();
  const li = lang === 'tj' ? 1 : 0;
  const [attempt, setAttempt] = useState(1);
  const items = game.levels[level - 1];
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const [result, setResult] = useState<null | { passed: boolean; xp?: number; note?: string }>(null);
  const [conf, setConf] = useState(0);
  const [rv, setRv] = useState(false);
  const shake = useState(() => new Animated.Value(0))[0];
  const flash = useState(() => new Animated.Value(0))[0];
  // порядок вариантов перемешан (и строк в «Собери код»)
  const quiz = useMemo(() => (game.kind === 'quiz' ? (items as Q[]).map((q, k) => {
    const idx = shuffle(q.o.map((_, j) => j), attempt * 31 + k + level * 7);
    return { ...q, o: idx.map((j) => q.o[j]), a: idx.indexOf(q.a) };
  }) : []), [game.kind, items, attempt, level]);
  const puzzles = useMemo(() => (game.kind === 'order' ? (items as OrderPuzzle[]).map((p, k) => ({ ...p, mixed: shuffle(p.lines.map((_, j) => j), attempt * 17 + k + level) })) : []), [game.kind, items, attempt, level]);
  const total = game.kind === 'quiz' ? quiz.length : puzzles.length;
  const [seq, setSeq] = useState<number[]>([]);

  const finish = async (ok: number) => {
    const passed = ok * 10 >= total * 7;
    let xp: number | undefined, note: string | undefined;
    if (session && role === 'student') {
      try {
        const r = await rpc<{ rewarded: boolean; xp?: number; reason?: string }>('app_play', { p_token: session.token, p_game: game.id, p_level: level, p_correct: ok, p_total: total });
        if (r.rewarded) xp = r.xp; else if (r.reason === 'limit') note = t('limitGame');
      } catch { /* без XP */ }
      refreshLevels(); refreshMe(); refreshGifts();
    } else note = t('guestGame');
    setResult({ passed, xp, note });
    if (passed) setConf((n) => n + 1);
    if (passed && session && !reviewed.includes(`game:${game.id}`) && level >= 1) setTimeout(() => setRv(true), 1800);
  };

  const answer = (k: number) => {
    if (pick !== null) return;
    setPick(k);
    const ok = k === quiz[i].a;
    if (ok) { setRight((r) => r + 1); flash.setValue(1); Animated.timing(flash, { toValue: 0, duration: 700, useNativeDriver: NATIVE }).start(); }
    else Animated.sequence([...Array(6)].map((_, j) => Animated.timing(shake, { toValue: j % 2 ? -1 : 1, duration: 55, useNativeDriver: NATIVE })).concat([Animated.timing(shake, { toValue: 0, duration: 55, useNativeDriver: NATIVE })])).start();
  };
  const next = () => {
    const ok = right;
    if (i + 1 >= total) { finish(ok); return; }
    setI(i + 1); setPick(null); setSeq([]);
  };
  const checkOrder = () => {
    const p = puzzles[i];
    const ok = seq.length === p.lines.length && seq.every((v, k) => v === k);
    setPick(ok ? 1 : 0);
    if (ok) { setRight((r) => r + 1); flash.setValue(1); Animated.timing(flash, { toValue: 0, duration: 700, useNativeDriver: NATIVE }).start(); }
    else Animated.sequence([...Array(6)].map((_, j) => Animated.timing(shake, { toValue: j % 2 ? -1 : 1, duration: 55, useNativeDriver: NATIVE })).concat([Animated.timing(shake, { toValue: 0, duration: 55, useNativeDriver: NATIVE })])).start();
  };
  const restart = () => { setAttempt((a) => a + 1); setI(0); setPick(null); setRight(0); setResult(null); setSeq([]); };

  const header = <BackBar title={`${t(game.name)} · ${t('lvl', { n: level })}`} onBack={() => router.back()} />;

  if (result) {
    return (
      <Page bottom={40} header={header}>
        <View style={{ alignItems: 'center', gap: 12, marginTop: 20 }}>
          <Glow color={result.passed ? C.lime : C.amber} size={380} style={{ top: -80 }} opacity={0.35} />
          <Rise><Text style={{ fontSize: 72 }}>{result.passed ? (right === total ? '🏆' : '🎉') : '💪'}</Text></Rise>
          <Rise delay={100}><H1 style={{ textAlign: 'center' }}>{result.passed ? t('lvlPassed') : t('lvlFail')}</H1></Rise>
          <Rise delay={180}><Mute style={{ fontSize: 16 }}>{t('correct', { c: right, n: total })}</Mute></Rise>
          {result.xp ? (
            <Rise delay={260}>
              <View style={{ paddingHorizontal: 22, paddingVertical: 10, borderRadius: 99, backgroundColor: C.lime }}>
                <Text style={{ fontFamily: F.mono, fontSize: 24, color: C.limeInk }}>{t('plusXp', { x: result.xp })}</Text>
              </View>
            </Rise>
          ) : null}
          {result.note ? <Mute style={{ textAlign: 'center', fontSize: 13 }}>{result.note}</Mute> : null}
        </View>
        <View style={{ gap: 10, marginTop: 20 }}>
          {result.passed && level < game.levels.length ? <Btn title={`${t('nextLvl')}  →`} onPress={() => router.replace({ pathname: '/play', params: { g: game.id, l: String(level + 1) } })} /> : null}
          <Btn kind={result.passed ? 'ghost' : 'main'} title={t('tryAgain')} onPress={restart} />
          <Btn kind="line" title={t('exit')} onPress={() => router.back()} />
        </View>
        <Confetti run={conf} />
        <ReviewSheet open={rv} ctx="game" refId={game.id} title={t('rvGame')} onClose={() => setRv(false)} />
      </Page>
    );
  }

  const q = quiz[i], p = puzzles[i];
  return (
    <Page bottom={40} header={header}>
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Mute style={{ fontSize: 13 }}>{t('qOf', { i: i + 1, n: total })}</Mute>
          <Text style={{ fontFamily: F.mono, color: game.color, fontSize: 13 }}>✓ {right}</Text>
        </View>
        <Bar pct={(i / total) * 100} height={6} color={game.color} />
      </View>
      <Animated.View style={{ gap: 14, transform: [{ translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-10, 10] }) }] }}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -20, right: -20, top: -20, bottom: -20, borderRadius: 30, backgroundColor: C.mint, opacity: flash.interpolate({ inputRange: [0, 1], outputRange: [0, 0.18] }) }} />
        {game.kind === 'quiz' && q ? (
          <Rise key={`${attempt}-${i}`}>
            <Card style={{ gap: 14, alignItems: 'stretch' }}>
              {q.big ? <Text style={{ fontSize: game.id === 'emoji' ? 64 : 44, textAlign: 'center' }}>{q.big}</Text> : null}
              <Text style={{ fontFamily: F.headM, fontSize: 19, lineHeight: 26, color: C.ink, textAlign: q.big ? 'center' : 'left' }}>{q.q[li]}</Text>
              {q.code ? <Code src={q.code} /> : null}
            </Card>
            <View style={{ gap: 10, marginTop: 14 }}>
              {q.o.map((o, k) => {
                const isRight = pick !== null && k === q.a, isWrong = pick === k && k !== q.a;
                return (
                  <Tap key={k} onPress={() => answer(k)} label={o} disabled={pick !== null && !isRight && !isWrong}
                    style={{ minHeight: 56, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12,
                      backgroundColor: isRight ? C.mint : isWrong ? C.coral : C.bg2, borderWidth: 1, borderColor: isRight ? C.mint : isWrong ? C.coral : C.line }}>
                    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: isRight || isWrong ? 'rgba(0,0,0,0.15)' : C.bg3, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontFamily: F.mono, fontSize: 12, color: isRight || isWrong ? C.limeInk : C.mute }}>{'ABCD'[k]}</Text>
                    </View>
                    <Text style={{ flex: 1, fontFamily: /[<{(=;]/.test(o) ? F.monoM : F.semi, fontSize: 15, color: isRight || isWrong ? C.limeInk : C.ink }}>{o}</Text>
                    {isRight ? <Text style={{ fontSize: 18 }}>✓</Text> : null}
                  </Tap>
                );
              })}
            </View>
          </Rise>
        ) : null}
        {game.kind === 'order' && p ? (
          <Rise key={`${attempt}-${i}`} style={{ gap: 12 }}>
            <Card style={{ gap: 6 }}>
              <Text style={{ fontFamily: F.headM, fontSize: 18, color: C.ink }}>{p.title[li]}</Text>
              <Mute style={{ fontSize: 13 }}>{t('tapOrder')}</Mute>
            </Card>
            <View style={{ minHeight: 60, borderRadius: 18, backgroundColor: '#020c08', borderWidth: 1, borderColor: pick === null ? C.line : pick ? C.mint : C.coral, padding: 12, gap: 6 }}>
              {seq.map((k, n) => <Text key={n} style={{ fontFamily: F.monoM, fontSize: 13.5, color: pick === null ? C.mint : pick ? C.mint : (k === n ? C.mint : C.coral) }}>{p.lines[k]}</Text>)}
            </View>
            <View style={{ gap: 8 }}>
              {p.mixed.filter((k) => !seq.includes(k)).map((k) => (
                <Tap key={k} onPress={() => pick === null && setSeq((s) => [...s, k])} label={p.lines[k]}
                  style={{ borderRadius: 14, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 12 }}>
                  <Text style={{ fontFamily: F.monoM, fontSize: 13.5, color: C.ink }}>{p.lines[k]}</Text>
                </Tap>
              ))}
            </View>
            {pick === 0 ? <View style={{ gap: 6 }}><Mute style={{ fontSize: 13 }}>✓</Mute><View style={{ borderRadius: 14, backgroundColor: '#020c08', padding: 12 }}>{p.lines.map((x, n) => <Text key={n} style={{ fontFamily: F.monoM, fontSize: 13, color: C.mint }}>{x}</Text>)}</View></View> : null}
            {pick === null ? (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Btn kind="line" title={t('reset')} onPress={() => setSeq([])} style={{ flex: 1 }} />
                <Btn title={t('checkIt')} disabled={seq.length !== p.lines.length} onPress={checkOrder} style={{ flex: 2 }} />
              </View>
            ) : null}
          </Rise>
        ) : null}
      </Animated.View>
      {pick !== null ? <Btn title={i + 1 >= total ? t('result') : `${t('nextRound')}  →`} onPress={next} /> : null}
      <Confetti run={conf} />
    </Page>
  );
}

