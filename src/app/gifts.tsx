// Подарки: каждые 500 XP — коробка. Нажимаете — коробка трясётся, крышка улетает, вспышка и конфетти,
// появляется купон под защитным слоем: стираете пальцем — видите скидку 5/10/15/20% на курс.
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, ScrollView, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { rpc } from '@/lib/api';
import { useApp, type Coupon } from '@/lib/app';
import { fday } from '@/lib/fmt';
import { Confetti, Float, GiftBox } from '@/ui/art';
import { BackBar, Bar, Btn, Card, Empty, Glow, H1, Label, Mute, NATIVE, Rise, Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';
import { ReviewSheet } from '@/screens/parts';

const PCT_COL: Record<number, string> = { 5: C.mint, 10: C.lime, 15: C.amber, 20: C.gold };

/** Лучи света за открытой коробкой. */
function Rays({ v }: { v: Animated.Value }) {
  const spin = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: NATIVE }));
    a.start(); return () => a.stop();
  }, [spin]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }, { rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
      <Svg width={420} height={420} viewBox="-210 -210 420 420">
        {[...Array(12)].map((_, i) => (
          <Path key={i} d="M0 0 L-16 -210 L16 -210 Z" fill={i % 2 ? C.lime : C.mint} opacity={0.16} transform={`rotate(${i * 30})`} />
        ))}
      </Svg>
    </Animated.View>
  );
}

/** Купон: билет со скидкой. */
function CouponFace({ c, big }: { c: Coupon; big?: boolean }) {
  const { t, lang } = useApp();
  const col = PCT_COL[c.pct] || C.lime;
  return (
    <View style={{ borderRadius: 26, backgroundColor: col, overflow: 'hidden', width: '100%' }}>
      <View style={{ padding: big ? 22 : 18, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.monoM, fontSize: 11, letterSpacing: 1.2, color: C.limeInk, opacity: 0.7 }}>ZIHN AI · {t('couponH').toUpperCase()}</Text>
          <Text style={{ fontFamily: F.semi, fontSize: 14, color: C.limeInk, marginTop: 6 }}>{t('couponFor')}</Text>
        </View>
        <Text style={{ fontFamily: F.headX, fontSize: big ? 58 : 40, lineHeight: big ? 66 : 46, color: C.limeInk, letterSpacing: -2 }}>−{c.pct}%</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.bg, marginLeft: -11 }} />
        <View style={{ flex: 1, borderTopWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(6,33,15,0.3)' }} />
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.bg, marginRight: -11 }} />
      </View>
      <View style={{ padding: big ? 22 : 18, paddingTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View>
          <Text style={{ fontFamily: F.semi, fontSize: 12, color: C.limeInk, opacity: 0.7 }}>{t('couponCode')}</Text>
          <Text style={{ fontFamily: F.mono, fontSize: big ? 22 : 18, color: C.limeInk, letterSpacing: 1 }}>{c.code}</Text>
        </View>
        <Text style={{ fontFamily: F.semi, fontSize: 12.5, color: C.limeInk, opacity: 0.8 }}>{t('couponUntil', { d: fday(lang, c.until) })}</Text>
      </View>
    </View>
  );
}

const COLS = 12, ROWS = 7;

/** Защитный слой: стирается пальцем (клетки исчезают), после 55% — открывается целиком. */
function Scratch({ c, onDone }: { c: Coupon; onDone: () => void }) {
  const { t } = useApp();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [gone, setGone] = useState<Set<number>>(new Set());
  const fade = useState(() => new Animated.Value(1))[0];
  const doneRef = useRef(false);
  const sizeRef = useRef(size);
  useEffect(() => { sizeRef.current = size; }, [size]);
  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: NATIVE }).start(() => onDone());
  }, [fade, onDone]);
  const rub = useCallback((x: number, y: number) => {
    const { w, h } = sizeRef.current; if (!w || !h) return;
    const cw = w / COLS, ch = h / ROWS, cx = Math.floor(x / cw), cy = Math.floor(y / ch);
    setGone((g) => {
      const n = new Set(g);
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
        const X = cx + dx, Y = cy + dy;
        if (X >= 0 && X < COLS && Y >= 0 && Y < ROWS && Math.abs(dx) + Math.abs(dy) <= 2) n.add(Y * COLS + X);
      }
      if (n.size >= COLS * ROWS * 0.55) setTimeout(finish, 0);
      return n;
    });
  }, [finish]);
  // координаты считаем от окна: в вебе locationX отсчитывается от клетки под пальцем, а не от купона
  const box = useRef<any>(null);
  const origin = useRef({ x: 0, y: 0 });
  const at = (e: GestureResponderEvent) => rub(e.nativeEvent.pageX - origin.current.x, e.nativeEvent.pageY - origin.current.y);
  const touch = { onStartShouldSetResponder: () => true, onMoveShouldSetResponder: () => true,
    onResponderGrant: (e: GestureResponderEvent) => {
      const ev = { nativeEvent: { pageX: e.nativeEvent.pageX, pageY: e.nativeEvent.pageY } } as GestureResponderEvent;
      box.current?.measureInWindow((x: number, y: number) => { origin.current = { x, y }; at(ev); });
    },
    onResponderMove: at };
  const onLayout = (e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  return (
    <View style={{ width: '100%' }}>
      <CouponFace c={c} big />
      <Animated.View ref={box as any} onLayout={onLayout} {...touch} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 26, overflow: 'hidden', opacity: fade, flexDirection: 'row', flexWrap: 'wrap' }}>
        {size.w ? [...Array(COLS * ROWS)].map((_, i) => (
          <View key={i} style={{ pointerEvents: 'none', width: size.w / COLS, height: size.h / ROWS, backgroundColor: gone.has(i) ? 'transparent' : ((i + Math.floor(i / COLS)) % 2 ? '#c9d6cf' : '#bccbc3') }} />
        )) : null}
        {size.w ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', opacity: gone.size > 12 ? 0 : 1 }}>
            <Text style={{ fontFamily: F.headX, fontSize: 22, color: '#5d7268' }}>{t('scratchH')}</Text>
            <Text style={{ fontFamily: F.semi, fontSize: 13, color: '#5d7268', marginTop: 6 }}>☝️ {t('scratchHint')}</Text>
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

export default function Gifts() {
  const { t, gifts, session, refreshGifts, role, reviewed } = useApp();
  const ins = useSafeAreaInsets();
  const [phase, setPhase] = useState<'idle' | 'opening' | 'scratch' | 'done'>('idle');
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [confetti, setConfetti] = useState(0);
  const [rv, setRv] = useState(false);
  const shake = useState(() => new Animated.Value(0))[0];
  const lid = useState(() => new Animated.Value(0))[0];
  const glow = useState(() => new Animated.Value(0))[0];
  const rise = useState(() => new Animated.Value(0))[0];
  const step = gifts?.step || 500, xp = gifts?.xp || 0;

  const reset = () => { shake.setValue(0); lid.setValue(0); glow.setValue(0); rise.setValue(0); setPhase('idle'); setCoupon(null); };

  const open = async () => {
    if (!session || phase !== 'idle') return;
    setPhase('opening');
    const req = rpc<{ ok: boolean; id: number; pct: number; code: string }>('app_box_open', { p_token: session.token }).catch(() => null);
    // тряска 1.4 с, свечение нарастает
    Animated.parallel([
      Animated.sequence([...Array(8)].map((_, i) => Animated.timing(shake, { toValue: i % 2 ? -1 : 1, duration: 90 + i * 12, useNativeDriver: NATIVE })).concat([Animated.timing(shake, { toValue: 0, duration: 80, useNativeDriver: NATIVE })])),
      Animated.timing(glow, { toValue: 1, duration: 1400, useNativeDriver: NATIVE }),
    ]).start(async () => {
      const r = await req;
      if (!r?.ok) { reset(); return; }
      const c: Coupon = { id: r.id, code: r.code, pct: r.pct, scratched: false, status: 'new', date: '', until: new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10) };
      setCoupon(c); setConfetti((n) => n + 1);
      Animated.sequence([
        Animated.timing(lid, { toValue: 1, duration: 520, easing: Easing.out(Easing.back(1.6)), useNativeDriver: NATIVE }),
        Animated.timing(rise, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }),
      ]).start(() => setPhase('scratch'));
    });
  };

  const scratched = async () => {
    setPhase('done'); setConfetti((n) => n + 1);
    if (session && coupon) await rpc('app_scratch', { p_token: session.token, p_id: coupon.id }).catch(() => {});
    refreshGifts();
    if (!reviewed.includes(`gift:${coupon?.id}`)) setTimeout(() => setRv(true), 1600);
  };

  const [scratchOld, setScratchOld] = useState<Coupon | null>(null);
  const list = (gifts?.coupons || []);

  if (role !== 'student') {
    return <View style={{ flex: 1, backgroundColor: C.bg, padding: 20, paddingTop: ins.top + 8 }}><BackBar title={t('giftsH')} onBack={() => router.back()} /><Empty text={t('giftLocked')} icon="gift" /></View>;
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: ins.top + 8, paddingBottom: ins.bottom + 40, gap: 16, maxWidth: 620, width: '100%', alignSelf: 'center' }}>
        <BackBar title={t('giftsH')} onBack={() => router.back()} />
        {/* Сцена с коробкой */}
        <View style={{ height: 380, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={{ position: 'absolute', opacity: glow }}><Glow size={460} style={{ left: -230, top: -230 }} opacity={0.5} /></Animated.View>
          <Rays v={lid} />
          {phase === 'idle' || phase === 'opening' || !coupon ? (
            <Tap onPress={gifts?.boxes ? open : undefined} label={t('giftOpen')} disabled={!gifts?.boxes || phase !== 'idle'}>
              <Animated.View style={{ transform: [{ rotate: shake.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] }) }, { scale: glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }] }}>
                <Float amp={gifts?.boxes ? 10 : 0}><GiftBox size={230} lid={lid} /></Float>
              </Animated.View>
            </Tap>
          ) : (
            <Animated.View style={{ width: '100%', opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [120, 0] }) }, { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
              {phase === 'scratch' ? <Scratch c={coupon} onDone={scratched} /> : <CouponFace c={coupon} big />}
            </Animated.View>
          )}
          <Confetti run={confetti} />
        </View>
        {phase === 'done' && coupon ? (
          <Rise style={{ alignItems: 'center', gap: 10 }}>
            <H1 style={{ textAlign: 'center' }}>{t('wow')} −{coupon.pct}%</H1>
            <Mute style={{ textAlign: 'center' }}>{t('couponHow')}</Mute>
            <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
              {gifts?.boxes ? <Btn kind="ghost" title={t('giftOpen')} onPress={reset} style={{ flex: 1 }} /> : null}
              <Btn title={t('enroll')} onPress={() => router.push({ pathname: '/register', params: { mode: 'course' } })} style={{ flex: 1 }} />
            </View>
          </Rise>
        ) : phase === 'idle' ? (
          <View style={{ alignItems: 'center', gap: 10 }}>
            {gifts?.boxes ? (
              <>
                <Text style={{ fontFamily: F.head, fontSize: 22, color: C.ink, textAlign: 'center' }}>{t('giftBoxes', { n: gifts.boxes })}</Text>
                <Btn title={`🎁  ${t('giftOpen')}`} onPress={open} style={{ minWidth: 240 }} />
              </>
            ) : (
              <Card style={{ alignSelf: 'stretch', gap: 10 }}>
                <Mute>{t('giftEvery', { n: step })}</Mute>
                <Bar pct={((xp % step) / step) * 100} />
                <Text style={{ fontFamily: F.mono, color: C.lime }}>{t('giftNext', { x: step - (xp % step) })}</Text>
              </Card>
            )}
          </View>
        ) : null}

        <Label style={{ marginTop: 10 }}>{t('myCoupons')}</Label>
        {!list.length ? <Empty text={t('noCoupons')} icon="gift" /> : list.map((c, i) => (
          <Rise key={c.id} delay={i * 50}>
            <Tap onPress={!c.scratched ? () => setScratchOld(c) : undefined} label={c.code}>
              <View style={{ opacity: c.status === 'new' ? 1 : 0.45 }}>
                {c.scratched ? <CouponFace c={c} /> : (
                  <View style={{ borderRadius: 26, backgroundColor: '#c3d1ca', padding: 24, alignItems: 'center' }}>
                    <Text style={{ fontFamily: F.headX, color: '#5d7268', fontSize: 18 }}>{t('scratchH')}</Text>
                  </View>
                )}
              </View>
              <Text style={{ fontFamily: F.semi, fontSize: 12, color: c.status === 'new' ? C.mint : C.dim, marginTop: 6, marginLeft: 6 }}>
                {c.status === 'new' ? t('cpNew') : c.status === 'used' ? t('cpUsed') : t('cpExpired')}
              </Text>
            </Tap>
          </Rise>
        ))}
      </ScrollView>
      <Modal visible={!!scratchOld} transparent animationType="fade" onRequestClose={() => setScratchOld(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 }}>
          <View style={{ maxWidth: 560, width: '100%', alignSelf: 'center', gap: 14 }}>
            {scratchOld ? <Scratch c={scratchOld} onDone={async () => { if (session) await rpc('app_scratch', { p_token: session.token, p_id: scratchOld.id }).catch(() => {}); setConfetti((n) => n + 1); refreshGifts(); setTimeout(() => setScratchOld(null), 1400); }} /> : null}
            <Btn kind="line" title={t('back')} onPress={() => setScratchOld(null)} />
          </View>
          <Confetti run={confetti} />
        </View>
      </Modal>
      <ReviewSheet open={rv} ctx="gift" refId={String(coupon?.id || '')} title={t('rvGift')} onClose={() => setRv(false)} />
    </View>
  );
}
