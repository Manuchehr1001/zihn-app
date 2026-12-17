// Профиль: язык, входы на этом телефоне (можно держать несколько: например, двух детей), смена роли, контакты.
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PHONE, SITE, TG_BOT, WA } from '@/lib/api';
import { useApp } from '@/lib/app';
import { B, Btn, Card, Chip, H1, Label, Logo, Mute, Tap, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function Profile() {
  const { t, lang, setLang, sessions, active, switchTo, logout, logoutAll, leaveRole, role } = useApp();
  const ins = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 18, paddingTop: ins.top + 10, paddingBottom: ins.bottom + 30, gap: 12 }}>
      <Chip title={`← ${t('back')}`} onPress={() => router.back()} />
      <H1 style={{ fontSize: 26 }}>{t('profile')}</H1>
      <Card>
        <Label>{t('language')}</Label>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <Chip title="Русский" on={lang === 'ru'} onPress={() => setLang('ru')} />
          <Chip title="Тоҷикӣ" on={lang === 'tj'} onPress={() => setLang('tj')} />
        </View>
      </Card>
      {sessions.length ? (
        <Card>
          <Label>{t('accounts')}</Label>
          {sessions.map((s, i) => (
            <View key={s.token} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: i < sessions.length - 1 ? 1 : 0, borderBottomColor: C.line }}>
              <Tap style={{ flex: 1 }} onPress={() => { switchTo(i); router.replace('/home'); }} label={s.name}>
                <B style={{ color: i === active && role !== 'guest' ? C.lime : C.ink }}>{s.ui === 'parent' && s.kidName ? s.kidName : s.name}</B>
                <Mute style={{ fontSize: 13 }}>{t(('r_' + s.role) as any)}{s.ui === 'parent' ? ` · ${s.name}` : ''}</Mute>
              </Tap>
              <Btn kind="ghost" title={t('logout')} onPress={() => logout(i)} style={{ minHeight: 38, paddingHorizontal: 14 }} />
            </View>
          ))}
        </Card>
      ) : null}
      <Btn kind="ghost" title={t('changeRole')} onPress={() => { leaveRole(); router.replace('/'); }} />
      {sessions.length > 1 ? <Btn kind="ghost" title={t('logoutAll')} onPress={() => { logoutAll(); router.replace('/'); }} /> : null}
      <Card style={{ gap: 10 }}>
        <Label>{t('contacts')}</Label>
        <Text onPress={() => Linking.openURL(TG_BOT)} style={{ color: C.lime, fontFamily: F.semi, fontSize: 15 }}>{t('bot')} · @zihnai_bot</Text>
        <Text onPress={() => Linking.openURL(WA)} style={{ color: C.lime, fontFamily: F.semi, fontSize: 15 }}>WhatsApp · {PHONE}</Text>
        <Text onPress={() => Linking.openURL(SITE)} style={{ color: C.lime, fontFamily: F.semi, fontSize: 15 }}>{t('site')} · zihnai.org</Text>
      </Card>
      <View style={{ alignItems: 'center', gap: 6, marginTop: 10 }}>
        <Logo size={44} />
        <T style={{ fontFamily: F.semi }}>Zihn AI</T>
        <Mute style={{ fontSize: 12 }}>{t('version')} {Constants.expoConfig?.version || '1.0.0'}</Mute>
      </View>
    </ScrollView>
  );
}
