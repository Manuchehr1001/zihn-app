// Пробный урок: первый урок любого курса бесплатно. Как это работает (4 шага) и запись.
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/lib/app';
import { loc } from '@/lib/fmt';
import type { Key } from '@/lib/i18n';
import { ArtTrial } from '@/ui/art';
import { BackBar, Btn, Card, Glow, Label, Mute, Rise, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';
import { CourseCarousel, ReviewsStrip } from '@/screens/parts';

export default function Trial() {
  const { t, catalog, lang } = useApp();
  const off = catalog?.trial?.on === false, terms = catalog?.trial?.text ? loc(lang, catalog.trial.text) : '';
  const ins = useSafeAreaInsets();
  const steps: [Key, Key][] = [['trialS1', 'trialS1p'], ['trialS2', 'trialS2p'], ['trialS3', 'trialS3p'], ['trialS4', 'trialS4p']];
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: ins.top + 8, paddingBottom: ins.bottom + 110, gap: 16, maxWidth: 620, width: '100%', alignSelf: 'center' }}>
        <Glow size={460} style={{ top: -100, right: -200 }} opacity={0.22} />
        <BackBar onBack={() => router.back()} />
        <View style={{ alignItems: 'center' }}><ArtTrial size={220} /></View>
        <Rise>
          <Label>{t('trialL')}</Label>
          <Text style={{ fontFamily: F.head, fontSize: 32, lineHeight: 38, color: C.ink, marginTop: 8, letterSpacing: -0.8 }}>
            {t('sl4A')}<Text style={{ fontFamily: F.serif, color: C.lime, fontSize: 36 }}>{t('sl4B')}</Text>
          </Text>
          <Mute style={{ marginTop: 12, fontSize: 16, lineHeight: 24 }}>{t('trialP')}</Mute>
          {terms ? <Text style={{ marginTop: 10, fontFamily: F.semi, color: C.lime, fontSize: 15 }}>📌 {terms}</Text> : null}
          {off ? <Text style={{ marginTop: 10, fontFamily: F.semi, color: C.coral, fontSize: 15 }}>{t('trialClosed')}</Text> : null}
        </Rise>
        {steps.map(([h, p], i) => (
          <Rise key={h} delay={100 + i * 80}>
            <Card style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
              <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: i === 3 ? C.lime : C.bg3, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.mono, color: i === 3 ? C.limeInk : C.lime, fontSize: 15 }}>{i + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: F.bold, fontSize: 16 }}>{t(h)}</T>
                <Mute style={{ fontSize: 14, marginTop: 2 }}>{t(p)}</Mute>
              </View>
            </Card>
          </Rise>
        ))}
        <Label style={{ marginTop: 8 }}>{t('tab_courses')}</Label>
        <CourseCarousel />
        {catalog?.reviews?.length ? <><Label style={{ marginTop: 8 }}>{t('feedReviews')}</Label><ReviewsStrip /></> : null}
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: ins.bottom + 16, backgroundColor: 'rgba(4,19,13,0.94)', borderTopWidth: 1, borderTopColor: C.line }}>
        <Btn title={off ? t('ctH') : t('trialBtn')} onPress={() => (off ? router.push('/contacts') : router.push({ pathname: '/register', params: { mode: 'trial' } }))} style={{ maxWidth: 580, width: '100%', alignSelf: 'center' }} />
      </View>
    </View>
  );
}
