// Нижнее меню: плавающая панель с лаймовой «таблеткой» под активной вкладкой (как меню сайта).
// Набор вкладок зависит от роли: гость, студент, родитель, учитель.
import { router } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp, useFeature, type UiRole } from '@/lib/app';
import { can, type Can } from '@/lib/staff';
import type { Key } from '@/lib/i18n';
import { Icon, NATIVE, Tap, type IconName } from '@/ui/kit';
import { C, F } from '@/ui/theme';

const TABS: Record<UiRole, string[]> = {
  guest: ['home', 'courses', 'shop', 'feed', 'games'],
  student: ['home', 'games', 'rank', 'shop', 'feed'],
  parent: ['home', 'rank', 'shop', 'feed'],
  teacher: ['home', 'journal', 'tasks', 'rank', 'feed'],
  staff: ['home', 'leads', 'students', 'pays', 'journal'],
};
const ICON: Record<string, IconName> = { home: 'home', courses: 'courses', games: 'games', rank: 'rank', shop: 'bag', feed: 'spark', journal: 'journal', tasks: 'tasks',
  leads: 'inbox', students: 'users', pays: 'money' };
const ALL = ['home', 'courses', 'games', 'rank', 'shop', 'feed', 'journal', 'tasks', 'leads', 'students', 'pays'];
/** Вкладки руководства — по правам роли (админ без журнала, бухгалтер — только оплаты). */
const STAFF_TAB: Record<string, Can> = { leads: 'leads', students: 'students', pays: 'pays', journal: 'journal' };

function Item({ on, icon, label, onPress }: { on: boolean; icon: IconName; label: string; onPress: () => void }) {
  const v = useState(() => new Animated.Value(on ? 1 : 0))[0];
  useEffect(() => { Animated.timing(v, { toValue: on ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start(); }, [on, v]);
  return (
    <Tap label={label} onPress={onPress} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 54 }}>
      <Animated.View style={{ position: 'absolute', top: 5, bottom: 5, left: 4, right: 4, borderRadius: 18, backgroundColor: C.lime, opacity: v, zIndex: 0,
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }} />
      {/* иконка и подпись — поверх лаймовой «таблетки» (zIndex и elevation нужны Android) */}
      <View key={on ? 'on' : 'off'} style={{ alignItems: 'center', zIndex: 2, elevation: 2 }}>
        <Icon name={icon} size={22} color={on ? C.limeInk : C.soft} width={on ? 2.4 : 2} />
        <Text numberOfLines={1} style={{ fontFamily: on ? F.bold : F.semi, fontSize: 10.5, color: on ? C.limeInk : C.dim, marginTop: 3 }}>{label}</Text>
      </View>
    </Tap>
  );
}

function Bar({ state, navigateToTab, role }: BottomTabBarProps & { role: UiRole }) {
  const { t, session } = useApp();
  const on = useFeature();
  const ins = useSafeAreaInsets();
  const tabs = TABS[role].filter((n) => (n === 'shop' || n === 'feed' || n === 'games' ? on(n) : role === 'staff' && STAFF_TAB[n] ? can(session?.role, STAFF_TAB[n]) : true));
  const current = state.routes[state.index]?.name;
  const label = (n: string): string => t((n === 'home' && role === 'teacher' ? 'tab_today' : n === 'home' && role === 'parent' ? 'tab_kids' : n === 'home' && role === 'staff' ? 'tab_panel' : 'tab_' + n) as Key);
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14, paddingBottom: ins.bottom + 20 }}>
      <View style={{ flexDirection: 'row', backgroundColor: 'rgba(6,26,18,0.96)', borderWidth: 1, borderColor: C.line, borderRadius: 26, padding: 4,
        maxWidth: 520, width: '100%', alignSelf: 'center', shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12 }}>
        {tabs.map((n) => (
          <Item key={n} on={current === n} icon={ICON[n]} label={label(n)}
            onPress={() => { const r = state.routes.find((x) => x.name === n); if (r) navigateToTab(r.key); }} />
        ))}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { role } = useApp();
  useEffect(() => { if (!role) router.replace('/'); }, [role]);
  if (!role) return null;
  return (
    <Tabs key={role} tabBar={(p) => <Bar {...p} role={role} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
      {ALL.map((n) => <Tabs.Screen key={n} name={n} />)}
    </Tabs>
  );
}
