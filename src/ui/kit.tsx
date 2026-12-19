// Базовые элементы интерфейса Zihn AI: текст, карточки, кнопки, метки, полоски прогресса, логотип, иконки,
// аватарки и плавные анимации появления (встроенный Animated — одинаково работает в вебе и на телефоне).
import { Image } from 'expo-image';
import { useEffect, useId, useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View,
  type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { C, F, R } from './theme';

export const NATIVE = Platform.OS !== 'web';

type TP = { children?: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number };
export const H1 = ({ children, style, numberOfLines }: TP) => <Text numberOfLines={numberOfLines} style={[s.h1, { fontFamily: F.head }, style]}>{children}</Text>;
export const H2 = ({ children, style, numberOfLines }: TP) => <Text numberOfLines={numberOfLines} style={[s.h2, { fontFamily: F.head }, style]}>{children}</Text>;
export const H3 = ({ children, style, numberOfLines }: TP) => <Text numberOfLines={numberOfLines} style={[s.h3, { fontFamily: F.headM }, style]}>{children}</Text>;
/** Акцентное слово курсивом с засечками, как «ai» в логотипе. */
export const Serif = ({ children, style }: TP) => <Text style={[{ fontFamily: F.serif, color: C.lime }, style]}>{children}</Text>;
export const T = ({ children, style, numberOfLines }: TP) => <Text numberOfLines={numberOfLines} style={[s.t, style]}>{children}</Text>;
export const Mute = ({ children, style, numberOfLines }: TP) => <Text numberOfLines={numberOfLines} style={[s.t, s.mute, style]}>{children}</Text>;
export const B = ({ children, style, numberOfLines }: TP) => <Text numberOfLines={numberOfLines} style={[s.t, s.b, style]}>{children}</Text>;
export const Num = ({ children, style }: TP) => <Text style={[s.num, style]}>{children}</Text>;
export const Label = ({ children, style }: TP) => <Text style={[s.label, style]}>{children}</Text>;

/** Плавное появление: снизу вверх с прозрачностью. delay — для «лесенки» в списках. */
export function Rise({ children, delay = 0, style, from = 18 }: { children?: ReactNode; delay?: number; style?: StyleProp<ViewStyle>; from?: number }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 520, delay, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** Бесконечная «пульсация» 0→1→0 (для свечения, подсказок). */
export function usePulse(ms = 1800) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: ms / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      Animated.timing(v, { toValue: 0, duration: ms / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
    ]));
    a.start();
    return () => a.stop();
  }, [v, ms]);
  return v;
}

/** Мягкое свечение лаймом/мятой за блоком (как на сайте). */
export function Glow({ color = C.lime, size = 320, style, opacity = 0.22 }: { color?: string; size?: number; style?: StyleProp<ViewStyle>; opacity?: number }) {
  const id = 'glow' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export function Card({ children, style, accent, fill }: { children?: ReactNode; style?: StyleProp<ViewStyle>; accent?: string; fill?: string }) {
  return <View style={[s.card, fill ? { backgroundColor: fill, borderColor: fill } : null, accent ? { borderColor: accent } : null, style]}>{children}</View>;
}

export function Tap({ children, onPress, style, label, disabled }: {
  children?: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; label?: string; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [style, pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }, disabled && { opacity: 0.45 }]}>
      {children}
    </Pressable>
  );
}

export function Btn({ title, onPress, kind = 'main', style, busy, disabled, icon, small }: {
  title: string; onPress?: () => void; kind?: 'main' | 'ghost' | 'dark' | 'line'; style?: StyleProp<ViewStyle>;
  busy?: boolean; disabled?: boolean; icon?: ReactNode | IconName; small?: boolean;
}) {
  const main = kind === 'main', dark = kind === 'dark', line = kind === 'line';
  return (
    <Tap onPress={onPress} disabled={disabled || busy} label={title}
      style={[s.btn, small && { minHeight: 40, paddingHorizontal: 14 }, main ? s.btnMain : dark ? s.btnDark : line ? s.btnLine : s.btnGhost, style]}>
      {busy ? <ActivityIndicator color={main ? C.limeInk : C.lime} /> : (
        <View style={s.row}>
          {typeof icon === 'string' ? <Icon name={icon as IconName} size={small ? 16 : 19} color={main ? C.limeInk : C.lime} width={2.3} /> : icon}
          <Text style={[s.btnText, small && { fontSize: 14 }, { color: main ? C.limeInk : dark ? C.lime : C.ink }]}>{title}</Text>
        </View>
      )}
    </Tap>
  );
}

export function Chip({ title, on, onPress, style, color }: { title: string; on?: boolean; onPress?: () => void; style?: StyleProp<ViewStyle>; color?: string }) {
  const body = (
    <View style={[s.chip, on && s.chipOn, style]}>
      <Text style={[s.chipText, on && { color: C.limeInk }, color && !on ? { color } : null]}>{title}</Text>
    </View>
  );
  return onPress ? <Tap onPress={onPress} label={title}>{body}</Tap> : body;
}

/** Переключатель-сегменты (как вкладки на сайте). */
export function Segs<K extends string>({ items, value, onChange, style }: { items: { k: K; t: string }[]; value: K; onChange: (k: K) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', padding: 4, borderRadius: 18, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, gap: 4 }, style]}>
      {items.map((it) => {
        const on = it.k === value;
        return (
          <Tap key={it.k} onPress={() => onChange(it.k)} label={it.t}
            style={{ flex: 1, minHeight: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.lime : 'transparent', paddingHorizontal: 6 }}>
            <Text numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 14, color: on ? C.limeInk : C.mute }}>{it.t}</Text>
          </Tap>
        );
      })}
    </View>
  );
}

/** Полоска прогресса, заполняется с анимацией. */
export function Bar({ pct, height = 10, color = C.lime }: { pct: number; height?: number; color?: string }) {
  const v = useState(() => new Animated.Value(0))[0];
  const p = Math.max(0, Math.min(100, pct || 0));
  useEffect(() => { Animated.timing(v, { toValue: p, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [v, p]);
  return (
    <View style={[s.bar, { height }]}>
      <Animated.View style={{ width: v.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), height: '100%', borderRadius: 99, backgroundColor: color }} />
    </View>
  );
}

/** Кольцо прогресса с числом в центре. */
export function Ring({ pct, size = 64, color = C.lime, children }: { pct: number; size?: number; color?: string; children?: ReactNode }) {
  const r = (size - 8) / 2, len = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct || 0));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.bg3} strokeWidth={6} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={6} fill="none" strokeLinecap="round"
          strokeDasharray={`${len}`} strokeDashoffset={len * (1 - p / 100)} />
      </Svg>
      {children}
    </View>
  );
}

export function Logo({ size = 38 }: { size?: number }) {
  return (
    <View style={[s.logo, { width: size, height: size, borderRadius: size * 0.3 }]}>
      <Text style={{ fontFamily: F.logo, color: '#fff', fontSize: size * 0.58, lineHeight: size * 0.8 }}>Z</Text>
      <Text style={{ fontFamily: F.logo, color: C.lime, fontSize: size * 0.28, lineHeight: size * 0.8 }}>ai</Text>
    </View>
  );
}

/** Полный логотип «Zihn ai» как на сайте. */
export function Wordmark({ size = 26 }: { size?: number }) {
  return (
    <Text style={{ fontFamily: F.logo, color: C.ink, fontSize: size, lineHeight: size * 1.25 }}>
      Zihn<Text style={{ color: C.lime, fontSize: size * 0.5 }}> ai</Text>
    </Text>
  );
}

const initials = (n?: string) => String(n || '?').trim().split(/\s+/).map((x) => x[0] || '').join('').slice(0, 2).toUpperCase();
const AV_COLORS = [C.lime, C.mint, C.amber, C.blue, C.coral];

/** Фото профиля или инициалы на цветном круге. */
export function Avatar({ uri, name, size = 44, ring }: { uri?: string | null; name?: string; size?: number; ring?: string }) {
  const col = AV_COLORS[(name || '').length % AV_COLORS.length];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: C.bg3,
      borderWidth: ring ? 2.5 : 1, borderColor: ring || C.line, alignItems: 'center', justifyContent: 'center' }}>
      {uri ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} />
        : <Text style={{ fontFamily: F.bold, color: col, fontSize: size * 0.36 }}>{initials(name)}</Text>}
    </View>
  );
}

export function Stars({ value, size = 16, onChange }: { value: number; size?: number; onChange?: (v: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: size * 0.25 }}>
      {[1, 2, 3, 4, 5].map((i) => {
        const star = <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={ICONS.club} fill={i <= value ? C.gold : 'none'} stroke={i <= value ? C.gold : C.dim} strokeWidth={1.8} strokeLinejoin="round" /></Svg>;
        return onChange ? <Tap key={i} onPress={() => onChange(i)} label={`${i}`} style={{ padding: 2 }}>{star}</Tap> : <View key={i}>{star}</View>;
      })}
    </View>
  );
}

export const ICONS = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  courses: 'M2 8l10-5 10 5-10 5zM6 10v5c3 3 9 3 12 0v-5',
  games: 'M6 9h12a4 4 0 0 1 0 8c-1.5 0-2.3-1-3-2H9c-.7 1-1.5 2-3 2a4 4 0 0 1 0-8zM8 11v3M6.5 12.5h3M15.5 12h.01M17.5 14h.01',
  rank: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4',
  club: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z',
  journal: 'M9 4h6v3H9zM7 5H5v16h14V5h-2M8.5 13l2.5 2.5L16 10.5',
  tasks: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 12h6M12 9v6',
  check: 'M5 12l5 5L20 7',
  back: 'M15 18l-6-6 6-6',
  next: 'M9 6l6 6-6 6',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  send: 'M21.5 3.5 2.8 10.7c-.9.4-.9 1.6.1 1.9l4.6 1.5 1.8 5.6c.3.9 1.4 1.1 2 .4l2.6-2.7 4.7 3.5c.8.6 1.9.1 2.1-.9L23 4.8c.2-1-.7-1.7-1.5-1.3zM7.5 14l11-8',
  medal: 'M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.5 12.5 7 22l5-3 5 3-1.5-9.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11',
  bag: 'M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0',
  cart: 'M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6M10 21h.01M17 21h.01',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7M8 11h5',
  spark: 'M12 3l1.8 4.8L18 9.5l-4.2 1.7L12 16l-1.8-4.8L6 9.5l4.2-1.7zM19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z',
  gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2 0-4-1-4-2.5S9.5 2 12 7zM12 7c2 0 4-1 4-2.5S14.5 2 12 7z',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  card: 'M3 6h18v12H3zM3 10h18M7 15h4',
  cert: 'M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.5 14l-1.5 8 5-3 5 3-1.5-8',
  chat: 'M4 5h16v11H9l-5 4z',
  photo: 'M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4M15 9h.01',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  lock: 'M6 11h12v10H6zM9 11V7a3 3 0 0 1 6 0v4',
  play: 'M7 4v16l13-8z',
  x: 'M6 6l12 12M18 6L6 18',
  edit: 'M4 20h4L19 9l-4-4L4 16z',
  share: 'M12 15V3M7 8l5-5 5 5M5 12H4v9h16v-9h-1',
  quote: 'M7 7h4v4c0 3-1 5-4 6M15 7h4v4c0 3-1 5-4 6',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  users: 'M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  inbox: 'M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6z',
  money: 'M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4',
  key: 'M14 10a4 4 0 1 0-3.5 4L9 15.5V18H6.5v2.5H3V17l6.5-6.5A4 4 0 0 0 14 10zM15.5 7.5h.01',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z',
} as const;
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 22, color = C.ink, width = 2, fill = 'none' }: { name: IconName; size?: number; color?: string; width?: number; fill?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ICONS[name]} fill={fill} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Квадратная иконка-плитка (как .olic на сайте). */
export function IconTile({ name, color = C.lime, size = 46, ink }: { name: IconName; color?: string; size?: number; ink?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={size * 0.48} color={ink || C.limeInk} width={2.2} />
    </View>
  );
}

/** Экран со скроллом и отступами под шапку и нижнее меню. */
export function Page({ children, header, refresh, bottom = 140 }: { children?: ReactNode; header?: ReactNode; refresh?: ReactNode; bottom?: number }) {
  const ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Glow size={420} style={{ top: -180, right: -160 }} opacity={0.14} />
      <View style={{ paddingTop: ins.top + 6, paddingHorizontal: 20 }}>{header}</View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 6, paddingBottom: bottom + ins.bottom, gap: 14 }} refreshControl={refresh as any}
        showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </View>
  );
}

/** Заголовок раздела: маленькая метка + крупный заголовок + ссылка справа. */
export function Section({ label, title, action, onAction }: { label?: string; title?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 12 }}>
      <View style={{ flex: 1 }}>
        {label ? <Label>{label}</Label> : null}
        {title ? <H3 style={{ marginTop: label ? 4 : 0 }}>{title}</H3> : null}
      </View>
      {action ? <Tap onPress={onAction} label={action}><Text style={{ fontFamily: F.semi, color: C.lime, fontSize: 14 }}>{action} →</Text></Tap> : null}
    </View>
  );
}

export function Empty({ text, icon = 'spark' }: { text: string; icon?: IconName }) {
  return (
    <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 26 }}>
      <Icon name={icon} size={30} color={C.dim} />
      <Mute style={{ textAlign: 'center' }}>{text}</Mute>
    </Card>
  );
}

export function Loading() {
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={C.lime} size="large" /></View>;
}

export function Note({ text, color = C.mint }: { text: string; color?: string }) {
  return <Card accent={color}><Text style={[s.t, { color, fontFamily: F.semi, textAlign: 'center' }]}>{text}</Text></Card>;
}

/** Шапка вложенного экрана: стрелка назад и заголовок. */
export function BackBar({ title, onBack, right }: { title?: string; onBack: () => void; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
      <Tap onPress={onBack} label="←" style={s.round}><Icon name="back" size={20} /></Tap>
      <H3 numberOfLines={1} style={{ flex: 1 }}>{title}</H3>
      {right}
    </View>
  );
}

export const inputStyle = {
  minHeight: 54, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg2, color: C.ink,
  paddingHorizontal: 18, fontFamily: F.med, fontSize: 16,
} as const;

export const s = StyleSheet.create({
  h1: { fontFamily: F.head, color: C.ink, fontSize: 30, lineHeight: 37, letterSpacing: -0.6 },
  h2: { fontFamily: F.head, color: C.ink, fontSize: 20, lineHeight: 26, letterSpacing: -0.3 },
  h3: { fontFamily: F.headM, color: C.ink, fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  t: { fontFamily: F.body, color: C.ink, fontSize: 15, lineHeight: 22 },
  mute: { color: C.mute },
  b: { fontFamily: F.bold },
  num: { fontFamily: F.mono, color: C.ink, fontSize: 26, letterSpacing: -0.5 },
  label: { fontFamily: F.monoM, color: C.mint, fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase' },
  card: { backgroundColor: C.bg2, borderColor: C.line, borderWidth: 1, borderRadius: R.card, padding: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btn: { minHeight: 52, borderRadius: R.btn, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
  btnMain: { backgroundColor: C.lime },
  btnGhost: { backgroundColor: C.bg3, borderWidth: 1, borderColor: C.line },
  btnLine: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.line },
  btnDark: { backgroundColor: C.limeInk },
  btnText: { fontFamily: F.semi, fontSize: 16 },
  chip: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: R.chip, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, alignSelf: 'flex-start' },
  chipOn: { backgroundColor: C.lime, borderColor: C.lime },
  chipText: { fontFamily: F.semi, fontSize: 13, color: C.soft },
  bar: { borderRadius: 99, backgroundColor: C.bg3, overflow: 'hidden', width: '100%' },
  logo: { backgroundColor: C.bg3, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 2 },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
});
