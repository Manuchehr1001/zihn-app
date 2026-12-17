// Первый экран: кто вы? Если вход уже есть — сразу в приложение.
import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/lib/app';
import { Btn, Chip, Label, Logo, Mute, Tap, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function Welcome() {
  const { role, t, lang, setLang, enterGuest, sessions, switchTo } = useApp();
  const ins = useSafeAreaInsets();
  useEffect(() => { if (role) router.replace('/home'); }, [role]);
  const go = (r: 'student' | 'parent' | 'teacher') => router.push({ pathname: '/login', params: { role: r } });
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: ins.top + 40, paddingBottom: ins.bottom + 28 }}>
      <Logo size={88} />
      <Text style={{ fontFamily: F.head, fontSize: 32, lineHeight: 40, color: C.ink, marginTop: 28 }}>
        {t('heroA')}<Text style={{ color: C.lime }}>{t('heroB')}</Text>
      </Text>
      <Mute style={{ marginTop: 14, fontSize: 16, lineHeight: 23 }}>{t('heroSub')}</Mute>
      <View style={{ flex: 1, minHeight: 28 }} />
      {sessions.length ? (
        <View style={{ gap: 8, marginBottom: 18 }}>
          {sessions.map((s, i) => (
            <Tap key={s.token} onPress={() => switchTo(i)} label={s.name}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 16, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.lime }}>
              <View><T style={{ fontFamily: F.semi }}>{s.ui === 'parent' && s.kidName ? s.kidName : s.name}</T><Mute style={{ fontSize: 13 }}>{t(('r_' + s.role) as any)}</Mute></View>
              <Text style={{ color: C.lime, fontSize: 18 }}>→</Text>
            </Tap>
          ))}
        </View>
      ) : null}
      <Label style={{ marginBottom: 12 }}>{t('whoAreYou')}</Label>
      <View style={{ gap: 10 }}>
        <Btn title={`${t('iStudent')}  →`} onPress={() => go('student')} />
        <Btn kind="ghost" title={`${t('iParent')}  →`} onPress={() => go('parent')} />
        <Btn kind="ghost" title={`${t('iTeacher')}  →`} onPress={() => go('teacher')} />
        <Btn kind="ghost" title={`${t('iGuest')}  →`} onPress={enterGuest} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 18 }}>
        <Chip title="Русский" on={lang === 'ru'} onPress={() => setLang('ru')} />
        <Chip title="Тоҷикӣ" on={lang === 'tj'} onPress={() => setLang('tj')} />
      </View>
    </ScrollView>
  );
}
