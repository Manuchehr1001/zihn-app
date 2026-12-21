// Выпускники и отзывы: слайдер на главной. Каждые 3 секунды — следующий слайд, по кругу, с анимацией.
// Число выпускников — из базы (site_stats.finished = 2 первых выпускника + окончившие в системе); без сети — 2.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import { rpc, SITE } from '@/lib/api';
import { useApp } from '@/lib/app';
import { Icon, NATIVE } from '@/ui/kit';
import { C, F } from '@/ui/theme';

const STEP = 3000;
const IMG = {
  grad1: `${SITE}/assets/grads/grad-1.jpg`,
  grad2: `${SITE}/assets/grads/grad-2.jpg`,
  poster: `${SITE}/assets/grads/review-poster.jpg`,
};
const VIDEO = `${SITE}/assets/grads/review-mirmuhammad.mp4`;

const TX = {
  ru: {
    k1: 'Первый выпуск', p1: 'окончили курс и получили сертификат. Гордимся каждым!',
    k2: 'Видео-отзыв', g2: 'Выпускник Zihn AI', watch: 'Смотреть отзыв',
    k3: 'Отзыв студента', q3: 'Ничего не знал — теперь создаю фото, видео и презентации!', c3: 'Выпускник курса «Основы ИИ»',
    full: 'Раньше я почти ничего не знал и даже не умел пользоваться интернетом. Благодаря этому курсу я научился правильно работать с ChatGPT, Gemini и Google Flow и освоил основы Canva для презентаций. Теперь я могу создавать фото, видео и презентации для чего угодно. Спасибо за этот полезный курс!',
    more: 'Читать полностью', less: 'Свернуть',
    k4: 'Следующий выпуск', h4: 'Следующим можете быть вы', p4: 'Запишитесь на курс — и уже через месяц ваш сертификат будет в руках.', b4: 'Выбрать курс',
  },
  tj: {
    k1: 'Хатми аввал', p1: 'курсро хатм карда, шаҳодатнома гирифтанд. Бо ҳар яки онҳо фахр мекунем!',
    k2: 'Видео-фикр', g2: 'Хатмкунандаи Zihn AI', watch: 'Тамошои фикр',
    k3: 'Фикри шогирд', q3: 'Ҳеҷ чиз намедонистам — акнун акс, видео ва презентатсия месозам!', c3: 'Хатмкунандаи курси «Асосҳои ЗС»',
    full: 'Пештар ман қариб ҳеҷ чиз намедонистам ва ҳатто бо интернет кор карда наметавонистам. Ба шарофати ин курс бо ChatGPT, Gemini ва Google Flow дуруст кор карданро омӯхтам ва асосҳои Canva-ро барои сохтани презентатсия аз худ кардам. Акнун барои ҳама чиз акс, видео ва презентатсия сохта метавонам. Ташаккур барои ин курси фоиданок!',
    more: 'Пурра хондан', less: 'Пӯшидан',
    k4: 'Хатми навбатӣ', h4: 'Навбатӣ шумо шуда метавонед', p4: 'Ба курс сабт шавед — пас аз як моҳ шаҳодатнома дар дасти шумо.', b4: 'Интихоби курс',
  },
};

function plural(lang: 'ru' | 'tj', n: number) {
  if (lang === 'tj') return 'хатмкунанда';
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return 'выпускник';
  if (a >= 2 && a <= 4 && (b < 10 || b >= 20)) return 'выпускника';
  return 'выпускников';
}

export function GradsSlider() {
  const { lang } = useApp();
  const L = lang === 'tj' ? 'tj' : 'ru';
  const tx = TX[L];
  const [count, setCount] = useState(2);
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const fade = useState(() => new Animated.Value(1))[0];
  const bar = useState(() => new Animated.Value(0))[0];
  const x0 = useRef(0); // начало свайпа (читается только в обработчиках)
  const N = 4;

  useEffect(() => {
    rpc<{ students?: number; finished?: number }>('site_stats').then((d) => {
      if (d && typeof d.finished === 'number' && d.finished > 0) setCount(d.finished); // база: 2 первых выпускника + окончившие в системе
    }).catch(() => { /* без сети оставляем 2 */ });
  }, []);

  // Смена слайда: плавное появление + полоска прогресса на 3 секунды.
  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start();
    bar.setValue(0);
    if (hold) return;
    const run = Animated.timing(bar, { toValue: 1, duration: STEP, easing: Easing.linear, useNativeDriver: false });
    run.start(({ finished }) => { if (finished) setI((v) => (v + 1) % N); });
    return () => run.stop();
  }, [i, hold, fade, bar]);

  const go = (d: number) => { setHold(false); setI((v) => (v + d + N) % N); };
  const watch = () => { setHold(true); WebBrowser.openBrowserAsync(VIDEO).finally(() => setHold(false)); };

  const tY = fade.interpolate({ inputRange: [0, 1], outputRange: [22, 0] });
  const sc = fade.interpolate({ inputRange: [0, 1], outputRange: [1.06, 1] });

  const slide = () => {
    if (i === 0) return (
      <>
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: sc }] }]}>
          <Image source={{ uri: IMG.grad1 }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
        </Animated.View>
        <View style={st.shade} />
        <Animated.View style={[st.body, { opacity: fade, transform: [{ translateY: tY }] }]}>
          <Text style={st.kick}>{tx.k1}</Text>
          <Text style={st.num}>{count}</Text>
          <Text style={st.h}>{plural(L, count)}</Text>
          <Text style={st.p}>{tx.p1}</Text>
          <View style={{ flexDirection: 'row', marginTop: 4 }}>
            {[IMG.grad1, IMG.grad2].map((u) => <Image key={u} source={{ uri: u }} style={st.ava} contentFit="cover" />)}
          </View>
        </Animated.View>
      </>
    );
    if (i === 1) return (
      <>
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: sc }] }]}>
          <Image source={{ uri: IMG.poster }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" transition={300} />
        </Animated.View>
        <View style={st.shade} />
        <Pressable onPress={watch} accessibilityRole="button" accessibilityLabel={tx.watch} style={st.play}>
          <Icon name="play" size={30} color={C.limeInk} fill={C.limeInk} />
        </Pressable>
        <Animated.View style={[st.body, { opacity: fade, transform: [{ translateY: tY }] }]}>
          <Text style={st.kick}>{tx.k2}</Text>
          <Text style={st.name}>Ғафурзода Мирмуҳаммад</Text>
          <Text style={st.small}>{tx.g2}</Text>
          <Pressable onPress={watch} accessibilityRole="button"><Text style={st.link}>{tx.watch} →</Text></Pressable>
        </Animated.View>
      </>
    );
    if (i === 2) return (
      <Animated.View style={[st.body, { opacity: fade, transform: [{ translateY: tY }] }]}>
        <Text style={st.kick}>{tx.k3}</Text>
        <Icon name="quote" size={34} color={C.lime} width={2.4} />
        <Text style={[st.quote, { fontFamily: L === 'tj' ? F.bold : F.serif }]}>{hold ? tx.full : tx.q3}</Text>
        <Text style={st.stars}>★★★★★</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Image source={{ uri: IMG.grad2 }} style={st.thumb} contentFit="cover" />
          <View style={{ flex: 1 }}>
            <Text style={st.name}>Зубайров Саидабдураҳмон</Text>
            <Text style={st.small}>{tx.c3}</Text>
          </View>
        </View>
        <Pressable onPress={() => setHold((h) => !h)} accessibilityRole="button"><Text style={st.link}>{hold ? tx.less : tx.more} →</Text></Pressable>
      </Animated.View>
    );
    return (
      <Animated.View style={[st.body, { opacity: fade, transform: [{ translateY: tY }] }]}>
        <Text style={st.kick}>{tx.k4}</Text>
        <View style={st.tile}><Icon name="cert" size={30} color={C.lime} /></View>
        <Text style={[st.h, { fontSize: 24 }]}>{tx.h4}</Text>
        <Text style={st.p}>{tx.p4}</Text>
        <Pressable onPress={() => router.navigate('/courses')} accessibilityRole="button" style={st.btn}>
          <Text style={st.btnT}>{tx.b4}</Text>
        </Pressable>
      </Animated.View>
    );
  };

  return (
    <View style={st.wrap}
      // свайп влево/вправо — следующий/предыдущий слайд
      onMoveShouldSetResponder={(e) => Math.abs(e.nativeEvent.pageX - x0.current) > 14}
      onStartShouldSetResponderCapture={(e) => { x0.current = e.nativeEvent.pageX; return false; }}
      onResponderRelease={(e) => { const dx = e.nativeEvent.pageX - x0.current; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); }}
      onResponderTerminationRequest={() => true}>
      {slide()}
      <View style={st.nav}>
        {Array.from({ length: N }).map((_, k) => (
          <Pressable key={k} onPress={() => { setHold(false); setI(k); }} style={st.seg} accessibilityRole="button" accessibilityLabel={`${k + 1}/${N}`}>
            <Animated.View style={[st.segFill, { width: k < i ? '100%' : k === i ? bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) : '0%' }]} />
          </Pressable>
        ))}
      </View>
      <Pressable onPress={() => go(-1)} style={[st.arr, { left: 8 }]} accessibilityLabel="‹" hitSlop={8}><Icon name="back" size={18} color={C.ink} /></Pressable>
      <Pressable onPress={() => go(1)} style={[st.arr, { right: 8 }]} accessibilityLabel="›" hitSlop={8}><Icon name="next" size={18} color={C.ink} /></Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { height: 440, borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(200,245,59,0.45)', backgroundColor: C.bg2 },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(3,16,9,0.55)' },
  body: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 22, gap: 8 },
  kick: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, overflow: 'hidden', backgroundColor: C.lime, color: C.limeInk, fontFamily: F.bold, fontSize: 11.5, letterSpacing: 1, textTransform: 'uppercase' },
  num: { fontFamily: F.mono, fontSize: 96, lineHeight: 100, color: C.lime, letterSpacing: -4 },
  h: { fontFamily: F.head, fontSize: 20, color: C.ink },
  p: { fontFamily: F.body, fontSize: 14.5, lineHeight: 21, color: C.soft },
  ava: { width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: C.lime, marginRight: -10 },
  play: { position: 'absolute', alignSelf: 'center', top: 140, width: 76, height: 76, borderRadius: 38, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: F.bold, fontSize: 17, color: C.ink },
  small: { fontFamily: F.body, fontSize: 12.5, color: C.mute },
  link: { fontFamily: F.bold, fontSize: 14, color: C.lime, textDecorationLine: 'underline', marginTop: 2 },
  quote: { fontSize: 21, lineHeight: 28, color: C.ink },
  stars: { color: C.lime, fontSize: 16, letterSpacing: 3 },
  thumb: { width: 46, height: 46, borderRadius: 14, borderWidth: 2, borderColor: C.lime },
  tile: { width: 60, height: 60, borderRadius: 18, backgroundColor: C.bg3, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  btn: { alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 22, paddingVertical: 13, borderRadius: 999, backgroundColor: C.lime },
  btnT: { fontFamily: F.bold, fontSize: 15, color: C.limeInk },
  nav: { position: 'absolute', top: 14, left: 18, right: 18, flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' },
  segFill: { height: '100%', backgroundColor: C.lime },
  arr: { position: 'absolute', top: '50%', marginTop: -18, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(3,16,9,0.5)', alignItems: 'center', justifyContent: 'center' },
});
