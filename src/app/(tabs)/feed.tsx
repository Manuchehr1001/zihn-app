// «Моменты»: новости центра, отзывы студентов и их работы. Отзывы публикует руководство в системе после проверки.
import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, RefreshControl, Text, View } from 'react-native';

import { useApp } from '@/lib/app';
import { fday } from '@/lib/fmt';
import { Header } from '@/ui/Header';
import { B, Btn, Card, Empty, Glow, Mute, Page, Rise, Segs, T, Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';
import { ReviewCard, ReviewSheet } from '@/screens/parts';
import { GradsSlider } from '@/screens/Grads';

export default function Feed() {
  const { t, lang, catalog, loading, refresh, session } = useApp();
  const [tab, setTab] = useState<'news' | 'reviews' | 'works'>('works');
  const [rv, setRv] = useState(false);
  const news = catalog?.news || [], reviews = catalog?.reviews || [], works = catalog?.moments || [];
  const L = (o: any, k: string) => (lang === 'tj' && o[k + 'Tj'] ? o[k + 'Tj'] : o[k]);
  return (
    <Page header={<Header title={t('tab_feed')} sub={t('feedH')} />} refresh={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={C.lime} />}>
      {/* выпускники — тот же слайдер, что на сайте */}
      <GradsSlider />
      <Segs value={tab} onChange={setTab} items={[{ k: 'works', t: t('feedWorks') }, { k: 'reviews', t: t('feedReviews') }, { k: 'news', t: t('feedNews') }]} />
      {tab === 'works' ? (!works.length ? <Empty text={t('noWorks')} icon="photo" /> : works.map((m, i) => (
        <Rise key={m.id} delay={i * 60}>
          <Tap onPress={m.url ? () => Linking.openURL(m.url!) : undefined} label={L(m, 'title')}>
            <View style={{ borderRadius: 26, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
              {m.img ? <Image source={{ uri: m.img }} style={{ width: '100%', aspectRatio: 4 / 3 }} contentFit="cover" transition={250} />
                : <View style={{ height: 120, overflow: 'hidden' }}><Glow size={300} style={{ left: -60, top: -150 }} opacity={0.4} /></View>}
              <View style={{ padding: 16, gap: 6 }}>
                <Text style={{ fontFamily: F.monoM, fontSize: 10.5, letterSpacing: 1.1, color: C.mint }}>{t('studentWork').toUpperCase()}{m.course ? ` · ${m.course.toUpperCase()}` : ''}</Text>
                <B style={{ fontSize: 17 }}>{L(m, 'title')}</B>
                {m.text ? <Mute style={{ fontSize: 14 }}>{L(m, 'text')}</Mute> : null}
                {m.author ? <T style={{ fontFamily: F.serif, color: C.lime, fontSize: 16 }}>— {m.author}</T> : null}
              </View>
            </View>
          </Tap>
        </Rise>
      ))) : tab === 'reviews' ? (
        <>
          {session ? <Btn kind="ghost" title={t('writeReview')} onPress={() => setRv(true)} /> : null}
          {!reviews.length ? <Empty text={t('noReviews')} icon="chat" /> : reviews.map((r, i) => <Rise key={r.id} delay={i * 50}><ReviewCard r={r} wide /></Rise>)}
          <ReviewSheet open={rv} ctx="app" title={t('rvApp')} onClose={() => setRv(false)} />
        </>
      ) : (!news.length ? <Empty text={t('noLessons')} /> : news.map((n: any, i: number) => (
        <Rise key={i} delay={i * 50}>
          <Card style={{ gap: 6 }}>
            {n.date ? <Text style={{ fontFamily: F.mono, fontSize: 12, color: C.mint }}>{fday(lang, n.date)}</Text> : null}
            <B style={{ fontSize: 16 }}>{L(n, 'title')}</B>
            <T style={{ fontSize: 14.5, color: C.soft }}>{L(n, 'text')}</T>
          </Card>
        </Rise>
      )))}
    </Page>
  );
}
