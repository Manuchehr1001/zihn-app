// Шапка вкладок: логотип, название раздела, роль, монеты и кнопка профиля.
import { router } from 'expo-router';
import { View } from 'react-native';

import { useApp } from '@/lib/app';
import { Icon, Logo, Mute, Num, Tap, H2 } from './kit';
import { C } from './theme';

export function Header({ title }: { title: string }) {
  const { role, session, me, t } = useApp();
  const sub = role === 'guest' ? t('r_guest')
    : role === 'parent' ? `${t('r_parent')} · ${session?.kidName || ''}`
    : role === 'teacher' ? `${t(('r_' + (session?.role || 'teacher')) as any)} · ${session?.name || ''}`
    : `${t('r_student')} · ${session?.name || ''}`;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
      <Logo />
      <View style={{ flex: 1 }}>
        <H2 numberOfLines={1} style={{ fontSize: 16 }}>{title}</H2>
        <Mute numberOfLines={1} style={{ fontSize: 12, lineHeight: 16 }}>{sub}</Mute>
      </View>
      {role === 'student' && me?.student ? (
        <Tap onPress={() => router.push('/club')} label={`${me.coins} монет`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 36, borderRadius: 99, backgroundColor: C.bg3, borderWidth: 1, borderColor: C.line }}>
          <Icon name="coin" size={15} color={C.lime} width={2.4} />
          <Num style={{ fontSize: 14 }}>{me.coins ?? 0}</Num>
        </Tap>
      ) : null}
      <Tap onPress={() => router.push('/profile')} label={t('profile')}
        style={{ width: 38, height: 38, borderRadius: 99, backgroundColor: C.bg3, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="user" size={18} color={C.soft} />
      </Tap>
    </View>
  );
}
