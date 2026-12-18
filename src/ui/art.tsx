// Иллюстрации Zihn AI (векторные, без картинок из интернета): логотип в орбитах, подарочная коробка,
// игровые плитки, календарь пробного урока, медали. Плавно «парят» (анимация).
import { useEffect, useId, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { Glow, NATIVE, usePulse } from './kit';
import { C, F } from './theme';

export function Float({ children, amp = 8, ms = 3200 }: { children: React.ReactNode; amp?: number; ms?: number }) {
  const v = usePulse(ms);
  return <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -amp] }) }] }}>{children}</Animated.View>;
}

function Spin({ children, ms = 24000, rev }: { children: React.ReactNode; ms?: number; rev?: boolean }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: NATIVE }));
    a.start(); return () => a.stop();
  }, [v, ms]);
  return <Animated.View style={{ position: 'absolute', transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: rev ? ['360deg', '0deg'] : ['0deg', '360deg'] }) }] }}>{children}</Animated.View>;
}

/** Логотип в орбитах с точками. */
export function ArtLogo({ size = 260 }: { size?: number }) {
  const r1 = size * 0.42, r2 = size * 0.3;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Glow size={size * 1.3} style={{ left: -size * 0.15, top: -size * 0.15 }} opacity={0.28} />
      <Spin><Svg width={size} height={size}><Circle cx={size / 2} cy={size / 2} r={r1} stroke={C.line} strokeWidth={1.5} fill="none" strokeDasharray="4 8" /><Circle cx={size / 2 + r1} cy={size / 2} r={6} fill={C.lime} /></Svg></Spin>
      <Spin ms={16000} rev><Svg width={size} height={size}><Circle cx={size / 2} cy={size / 2} r={r2} stroke={C.line} strokeWidth={1.5} fill="none" /><Circle cx={size / 2} cy={size / 2 - r2} r={5} fill={C.mint} /><Circle cx={size / 2 - r2} cy={size / 2} r={3.5} fill={C.amber} /></Svg></Spin>
      <Float>
        <View style={{ width: size * 0.38, height: size * 0.38, borderRadius: size * 0.11, backgroundColor: '#1a5c3a', borderWidth: 1, borderColor: '#2a7a52', alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
          <Text style={{ fontFamily: F.logo, color: '#fff', fontSize: size * 0.24, lineHeight: size * 0.3 }}>Z</Text>
          <Text style={{ fontFamily: F.logo, color: C.lime, fontSize: size * 0.1, lineHeight: size * 0.2, marginTop: size * 0.06 }}>ai</Text>
        </View>
      </Float>
    </View>
  );
}

/** Подарочная коробка. open 0..1 — насколько поднята крышка. */
export function GiftBox({ size = 200, lid }: { size?: number; lid?: Animated.Value }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, ''), bx = 'bx' + uid, ld = 'ld' + uid;
  const lidY = lid ? lid.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.55] }) : 0;
  const lidR = lid ? lid.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-24deg'] }) : '0deg';
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 200 200" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={bx} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#2a8a62" /><Stop offset="0.55" stopColor="#0f4a33" /><Stop offset="1" stopColor="#062417" /></LinearGradient>
        </Defs>
        <Rect x="30" y="84" width="140" height="104" rx="14" fill={`url(#${bx})`} stroke="#3aa077" strokeWidth={1.5} />
        <Rect x="88" y="84" width="24" height="104" fill={C.lime} />
        <Rect x="30" y="84" width="140" height="10" fill="#000" opacity={0.25} />
        <Rect x="40" y="100" width="8" height="70" rx="4" fill="#fff" opacity={0.12} />
      </Svg>
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, transform: [{ translateY: lidY as any }, { rotate: lidR as any }] }}>
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <LinearGradient id={ld} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#3aa077" /><Stop offset="1" stopColor="#0f4a33" /></LinearGradient>
          </Defs>
          <Path d="M100 62c-14-24-44-30-46-12-2 16 30 14 46 12zM100 62c14-24 44-30 46-12 2 16-30 14-46 12z" fill={C.lime} />
          <Rect x="22" y="58" width="156" height="32" rx="10" fill={`url(#${ld})`} />
          <Rect x="88" y="58" width="24" height="32" fill={C.lime} />
          <Circle cx="100" cy="62" r="8" fill="#9fd12a" />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Игровые плитки с XP. */
export function ArtGames({ size = 260 }: { size?: number }) {
  const tile = (x: number, y: number, c: string, rot: number, label: string, ink = C.limeInk) => (
    <View style={{ position: 'absolute', left: x, top: y, width: size * 0.36, height: size * 0.36, borderRadius: size * 0.09, backgroundColor: c, transform: [{ rotate: `${rot}deg` }], alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: F.headX, fontSize: size * 0.11, color: ink }}>{label}</Text>
    </View>
  );
  return (
    <View style={{ width: size, height: size }}>
      <Glow size={size * 1.2} style={{ left: -size * 0.1, top: -size * 0.1 }} color={C.mint} opacity={0.22} />
      <Float amp={6}>{tile(size * 0.08, size * 0.12, C.lime, -10, 'XP')}</Float>
      <Float amp={9} ms={2800}>{tile(size * 0.52, size * 0.06, C.mint, 8, '?')}</Float>
      <Float amp={7} ms={3600}>{tile(size * 0.3, size * 0.5, C.bg3, -4, '{ }', C.lime)}</Float>
      <View style={{ position: 'absolute', right: size * 0.04, bottom: size * 0.1, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, backgroundColor: C.amber }}>
        <Text style={{ fontFamily: F.mono, color: C.limeInk }}>+75 XP</Text>
      </View>
    </View>
  );
}

/** Календарь пробного урока с галочкой. */
export function ArtTrial({ size = 260 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Glow size={size * 1.2} style={{ left: -size * 0.1, top: -size * 0.1 }} color={C.lime} opacity={0.2} />
      <Float>
        <Svg width={size * 0.8} height={size * 0.8} viewBox="0 0 200 200">
          <Rect x="24" y="36" width="152" height="140" rx="22" fill={C.bg2} stroke={C.line} strokeWidth="2" />
          <Rect x="24" y="36" width="152" height="40" rx="22" fill={C.lime} />
          <Rect x="24" y="60" width="152" height="16" fill={C.lime} />
          <Rect x="58" y="22" width="10" height="28" rx="5" fill={C.ink} />
          <Rect x="132" y="22" width="10" height="28" rx="5" fill={C.ink} />
          <G opacity={0.35}>{[0, 1, 2, 3].map((i) => [0, 1, 2].map((j) => <Rect key={`${i}${j}`} x={44 + i * 30} y={90 + j * 26} width="18" height="14" rx="4" fill={C.line} />))}</G>
          <Circle cx="140" cy="140" r="34" fill={C.mint} />
          <Path d="M124 140l11 11 21-22" stroke={C.limeInk} strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Float>
      <View style={{ position: 'absolute', left: 6, top: size * 0.12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, backgroundColor: C.amber, transform: [{ rotate: '-8deg' }] }}>
        <Text style={{ fontFamily: F.bold, color: C.limeInk }}>0 сом.</Text>
      </View>
    </View>
  );
}

/** Медаль 1/2/3 места. */
export function Medal({ place, size = 30 }: { place: 1 | 2 | 3; size?: number }) {
  const col = place === 1 ? C.gold : place === 2 ? C.silver : C.bronze;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: col, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#00000033' }}>
      <Text style={{ fontFamily: F.headX, fontSize: size * 0.45, color: C.limeInk }}>{place}</Text>
    </View>
  );
}

/** Конфетти: разлетающиеся кусочки при выигрыше. */
const rnd = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

export function Confetti({ run, count = 26 }: { run: number; count?: number }) {
  const parts = useState(() => [...Array(count)].map((_, i) => ({
    v: new Animated.Value(0), x: (rnd(i, 1) - 0.5) * 340, y: -120 - rnd(i, 2) * 220, r: rnd(i, 3) * 720 - 360,
    c: [C.lime, C.mint, C.amber, C.gold, C.coral, C.blue][i % 6], w: 6 + rnd(i, 4) * 6,
  })))[0];
  useEffect(() => {
    if (!run) return;
    parts.forEach((p) => p.v.setValue(0));
    Animated.stagger(12, parts.map((p) => Animated.timing(p.v, { toValue: 1, duration: 1400 + Math.random() * 500, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }))).start();
  }, [run, parts]);
  if (!run) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '45%' }}>
      {parts.map((p, i) => (
        <Animated.View key={i} style={{ position: 'absolute', width: p.w, height: p.w * 1.6, borderRadius: 2, backgroundColor: p.c,
          opacity: p.v.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
          transform: [
            { translateX: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, p.x] }) },
            { translateY: p.v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, p.y, p.y + 260] }) },
            { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.r}deg`] }) },
          ] }} />
      ))}
    </View>
  );
}
