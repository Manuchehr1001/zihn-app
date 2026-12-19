// Курсы центра — из системы (те же, что на сайте). Фильтр AI / IT.
import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';

import { useApp } from '@/lib/app';
import { cname, loc } from '@/lib/fmt';
import { Header } from '@/ui/Header';
import { B, Card, Chip, Icon, Loading, Mute, Page, Rise, Tap, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function Courses() {
  const { t, lang, catalog, loading, refresh, L } = useApp();
  const [cat, setCat] = useState<'all' | 'ai' | 'it'>('all');
  const list = (catalog?.courses || []).filter((c: any) => cat === 'all' || c.cat === cat);
  return (
    <Page header={<Header title={t('tab_courses')} />} refresh={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={C.lime} />}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['all', 'ai', 'it'] as const).map((k) => <Chip key={k} title={k === 'all' ? t('all') : k.toUpperCase()} on={cat === k} onPress={() => setCat(k)} />)}
      </View>
      {!catalog ? <Loading /> : list.map((c: any, i: number) => {
        const col = c.col || C.lime;
        return (
          <Rise key={c.id} delay={i * 70}>
            <Tap label={cname(lang, c)} onPress={() => router.push({ pathname: '/course/[id]', params: { id: String(c.id) } })}
              style={{ flexDirection: 'row', gap: 14, alignItems: 'center', padding: 14, borderRadius: 24, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
              <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: col }} />
              <View style={{ width: 58, height: 58, borderRadius: 18, backgroundColor: col, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }] }}>
                <Text style={{ fontFamily: F.headX, fontSize: 15, color: C.limeInk }}>{c.cat === 'it' ? '</>' : 'AI'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <B style={{ fontFamily: F.head, fontSize: 15 }}>{cname(lang, c)}</B>
                <Mute style={{ fontSize: 13, marginTop: 2 }} numberOfLines={2}>{loc(lang, c.site?.desc)}</Mute>
                <Text style={{ fontFamily: F.monoM, fontSize: 11, color: col, marginTop: 6 }}>{L.months(c.months || 1).toUpperCase()}{c.site?.len ? ` · ${c.site.len} ${t('min')}` : ''}</Text>
              </View>
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.bg3, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="next" size={18} color={col} width={2.4} />
              </View>
            </Tap>
          </Rise>
        );
      })}
      <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Icon name="medal" color={C.mint} />
        <T style={{ flex: 1, fontSize: 14 }}>{t('certNote')}</T>
      </Card>
    </Page>
  );
}
