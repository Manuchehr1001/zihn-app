// Магазин, как на сайте: книги курсов (печатная или электронная) и мерч Zihn AI. Товары и цены — из системы.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';

import { productImg } from '@/lib/api';
import { useApp, type Product } from '@/lib/app';
import { loc } from '@/lib/fmt';
import { Header } from '@/ui/Header';
import { B, Btn, Chip, Empty, Mute, Page, Rise, Segs } from '@/ui/kit';
import { C, F } from '@/ui/theme';

function ProductCard({ p, i }: { p: Product; i: number }) {
  const { t, lang, cart, setCart } = useApp();
  const [v, setV] = useState<'print' | 'pdf' | 'one'>(p.variants ? 'print' : 'one');
  const sale = p.status === 'sale';
  const inCart = cart.find((r) => r.pid === p.id && r.v === v);
  const add = () => setCart((c) => {
    const ex = c.find((r) => r.pid === p.id && r.v === v);
    return ex ? c.map((r) => (r === ex ? { ...r, q: r.q + 1 } : r)) : [...c, { pid: p.id, v, q: 1 }];
  });
  return (
    <Rise delay={i * 50} style={{ width: '48%' }}>
      <View style={{ borderRadius: 24, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
        <View style={{ aspectRatio: 1, backgroundColor: C.bg3 }}>
          <Image source={{ uri: productImg(p) }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={250} />
          {!sale ? <View style={{ position: 'absolute', left: 10, top: 10, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: 'rgba(4,19,13,0.8)' }}><Text style={{ fontFamily: F.semi, fontSize: 11, color: C.amber }}>{t('soonSale')}</Text></View> : null}
        </View>
        <View style={{ padding: 12, gap: 6 }}>
          <B numberOfLines={2} style={{ fontSize: 14, lineHeight: 19 }}>{loc(lang, p.name)}</B>
          {p.sub ? <Mute numberOfLines={2} style={{ fontSize: 12, lineHeight: 16 }}>{loc(lang, p.sub)}</Mute> : null}
          {sale ? (
            <>
              {p.variants ? (
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Chip title={t('print')} on={v === 'print'} onPress={() => setV('print')} style={{ paddingHorizontal: 10, paddingVertical: 5 }} />
                  <Chip title="PDF" on={v === 'pdf'} onPress={() => setV('pdf')} style={{ paddingHorizontal: 10, paddingVertical: 5 }} />
                </View>
              ) : null}
              <Text style={{ fontFamily: F.mono, fontSize: 17, color: C.lime }}>{v === 'pdf' && p.ePrice ? p.ePrice : p.price} {t('som')}</Text>
              <Btn small kind={inCart ? 'ghost' : 'main'} title={inCart ? `${t('inCart')} · ${inCart.q}` : t('addCart')} onPress={add} />
            </>
          ) : null}
        </View>
      </View>
    </Rise>
  );
}

export default function Shop() {
  const { t, catalog, cart, loading, refresh } = useApp();
  const [kind, setKind] = useState<'book' | 'merch'>('book');
  const items = (catalog?.shop || []).filter((p) => (kind === 'book' ? p.kind === 'book' : p.kind !== 'book'));
  const n = cart.reduce((a, r) => a + r.q, 0);
  return (
    <Page header={<Header title={t('tab_shop')} sub={t('shopH')} />} refresh={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={C.lime} />}>
      <Mute>{t('shopP')}</Mute>
      <Segs value={kind} onChange={setKind} items={[{ k: 'book', t: t('shopBooks') }, { k: 'merch', t: t('shopMerch') }]} />
      {!items.length ? <Empty text={t('soonSale')} icon="bag" /> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {items.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
        </View>
      )}
      {n ? <Btn title={`${t('cart')} · ${n}  →`} onPress={() => router.push('/cart')} /> : null}
    </Page>
  );
}
