// Главная гостя: пробный урок, курсы, день открытия, тест подбора курса, разделы, отзывы, новости и связь.
import { router } from 'expo-router';
import { Linking, View } from 'react-native';

import { contactsOf } from '@/lib/api';
import { useApp, useFeature, useTrialOn } from '@/lib/app';
import { fday } from '@/lib/fmt';
import { OpeningBanner } from '@/screens/Opening';
import { B, Btn, Card, H2, Icon, Mute, Rise, Section, T, Tap } from '@/ui/kit';
import { C } from '@/ui/theme';
import { GradsSlider } from './Grads';
import { CourseCarousel, QuickGrid, ReviewsStrip, TrialBanner } from './parts';

export default function GuestHome() {
  const { t, lang, catalog } = useApp();
  const news = (catalog?.news || []).slice(0, 2);
  const on = useFeature(), trialOn = useTrialOn(), ct = contactsOf(catalog?.contacts);
  return (
    <>
      {/* День открытия — первым, с обратным отсчётом */}
      <Rise><OpeningBanner onPress={() => router.push({ pathname: '/register', params: { mode: 'opening' } })} /></Rise>
      {trialOn ? <Rise><TrialBanner /></Rise> : null}
      <Section label={t('tab_courses')} title={t('chooseCourse')} action={t('all')} onAction={() => router.navigate('/courses')} />
      <CourseCarousel />
      <QuickGrid items={[
        ...(on('shop') ? [{ icon: 'bag', label: 'qShop', go: () => router.navigate('/shop') } as const] : []),
        ...(on('library') ? [{ icon: 'book', label: 'qLib', go: () => router.push('/library') } as const] : []),
        ...(on('feed') ? [{ icon: 'spark', label: 'tab_feed', go: () => router.navigate('/feed') } as const] : []),
        { icon: 'send', label: 'qBot', go: () => Linking.openURL(ct.tgUrl), color: '#229ED9' },
        { icon: 'home', label: 'qSite', go: () => Linking.openURL(ct.site) },
        { icon: 'chat', label: 'qContacts', go: () => router.push('/contacts') },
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
      <Section label={lang === 'tj' ? 'Хатмкунандагон' : 'Выпускники'} title={lang === 'tj' ? 'Аввалин хатмкунандагони мо' : 'Наши первые выпускники'} />
      <Rise delay={60}><GradsSlider /></Rise>
      {catalog?.reviews?.length ? <><Section label={t('feedReviews')} action={t('all')} onAction={() => router.navigate('/feed')} /><ReviewsStrip /></> : null}
      {news.length ? (
        <>
          <Section label={t('newsH')} action={t('all')} onAction={() => router.navigate('/feed')} />
          {news.map((n: any, i: number) => (
            <Card key={i} style={{ borderLeftWidth: 3, borderLeftColor: n.feat ? C.lime : C.mint }}>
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
          <Btn title="Telegram" onPress={() => Linking.openURL(ct.tgUrl)} style={{ flex: 1 }} />
          <Btn kind="ghost" title="WhatsApp" onPress={() => Linking.openURL(ct.wa)} style={{ flex: 1 }} />
        </View>
        <Btn small kind="line" title={`${t('ctH')} →`} onPress={() => router.push('/contacts')} style={{ marginTop: 8 }} />
      </Card>
    </>
  );
}
