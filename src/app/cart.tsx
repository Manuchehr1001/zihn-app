// Корзина и оформление заказа: заказ уходит в систему центра («Заказы») так же, как с сайта.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, TextInput, View } from 'react-native';

import { insertLead, productImg, WA } from '@/lib/api';
import { useApp } from '@/lib/app';
import { loc } from '@/lib/fmt';
import { B, BackBar, Btn, Card, Chip, Empty, H1, Icon, inputStyle, Mute, Page, Rise, Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';
import { Field } from './signup';

export default function Cart() {
  const { t, lang, catalog, cart, setCart, session } = useApp();
  const rows = cart.map((r) => {
    const p = (catalog?.shop || []).find((x) => x.id === r.pid);
    return p ? { r, p, sum: ((r.v === 'pdf' && p.ePrice ? p.ePrice : p.price) || 0) * r.q } : null;
  }).filter(Boolean) as { r: typeof cart[number]; p: any; sum: number }[];
  const total = rows.reduce((a, x) => a + x.sum, 0);
  const onlyPdf = rows.length > 0 && rows.every((x) => x.r.v === 'pdf');
  const [name, setName] = useState(session?.ui === 'student' ? session.name : '');
  const [phone, setPhone] = useState('+992 ');
  const [del, setDel] = useState<'dl1' | 'dl2' | 'dl3'>(onlyPdf ? 'dl3' : 'dl1');
  const [pay, setPay] = useState<'alif' | 'esh'>('alif');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<null | { no: string; msg: string }>(null);
  const q = (i: number, d: number) => setCart((c) => c.map((r, j) => (j === i ? { ...r, q: r.q + d } : r)).filter((r) => r.q > 0));
  const vName = (v: string) => (v === 'print' ? t('print') : v === 'pdf' ? t('pdf') : t('pcs'));

  const order = async () => {
    if (name.trim().length < 2) { setErr(t('needName')); return; }
    if (phone.replace(/\D/g, '').length < 9) { setErr(t('needPhone')); return; }
    setBusy(true); setErr('');
    const no = orderNo();
    const msg = `${lang === 'tj' ? 'Фармоиш' : 'Заказ'} ${no}\n${rows.map((x) => `• ${loc(lang, x.p.name)} (${vName(x.r.v)}) × ${x.r.q} = ${x.sum} ${t('som')}`).join('\n')}\n${t('total')}: ${total} ${t('som')}\n${t('yourName')}: ${name}\n${t('yourPhone')}: ${phone}\n${t('delivery')}: ${t(del)}\n${t('pay')}: ${t(pay)}`;
    try {
      await insertLead({ kind: 'order', name: name.trim(), phone, lang, data: { no, sum: total, delivery: t(del), pay: t(pay), source: 'app',
        items: rows.map((x) => ({ id: 'p' + x.p.id, name: x.p.name?.ru || loc(lang, x.p.name), variant: vName(x.r.v), q: x.r.q, price: x.r.v === 'pdf' && x.p.ePrice ? x.p.ePrice : x.p.price, sum: x.sum })) } });
      setDone({ no, msg }); setCart(() => []);
    } catch { setErr(t('orderFail')); }
    setBusy(false);
  };

  if (done) {
    return (
      <Page bottom={40} header={<BackBar onBack={() => router.back()} />}>
        <Rise style={{ alignItems: 'center', gap: 12, marginTop: 20 }}>
          <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={38} color={C.bg} width={3} /></View>
          <H1 style={{ textAlign: 'center', fontSize: 26 }}>{t('orderH', { n: done.no })}</H1>
          <Mute style={{ textAlign: 'center' }}>{t('orderP')}</Mute>
        </Rise>
        <Btn title={t('orderWa')} onPress={() => Linking.openURL(`${WA}?text=${encodeURIComponent(done.msg)}`)} />
        <Btn kind="line" title={t('back')} onPress={() => router.back()} />
      </Page>
    );
  }

  return (
    <Page bottom={40} header={<BackBar title={t('cart')} onBack={() => router.back()} />}>
      {!rows.length ? <Empty text={t('cartEmpty')} icon="cart" /> : (
        <>
          {rows.map((x, i) => (
            <Rise key={`${x.r.pid}${x.r.v}`} delay={i * 40}>
              <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12 }}>
                <Image source={{ uri: productImg(x.p) }} style={{ width: 64, height: 64, borderRadius: 14 }} contentFit="cover" />
                <View style={{ flex: 1 }}>
                  <B numberOfLines={2} style={{ fontSize: 14 }}>{loc(lang, x.p.name)}</B>
                  <Mute style={{ fontSize: 12 }}>{vName(x.r.v)} · {x.r.v === 'pdf' && x.p.ePrice ? x.p.ePrice : x.p.price} {t('som')}</Mute>
                  <Text style={{ fontFamily: F.mono, color: C.lime, marginTop: 2 }}>{x.sum} {t('som')}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Tap onPress={() => q(i, -1)} label="−" style={qb}><Icon name="minus" size={16} /></Tap>
                  <Text style={{ fontFamily: F.mono, color: C.ink, minWidth: 18, textAlign: 'center' }}>{x.r.q}</Text>
                  <Tap onPress={() => q(i, 1)} label="+" style={qb}><Icon name="plus" size={16} /></Tap>
                </View>
              </Card>
            </Rise>
          ))}
          <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <B style={{ fontSize: 18 }}>{t('total')}</B>
            <Text style={{ fontFamily: F.mono, fontSize: 24, color: C.lime }}>{total} {t('som')}</Text>
          </Card>
          <Card style={{ gap: 12 }}>
            <Field label={t('yourName')}><TextInput value={name} onChangeText={setName} autoComplete="name" style={inputStyle} accessibilityLabel={t('yourName')} /></Field>
            <Field label={t('yourPhone')}><TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" style={inputStyle} accessibilityLabel={t('yourPhone')} /></Field>
            <Field label={t('delivery')}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {(onlyPdf ? ['dl3'] : ['dl1', 'dl2']).map((d) => <Chip key={d} title={t(d as any)} on={del === d} onPress={() => setDel(d as any)} />)}
              </View>
            </Field>
            <Field label={t('pay')}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Chip title={t('alif')} on={pay === 'alif'} onPress={() => setPay('alif')} />
                <Chip title={t('esh')} on={pay === 'esh'} onPress={() => setPay('esh')} />
              </View>
            </Field>
            {err ? <Text style={{ color: C.coral, fontFamily: F.semi }}>{err}</Text> : null}
            <Btn title={`${t('order')} · ${total} ${t('som')}`} onPress={order} busy={busy} />
          </Card>
        </>
      )}
    </Page>
  );
}

const orderNo = () => 'Z-' + String(Date.now()).slice(-6);
const qb = { width: 34, height: 34, borderRadius: 17, backgroundColor: C.bg3, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' } as const;
