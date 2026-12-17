// Нижнее меню. Набор вкладок зависит от роли: гость, студент, родитель, учитель.
import { router } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp, type UiRole } from '@/lib/app';
import type { Key } from '@/lib/i18n';
import { Icon, Tap, type IconName } from '@/ui/kit';
import { C, F } from '@/ui/theme';

const TABS: Record<UiRole, string[]> = {
  guest: ['home', 'courses', 'games', 'club'],
  student: ['home', 'courses', 'games', 'rank', 'club'],
  parent: ['home', 'courses', 'rank', 'club'],
  teacher: ['home', 'journal', 'tasks', 'rank'],
};
const ICON: Record<string, IconName> = { home: 'home', courses: 'courses', games: 'games', rank: 'rank', club: 'club', journal: 'journal', tasks: 'tasks' };
const ALL = ['home', 'courses', 'games', 'rank', 'club', 'journal', 'tasks'];

function Bar({ state, navigateToTab, role }: BottomTabBarProps & { role: UiRole }) {
  const { t } = useApp();
  const ins = useSafeAreaInsets();
  const current = state.routes[state.index]?.name;
  const label = (n: string): string => t((n === 'home' && role === 'teacher' ? 'tab_today' : n === 'home' && role === 'parent' ? 'tab_kids' : 'tab_' + n) as Key);
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.bar, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8, paddingBottom: Math.max(ins.bottom, 12), paddingHorizontal: 6 }}>
      {TABS[role].map((n) => {
        const on = current === n, color = on ? C.lime : C.dim;
        return (
          <Tap key={n} label={label(n)} onPress={() => { const r = state.routes.find((x) => x.name === n); if (r) navigateToTab(r.key); }} style={{ flex: 1, alignItems: 'center', gap: 4, minHeight: 48, justifyContent: 'center' }}>
            <Icon name={ICON[n]} size={24} color={color} />
            <Text style={{ fontFamily: F.semi, fontSize: 11, color }} numberOfLines={1}>{label(n)}</Text>
          </Tap>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { role } = useApp();
  useEffect(() => { if (!role) router.replace('/'); }, [role]);
  if (!role) return null;
  return (
    <Tabs key={role} tabBar={(p) => <Bar {...p} role={role} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
      {ALL.map((n) => <Tabs.Screen key={n} name={n} options={{ href: TABS[role].includes(n) ? undefined : null }} />)}
    </Tabs>
  );
}
