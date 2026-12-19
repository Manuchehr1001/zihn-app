// Страница курса: яркая обложка с анимацией, короткие факты, три карточки записи
// (пробный урок, запись на курс, день открытия), программа-таймлайн, итоговый проект, сертификат.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { useApp } from '@/lib/app';
import { cname, fdate, loc } from '@/lib/fmt';
import { WD } from '@/lib/i18n';
import { ActionCard } from '@/screens/parts';
import { B, Card, Icon, Label, Mute, NATIVE, Rise, T, Tap, usePulse, type IconName } from '@/ui/kit';
import { C, F } from '@/ui/theme';

const MONO: Record<string, string> = { ai: 'AI', it: '</>' };

/** Медленно вращающиеся кольца на обложке. */
function Orbits({ color }: { color: string }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: 26000, easing: Easing.linear, useNativeDriver: NATIVE }));
    a.start(); return () => a.stop();
  }, [v]);
  const rot = v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', right: -90, top: -70, width: 300, height: 300, transform: [{ rotate: rot }] }}>
      <Svg width={300} height={300} viewBox="0 0 300 300">
        <Circle cx={150} cy={150} r={140} stroke={color} strokeOpacity={0.18} strokeWidth={2} strokeDasharray="6 10" fill="none" />
        <Circle cx={150} cy={150} r={100} stroke={color} strokeOpacity={0.22} strokeWidth={14} fill="none" />
        <Circle cx={150} cy={10} r={7} fill={color} fillOpacity={0.5} />
        <Circle cx={250} cy={150} r={5} fill={color} fillOpacity={0.4} />
      </Svg>
    </Animated.View>
  );
}

function Fact({ icon, label, value, delay }: { icon: IconName; label: string; value: string; delay: number }) {
  return (
    <Rise delay={delay} style={{ flex: 1 }}>
      <View style={{ paddingVertical: 14, paddingHorizontal: 10, borderRadius: 20, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, gap: 6, alignItems: 'center' }}>
        <Icon name={icon} size={20} color={C.lime} />
        <Text numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 11.5, color: C.mute }}>{label}</Text>
        <B numberOfLines={1} style={{ fontSize: 14 }}>{value}</B>
      </View>
    </Rise>
  );
}

export default function Course() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { catalog, t, lang, L } = useApp();
  const ins = useSafeAreaInsets();
  const bob = usePulse(3400);
  const c: any = (catalog?.courses || []).find((x: any) => String(x.id) === String(id));
  if (!c) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  const s = c.site || {}, prog: string[] = (s.prog && (s.prog[lang]?.length ? s.prog[lang] : s.prog.ru)) || [];
  const col = c.col || C.lime;
  const trialOk = catalog?.trial?.on !== false && (!(catalog?.trial?.courses || []).length || (catalog?.trial?.courses || []).includes(Number(c.id)));
  const op = catalog?.opening;
  const go = (mode: 'trial' | 'course' | 'opening') => router.push({ pathname: '/register', params: { mode, course: String(c.id) } });
  const tags = [(c.cat || 'ai').toUpperCase(), t('fmtOff'), ...(s.online ? [t('fmtOn')] : [])];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: ins.bottom + 36, gap: 14, maxWidth: 620, width: '100%', alignSelf: 'center' }}>
      {/* обложка */}
      <View style={{ backgroundColor: col, paddingTop: ins.top + 10, paddingHorizontal: 20, paddingBottom: 26, borderBottomLeftRadius: 34, borderBottomRightRadius: 34, overflow: 'hidden' }}>
        <Orbits color={C.limeInk} />
        <Tap onPress={() => router.back()} label={t('back')} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(6,33,15,0.12)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="back" size={20} color={C.limeInk} width={2.4} />
        </Tap>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14, marginTop: 18 }}>
          <View style={{ flex: 1 }}>
            <Rise>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                {tags.map((x) => (
                  <View key={x} style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: 'rgba(6,33,15,0.1)' }}>
                    <Text style={{ fontFamily: F.semi, fontSize: 11.5, color: C.limeInk }}>{x}</Text>
                  </View>
                ))}
              </View>
            </Rise>
            <Rise delay={80}>
              <Text style={{ fontFamily: F.headX, fontSize: 30, lineHeight: 36, color: C.limeInk, marginTop: 12, letterSpacing: -0.6 }}>{cname(lang, c)}</Text>
            </Rise>
          </View>
          <Animated.View style={{ transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }, { rotate: '-8deg' }] }}>
            <View style={{ width: 76, height: 76, borderRadius: 24, backgroundColor: C.limeInk, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.headX, fontSize: 22, color: col }}>{MONO[c.cat] || 'AI'}</Text>
            </View>
          </Animated.View>
        </View>
        {s.desc ? <Rise delay={140}><Text style={{ fontFamily: F.med, color: C.limeInk, marginTop: 12, fontSize: 15.5, lineHeight: 22, opacity: 0.9 }}>{loc(lang, s.desc)}</Text></Rise> : null}
      </View>

      <View style={{ paddingHorizontal: 18, gap: 14 }}>
        {/* факты */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Fact icon="calendar" label={t('duration')} value={L.months(c.months || 1)} delay={120} />
          {s.len ? <Fact icon="play" label={t('lessonLen')} value={`${s.len} ${t('min')}`} delay={180} /> : null}
          {(s.days || []).length ? <Fact icon="grid" label={t('days')} value={s.days.map((d: number) => WD[lang][d]).join(' ')} delay={240} /> : null}
        </View>

        {/* запись: три одинаково красивые карточки */}
        {trialOk ? <ActionCard emoji="🎓" label={t('trialL')} title={t('sl4A')} accent={t('sl4B')} sub={t('csTrialSub')} onPress={() => go('trial')} delay={160} /> : null}
        <ActionCard emoji="🚀" color={C.mint} label={t('csEnrollL')} title={t('csEnrollT')} accent={t('csEnrollA')} sub={t('csEnrollSub')} onPress={() => go('course')} delay={220} />
        {op?.open !== false ? (
          <ActionCard emoji="🎉" color={C.gold} label={t('opLabel')} title={t('csOpenT')} accent={t('csOpenA')}
            sub={op?.date ? `${fdate(lang, op.date)}${op.time ? ', ' + op.time : ''} · ${t('csOpenSub')}` : t('csOpenSub')} onPress={() => go('opening')} delay={280} />
        ) : null}

        {s.who ? (
          <Rise delay={200}>
            <Card style={{ flexDirection: 'row', gap: 14 }}>
              <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: C.bg3, alignItems: 'center', justifyContent: 'center' }}><Icon name="user" size={20} color={C.lime} /></View>
              <View style={{ flex: 1 }}><Label>{t('csWho')}</Label><T style={{ marginTop: 4, lineHeight: 21 }}>{loc(lang, s.who)}</T></View>
            </Card>
          </Rise>
        ) : null}

        {/* программа — таймлайн */}
        {prog.length ? (
          <Card style={{ paddingVertical: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <Label>{t('program')}</Label>
              <Mute style={{ fontSize: 12 }}>{prog.length} {t('csSteps')}</Mute>
            </View>
            <View style={{ marginTop: 12 }}>
              {prog.map((p, i) => (
                <Rise key={i} delay={100 + i * 60}>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={{ alignItems: 'center', width: 30 }}>
                      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: i === prog.length - 1 ? col : C.bg3, borderWidth: 1, borderColor: col, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontFamily: F.mono, fontSize: 12, color: i === prog.length - 1 ? C.limeInk : col }}>{i + 1}</Text>
                      </View>
                      {i < prog.length - 1 ? <View style={{ width: 2, flex: 1, minHeight: 14, backgroundColor: C.line }} /> : null}
                    </View>
                    <T style={{ flex: 1, fontSize: 14.5, lineHeight: 20, paddingTop: 5, paddingBottom: 14 }}>{p}</T>
                  </View>
                </Rise>
              ))}
            </View>
          </Card>
        ) : null}

        {s.final ? (
          <Rise delay={120}>
            <View style={{ borderRadius: 24, padding: 18, backgroundColor: C.bg3, borderWidth: 1, borderColor: C.mint, flexDirection: 'row', gap: 14, overflow: 'hidden' }}>
              <View style={{ position: 'absolute', right: -40, bottom: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: C.mint, opacity: 0.12 }} />
              <Text style={{ fontSize: 30 }}>🏆</Text>
              <View style={{ flex: 1 }}><Label style={{ color: C.mint }}>{t('final')}</Label><T style={{ marginTop: 4, lineHeight: 21 }}>{loc(lang, s.final)}</T></View>
            </View>
          </Rise>
        ) : null}

        <Rise delay={160}>
          <View style={{ borderRadius: 24, padding: 18, backgroundColor: '#f6fbf3', flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}><Icon name="cert" size={22} color={C.limeInk} width={2.3} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.head, fontSize: 15, color: '#0d3b25' }}>{t('csCertT')}</Text>
              <Text style={{ fontFamily: F.med, fontSize: 13, color: '#4f7a62', marginTop: 2 }}>{t('csCertP')}</Text>
            </View>
          </View>
        </Rise>
        <Mute style={{ fontSize: 13, textAlign: 'center' }}>{t('priceNote')}</Mute>
      </View>
    </ScrollView>
  );
}
