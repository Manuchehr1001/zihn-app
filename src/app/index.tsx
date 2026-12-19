// Первый экран: слайды о приложении (один раз), затем «Кто вы?». Если вход уже есть — сразу в приложение.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, Text, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/lib/app';
import type { Key } from '@/lib/i18n';
import { ArtGames, ArtLogo, ArtTrial, GiftBox, Float } from '@/ui/art';
import { Btn, Chip, Glow, Label, Mute, Rise, Tap, T, Wordmark } from '@/ui/kit';
import { C, F } from '@/ui/theme';

const SLIDES = ['1', '2', '3', '4'] as const;

function Headline({ a, b, c, size = 34 }: { a: string; b: string; c: string; size?: number }) {
  return (
    <Text style={{ fontFamily: F.head, fontSize: size, lineHeight: size * 1.18, color: C.ink, letterSpacing: -0.8 }}>
      {a}<Text style={{ fontFamily: F.serif, color: C.lime, fontSize: size * 1.12 }}>{b}</Text>{c}
    </Text>
  );
}

function Slides({ onDone }: { onDone: () => void }) {
  const { t } = useApp();
  const { width } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const w = Math.min(width, 560);
  const [i, setI] = useState(0);
  const ref = useRef<any>(null);
  const x = useState(() => new Animated.Value(0))[0];
  const go = (n: number) => { if (n >= SLIDES.length) { onDone(); return; } ref.current?.scrollTo({ x: n * w, animated: true }); setI(n); };
  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => setI(Math.round(e.nativeEvent.contentOffset.x / w));
  const art = [<ArtLogo key="a" size={250} />, <ArtGames key="b" size={250} />, <Float key="c"><GiftBox size={220} /></Float>, <ArtTrial key="d" size={250} />];
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center' }}>
      <View style={{ width: w, flex: 1, paddingTop: ins.top + 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24 }}>
          <Wordmark size={24} />
          <Tap onPress={onDone} label={t('skip')}><Mute style={{ fontFamily: F.semi }}>{t('skip')}</Mute></Tap>
        </View>
        <Animated.ScrollView ref={ref as any} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onEnd}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: false })} scrollEventThrottle={16} style={{ flex: 1 }}>
          {SLIDES.map((n, k) => (
            <View key={n} style={{ width: w, paddingHorizontal: 24, justifyContent: 'center' }}>
              <View style={{ alignItems: 'center', marginBottom: 26 }}>{art[k]}</View>
              <Label>{t(('sl' + n + 'L') as Key)}</Label>
              <View style={{ marginTop: 10 }}>
                <Headline a={t(('sl' + n + 'A') as Key)} b={t(('sl' + n + 'B') as Key)} c={t(('sl' + n + 'C') as Key)} />
              </View>
              <Mute style={{ marginTop: 14, fontSize: 16, lineHeight: 24 }}>{t(('sl' + n + 'P') as Key)}</Mute>
            </View>
          ))}
        </Animated.ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: ins.bottom + 24, paddingTop: 12 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {SLIDES.map((_, k) => (
              <Animated.View key={k} style={{ height: 8, borderRadius: 4, backgroundColor: C.lime,
                width: x.interpolate({ inputRange: [(k - 1) * w, k * w, (k + 1) * w], outputRange: [8, 26, 8], extrapolate: 'clamp' }),
                opacity: x.interpolate({ inputRange: [(k - 1) * w, k * w, (k + 1) * w], outputRange: [0.35, 1, 0.35], extrapolate: 'clamp' }) }} />
            ))}
          </View>
          <Btn title={i === SLIDES.length - 1 ? t('start') : t('nextSl') + '  →'} onPress={() => go(i + 1)} style={{ minWidth: 140 }} />
        </View>
      </View>
    </View>
  );
}

export default function Welcome() {
  const { role, t, lang, setLang, enterGuest, sessions, switchTo, intro, setIntro } = useApp();
  const ins = useSafeAreaInsets();
  useEffect(() => { if (role) router.replace('/home'); }, [role]);
  if (!intro && !sessions.length) return <Slides onDone={() => setIntro(true)} />;
  const go = (r: 'student' | 'parent' | 'teacher' | 'staff') => router.push({ pathname: '/login', params: { role: r } });
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: ins.top + 24, paddingBottom: ins.bottom + 28, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
      <Glow size={460} style={{ top: -120, right: -200 }} opacity={0.2} />
      <Rise><Wordmark size={30} /></Rise>
      <Rise delay={80}>
        <View style={{ marginTop: 26 }}>
          <Headline a={t('heroA')} b={t('heroB')} c="" size={30} />
        </View>
      </Rise>
      <Rise delay={160}><Mute style={{ marginTop: 14, fontSize: 16, lineHeight: 24 }}>{t('heroSub')}</Mute></Rise>
      <View style={{ flex: 1, minHeight: 28 }} />
      {sessions.length ? (
        <View style={{ gap: 8, marginBottom: 18 }}>
          {sessions.map((s, i) => (
            <Tap key={s.token} onPress={() => switchTo(i)} label={s.name}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderRadius: 20, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.lime }}>
              <View><T style={{ fontFamily: F.semi }}>{s.ui === 'parent' && s.kidName ? s.kidName : s.name}</T><Mute style={{ fontSize: 13 }}>{t(('r_' + s.role) as any)}</Mute></View>
              <Text style={{ color: C.lime, fontSize: 18 }}>→</Text>
            </Tap>
          ))}
        </View>
      ) : null}
      <Rise delay={240}>
        <Label style={{ marginBottom: 12 }}>{t('whoAreYou')}</Label>
        <View style={{ gap: 10 }}>
          <Btn title={`${t('iStudent')}  →`} onPress={() => go('student')} />
          <Btn kind="ghost" title={t('signUp')} onPress={() => router.push('/signup')} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn kind="line" title={t('iParent')} onPress={() => go('parent')} style={{ flex: 1 }} />
            <Btn kind="line" title={t('iTeacher')} onPress={() => go('teacher')} style={{ flex: 1 }} />
          </View>
          <Btn kind="line" icon="key" title={t('iStaff')} onPress={() => go('staff')} />
          <Btn kind="line" title={`${t('iGuest')}  →`} onPress={enterGuest} />
        </View>
      </Rise>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 20 }}>
        <Chip title="Русский" on={lang === 'ru'} onPress={() => setLang('ru')} />
        <Chip title="Тоҷикӣ" on={lang === 'tj'} onPress={() => setLang('tj')} />
      </View>
    </ScrollView>
  );
}
