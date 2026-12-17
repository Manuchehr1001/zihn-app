// Главная гостя: пробный урок, тест подбора курса, онлайн-курсы, клуб, новости и связь с центром.
import { router } from 'expo-router';
import { Linking, View } from 'react-native';

import { SITE, TG_BOT, WA } from '@/lib/api';
import { useApp } from '@/lib/app';
import { fday } from '@/lib/fmt';
import { B, Btn, Card, Label, Mute, Tap, T, H2 } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function GuestHome() {
  const { t, lang, catalog } = useApp();
  const news = (catalog?.news || []).slice(0, 2);
  return (
    <>
      <Card fill={C.lime}>
        <T style={{ fontFamily: F.headX, color: C.limeInk, fontSize: 22, lineHeight: 28 }}>{t('trialH')}</T>
        <T style={{ color: C.limeInk, marginTop: 6, fontFamily: F.med }}>{t('trialP')}</T>
        <Btn kind="dark" title={t('chooseCourse')} onPress={() => router.navigate('/courses')} style={{ marginTop: 14 }} />
      </Card>
      <Card>
        <H2 style={{ fontSize: 16 }}>{t('quizH')}</H2>
        <Mute style={{ marginTop: 4, fontSize: 14 }}>{t('quizP')}</Mute>
        <Btn kind="ghost" title={t('quizBtn')} onPress={() => router.push('/quiz')} style={{ marginTop: 12 }} />
      </Card>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Tap style={{ flex: 1 }} onPress={() => Linking.openURL(SITE + '/learn/')} label={t('onlineH')}>
          <Card style={{ flex: 1 }}><B>{t('onlineH')}</B><Mute style={{ fontSize: 13, marginTop: 4 }}>{t('onlineP')}</Mute></Card>
        </Tap>
        <Tap style={{ flex: 1 }} onPress={() => router.navigate('/club')} label={t('clubH')}>
          <Card style={{ flex: 1 }}><B>{t('clubH')}</B><Mute style={{ fontSize: 13, marginTop: 4 }}>{t('clubP')}</Mute></Card>
        </Tap>
      </View>
      {news.length ? (
        <Card>
          <Label>{t('newsH')}</Label>
          {news.map((n: any, i: number) => (
            <View key={i} style={{ marginTop: 10 }}>
              <B>{lang === 'tj' && n.titleTj ? n.titleTj : n.title}</B>
              {n.date ? <Mute style={{ fontSize: 12 }}>{fday(lang, n.date)}</Mute> : null}
              <T style={{ fontSize: 14, marginTop: 4 }} numberOfLines={4}>{lang === 'tj' && n.textTj ? n.textTj : n.text}</T>
            </View>
          ))}
        </Card>
      ) : null}
      <Card>
        <B>{t('askH')}</B>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Btn title="Telegram" onPress={() => Linking.openURL(TG_BOT)} style={{ flex: 1 }} />
          <Btn kind="ghost" title="WhatsApp" onPress={() => Linking.openURL(WA)} style={{ flex: 1 }} />
        </View>
      </Card>
    </>
  );
}
