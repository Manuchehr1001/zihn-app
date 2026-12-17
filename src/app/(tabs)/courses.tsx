// Курсы центра — из системы (те же, что на сайте). Фильтр AI / IT.
import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';

import { useApp } from '@/lib/app';
import { cname, loc } from '@/lib/fmt';
import { Header } from '@/ui/Header';
import { B, Card, Chip, Icon, Loading, Mute, Page, Tap, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function Courses() {
  const { t, lang, catalog, loading, refresh } = useApp();
  const [cat, setCat] = useState<'all' | 'ai' | 'it'>('all');
  const list = (catalog?.courses || []).filter((c: any) => cat === 'all' || c.cat === cat);
  return (
    <Page header={<Header title={t('tab_courses')} />} refresh={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={C.lime} />}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['all', 'ai', 'it'] as const).map((k) => <Chip key={k} title={k === 'all' ? t('all') : k.toUpperCase()} on={cat === k} onPress={() => setCat(k)} />)}
      </View>
      {!catalog ? <Loading /> : list.map((c: any) => (
        <Tap key={c.id} label={cname(lang, c)} onPress={() => router.push({ pathname: '/course/[id]', params: { id: String(c.id) } })}>
          <Card style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: c.col || C.lime, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.headX, fontSize: 15, color: C.limeInk }}>{(c.cat || 'ai').toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <B style={{ fontFamily: F.head, fontSize: 15 }}>{cname(lang, c)}</B>
              <Mute style={{ fontSize: 13, marginTop: 2 }} numberOfLines={2}>{loc(lang, c.site?.desc)}</Mute>
            </View>
            <T style={{ color: C.mute }}>›</T>
          </Card>
        </Tap>
      ))}
      <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Icon name="medal" color={C.mint} />
        <T style={{ flex: 1, fontSize: 14 }}>{t('certNote')}</T>
      </Card>
    </Page>
  );
}
