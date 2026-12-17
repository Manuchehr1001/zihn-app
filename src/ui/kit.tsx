// Базовые элементы интерфейса Zihn AI: текст, карточки, кнопки, метки, полоски прогресса, логотип и иконки.
import { type ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View,
  type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { C, F, R } from './theme';

type TP = { children?: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number };
export const H1 = ({ children, style }: TP) => <Text style={[s.h1, { fontFamily: F.head }, style]}>{children}</Text>;
export const H2 = ({ children, style, numberOfLines }: TP) => <Text numberOfLines={numberOfLines} style={[s.h2, { fontFamily: F.head }, style]}>{children}</Text>;
export const T = ({ children, style, numberOfLines }: TP) => <Text numberOfLines={numberOfLines} style={[s.t, style]}>{children}</Text>;
export const Mute = ({ children, style, numberOfLines }: TP) => <Text numberOfLines={numberOfLines} style={[s.t, s.mute, style]}>{children}</Text>;
export const B = ({ children, style }: TP) => <Text style={[s.t, s.b, style]}>{children}</Text>;
export const Num = ({ children, style }: TP) => <Text style={[s.num, style]}>{children}</Text>;
export const Label = ({ children, style }: TP) => <Text style={[s.label, style]}>{children}</Text>;

export function Card({ children, style, accent, fill }: { children?: ReactNode; style?: StyleProp<ViewStyle>; accent?: string; fill?: string }) {
  return <View style={[s.card, fill ? { backgroundColor: fill, borderColor: fill } : null, accent ? { borderColor: accent } : null, style]}>{children}</View>;
}

export function Tap({ children, onPress, style, label, disabled }: {
  children?: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; label?: string; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [style, pressed && { opacity: 0.75, transform: [{ scale: 0.985 }] }, disabled && { opacity: 0.5 }]}>
      {children}
    </Pressable>
  );
}

export function Btn({ title, onPress, kind = 'main', style, busy, disabled, icon }: {
  title: string; onPress?: () => void; kind?: 'main' | 'ghost' | 'dark'; style?: StyleProp<ViewStyle>;
  busy?: boolean; disabled?: boolean; icon?: ReactNode;
}) {
  const main = kind === 'main', dark = kind === 'dark';
  return (
    <Tap onPress={onPress} disabled={disabled || busy} label={title}
      style={[s.btn, main ? s.btnMain : dark ? s.btnDark : s.btnGhost, style]}>
      {busy ? <ActivityIndicator color={main ? C.limeInk : C.lime} /> : (
        <View style={s.row}>
          {icon}
          <Text style={[s.btnText, { color: main ? C.limeInk : dark ? C.lime : C.ink }]}>{title}</Text>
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

export function Bar({ pct, height = 10, color = C.lime }: { pct: number; height?: number; color?: string }) {
  return (
    <View style={[s.bar, { height }]}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', borderRadius: 99, backgroundColor: color }} />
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

export const ICONS = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  courses: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7',
  games: 'M6 9h12a4 4 0 0 1 0 8c-1.5 0-2.3-1-3-2H9c-.7 1-1.5 2-3 2a4 4 0 0 1 0-8zM8 11v3M6.5 12.5h3M15.5 12h.01M17.5 14h.01',
  rank: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4',
  club: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z',
  journal: 'M9 4h6v3H9zM7 5H5v16h14V5h-2M8.5 13l2.5 2.5L16 10.5',
  tasks: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 12h6M12 9v6',
  check: 'M5 12l5 5L20 7',
  back: 'M15 18l-6-6 6-6',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  send: 'M21.5 3.5 2.8 10.7c-.9.4-.9 1.6.1 1.9l4.6 1.5 1.8 5.6c.3.9 1.4 1.1 2 .4l2.6-2.7 4.7 3.5c.8.6 1.9.1 2.1-.9L23 4.8c.2-1-.7-1.7-1.5-1.3zM7.5 14l11-8',
  medal: 'M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.5 12.5 7 22l5-3 5 3-1.5-9.5',
  plus: 'M12 5v14M5 12h14',
  out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11',
} as const;
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 22, color = C.ink, width = 2 }: { name: IconName; size?: number; color?: string; width?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      <Path d={ICONS[name]} />
    </Svg>
  );
}

/** Экран со скроллом и отступами под шапку и нижнее меню. */
export function Page({ children, header, refresh }: { children?: ReactNode; header?: ReactNode; refresh?: ReactNode }) {
  const ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: ins.top + 6, paddingHorizontal: 18, backgroundColor: C.bg }}>{header}</View>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 6, paddingBottom: 36, gap: 12 }} refreshControl={refresh as any}>
        {children}
      </ScrollView>
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  return <Card><Mute style={{ textAlign: 'center' }}>{text}</Mute></Card>;
}

export function Loading() {
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={C.lime} size="large" /></View>;
}

export function Note({ text, color = C.mint }: { text: string; color?: string }) {
  return <Card accent={color}><Text style={[s.t, { color, fontFamily: F.semi, textAlign: 'center' }]}>{text}</Text></Card>;
}

export const inputStyle = {
  minHeight: 52, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg2, color: C.ink,
  paddingHorizontal: 16, fontFamily: F.med, fontSize: 16,
} as const;

export const s = StyleSheet.create({
  h1: { fontFamily: F.head, color: C.ink, fontSize: 30, lineHeight: 36 },
  h2: { fontFamily: F.head, color: C.ink, fontSize: 18, lineHeight: 24 },
  t: { fontFamily: F.body, color: C.ink, fontSize: 15, lineHeight: 21 },
  mute: { color: C.mute },
  b: { fontFamily: F.bold },
  num: { fontFamily: F.mono, color: C.ink, fontSize: 26 },
  label: { fontFamily: F.semi, color: C.mute, fontSize: 12, letterSpacing: 0.7, textTransform: 'uppercase' },
  card: { backgroundColor: C.bg2, borderColor: C.line, borderWidth: 1, borderRadius: R.card, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btn: { minHeight: 50, borderRadius: R.btn, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  btnMain: { backgroundColor: C.lime },
  btnGhost: { backgroundColor: C.bg3, borderWidth: 1, borderColor: C.line },
  btnDark: { backgroundColor: C.limeInk },
  btnText: { fontFamily: F.semi, fontSize: 15 },
  chip: { paddingVertical: 7, paddingHorizontal: 13, borderRadius: R.chip, backgroundColor: C.bg3, borderWidth: 1, borderColor: C.line, alignSelf: 'flex-start' },
  chipOn: { backgroundColor: C.lime, borderColor: C.lime },
  chipText: { fontFamily: F.semi, fontSize: 13, color: C.soft },
  bar: { borderRadius: 99, backgroundColor: C.bg3, overflow: 'hidden', width: '100%' },
  logo: { backgroundColor: C.bg3, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 2 },
});
