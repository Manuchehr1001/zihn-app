// Шапка вкладок: крупный заголовок, подпись с ролью, подарки/корзина и фото профиля.
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { useApp, useFeature } from '@/lib/app';
import { Avatar, H1, Icon, Mute, Tap } from './kit';
import { C, F } from './theme';

export function useMyPhoto() {
  const { db, session } = useApp();
  if (!session) return null;
  const u = db.users.find((x) => String(x.id) === String(session.userId));
  const st = session.studentId ? db.students.find((x) => String(x.id) === String(session.studentId)) : undefined;
  return u?.av || st?.av || null;
}

function Badge({ n }: { n: number }) {
  return (
    <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.coral, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
      <Text style={{ fontFamily: F.bold, fontSize: 10.5, color: '#fff' }}>{n}</Text>
    </View>
  );
}

export function Header({ title, sub }: { title: string; sub?: string }) {
  const { role, session, t, gifts, cart } = useApp();
  const photo = useMyPhoto();
  const on = useFeature();
  const who = role === 'guest' ? t('r_guest')
    : role === 'parent' ? `${t('r_parent')} · ${session?.kidName || ''}`
    : role === 'teacher' || role === 'staff' ? `${t(('r_' + (session?.role || 'teacher')) as any)} · ${session?.name || ''}`
    : `${t('r_student')} · ${session?.name || ''}`;
  const items = cart.reduce((a, r) => a + r.q, 0);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 8, paddingBottom: 10 }}>
      <View style={{ flex: 1 }}>
        <Mute numberOfLines={1} style={{ fontSize: 12.5, lineHeight: 16 }}>{sub || who}</Mute>
        <H1 numberOfLines={1} style={{ fontSize: 26, lineHeight: 32, marginTop: 2 }}>{title}</H1>
      </View>
      {role === 'student' && gifts?.boxes && on('gifts') ? (
        <Tap onPress={() => router.push('/gifts')} label={t('giftsH')} style={round}>
          <Icon name="gift" size={19} color={C.lime} />
          <Badge n={gifts.boxes} />
        </Tap>
      ) : null}
      {items ? (
        <Tap onPress={() => router.push('/cart')} label={t('cart')} style={round}>
          <Icon name="cart" size={19} color={C.soft} />
          <Badge n={items} />
        </Tap>
      ) : null}
      <Tap onPress={() => router.push('/profile')} label={t('profile')}>
        <Avatar uri={photo} name={session?.name || '★'} size={42} ring={role === 'student' ? C.lime : undefined} />
      </Tap>
    </View>
  );
}

const round = { width: 42, height: 42, borderRadius: 21, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' } as const;
