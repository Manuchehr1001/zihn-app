// Главная гостя: пробный урок, курсы, день открытия, тест подбора курса, разделы, отзывы, новости и связь.
import { router } from 'expo-router';
import { Linking, View } from 'react-native';

import { TG_BOT, WA } from '@/lib/api';
import { useApp } from '@/lib/app';
import { fday } from '@/lib/fmt';
import { OpeningBanner } from '@/screens/Opening';
import { B, Btn, Card, H2, Icon, Mute, Rise, Section, T, Tap } from '@/ui/kit';
import { C } from '@/ui/theme';
import { CourseCarousel, QuickGrid, ReviewsStrip, TrialBanner } from './parts';

export default function GuestHome() {
  const { t, lang, catalog } = useApp();
  const news = (catalog?.news || []).slice(0, 2);
  return (
    <>
      <Rise><TrialBanner /></Rise>
      <Section label={t('tab_courses')} title={t('chooseCourse')} action={t('all')} onAction={() => router.navigate('/courses')} />
      <CourseCarousel />
      <Rise delay={80}><OpeningBanner compact dark onPress={() => router.push({ pathname: '/register', params: { mode: 'opening' } })} /></Rise>
      <QuickGrid items={[
        { icon: 'bag', label: 'qShop', go: () => router.navigate('/shop') },
        { icon: 'book', label: 'qLib', go: () => router.push('/library') },
        { icon: 'games', label: 'tab_games', go: () => router.navigate('/games') },
        { icon: 'spark', label: 'tab_feed', go: () => router.navigate('/feed') },
      ]} />
      <Tap onPress={() => router.push('/quiz')} label={t('quizBtn')}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ flex: 1 }}>
            <H2 style={{ fontSize: 17 }}>{t('quizH')}</H2>
            <Mute style={{ marginTop: 4, fontSize: 13.5 }}>{t('quizP')}</Mute>
          </View>
          <Icon name="next" color={C.lime} />
        </Card>
      </Tap>
      {catalog?.reviews?.length ? <><Section label={t('feedReviews')} action={t('all')} onAction={() => router.navigate('/feed')} /><ReviewsStrip /></> : null}
      {news.length ? (
        <>
          <Section label={t('newsH')} />
          {news.map((n: any, i: number) => (
            <Card key={i}>
              <B>{lang === 'tj' && n.titleTj ? n.titleTj : n.title}</B>
              {n.date ? <Mute style={{ fontSize: 12 }}>{fday(lang, n.date)}</Mute> : null}
              <T style={{ fontSize: 14, marginTop: 6 }} numberOfLines={4}>{lang === 'tj' && n.textTj ? n.textTj : n.text}</T>
            </Card>
          ))}
        </>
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
