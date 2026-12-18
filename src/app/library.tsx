// Библиотека: бесплатные файлы для учёбы (книги, шпаргалки, задания, шаблоны). Ведётся в системе: «Сайт» → «Библиотека».
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { useApp, type LibItem } from '@/lib/app';
import { BackBar, B, Card, Chip, Empty, Glow, Icon, Mute, Page, Rise, Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';

const EXT_COL: Record<string, string> = { pdf: C.coral, doc: C.blue, docx: C.blue, ppt: C.amber, pptx: C.amber, zip: C.mint, link: C.lime };
const ext = (it: LibItem) => (it.kind || (/\.([a-z0-9]+)(\?|$)/i.exec(it.url)?.[1] || 'link')).toLowerCase();

export default function Library() {
  const { t, lang, catalog } = useApp();
  const items = catalog?.library || [];
  const cats = [...new Set(items.map((x) => x.cat).filter(Boolean))] as string[];
  const [cat, setCat] = useState('');
  const shown = items.filter((x) => !cat || x.cat === cat);
  return (
    <Page bottom={40} header={<BackBar title={t('libH')} onBack={() => router.back()} />}>
      <Mute>{t('libP')}</Mute>
      {cats.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip title={t('libAll')} on={!cat} onPress={() => setCat('')} />
          {cats.map((c) => <Chip key={c} title={c} on={cat === c} onPress={() => setCat(c)} />)}
        </View>
      ) : null}
      {!shown.length ? <Empty text={t('libEmpty')} icon="book" /> : shown.map((it, i) => {
        const e = ext(it), col = EXT_COL[e] || C.lime;
        const title = lang === 'tj' && it.titleTj ? it.titleTj : it.title, desc = lang === 'tj' && it.descTj ? it.descTj : it.desc;
        return (
          <Rise key={it.id} delay={i * 50}>
            <Tap onPress={() => Linking.openURL(it.url)} label={title}>
              <Card style={{ flexDirection: 'row', gap: 14, alignItems: 'center', overflow: 'hidden' }}>
                <Glow color={col} size={160} style={{ left: -70, top: -70 }} opacity={0.25} />
                {it.cover ? <Image source={{ uri: it.cover }} style={{ width: 58, height: 76, borderRadius: 10 }} contentFit="cover" />
                  : (
                    <View style={{ width: 58, height: 76, borderRadius: 12, backgroundColor: C.bg3, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                      <Icon name="book" color={col} size={22} />
                      <Text style={{ fontFamily: F.mono, fontSize: 10, color: col }}>{e.toUpperCase().slice(0, 4)}</Text>
                    </View>
                  )}
                <View style={{ flex: 1, gap: 3 }}>
                  {it.cat ? <Text style={{ fontFamily: F.monoM, fontSize: 10.5, color: C.mint, letterSpacing: 1 }}>{it.cat.toUpperCase()}</Text> : null}
                  <B numberOfLines={2}>{title}</B>
                  {desc ? <Mute numberOfLines={2} style={{ fontSize: 13 }}>{desc}</Mute> : null}
                </View>
                <Icon name="download" color={C.lime} />
              </Card>
            </Tap>
          </Rise>
        );
      })}
    </Page>
  );
}
