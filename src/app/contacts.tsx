// Контакты центра: Telegram-бот, WhatsApp, звонок, Instagram, сайт, адрес. Всё меняется в системе
// («Сайт» → «Приложение и бот» → «Контакты»).
import { router } from 'expo-router';
import { Linking, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { contactsOf } from '@/lib/api';
import { useApp } from '@/lib/app';
import { loc } from '@/lib/fmt';
import { B, BackBar, Btn, Card, Glow, H1, Icon, IconTile, Mute, Page, Rise, Serif, Tap, type IconName } from '@/ui/kit';
import { C, F } from '@/ui/theme';

const TG = 'M21.5 3.5 2.8 10.7c-.9.4-.9 1.6.1 1.9l4.6 1.5 1.8 5.6c.3.9 1.4 1.1 2 .4l2.6-2.7 4.7 3.5c.8.6 1.9.1 2.1-.9L23 4.8c.2-1-.7-1.7-1.5-1.3zM7.5 14l11-8';

function Row({ icon, color, title, sub, onPress, delay }: { icon: IconName; color: string; title: string; sub: string; onPress: () => void; delay: number }) {
  return (
    <Rise delay={delay}>
      <Tap onPress={onPress} label={title}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <IconTile name={icon} color={color} />
          <View style={{ flex: 1 }}><B>{title}</B><Mute style={{ fontSize: 13.5 }} numberOfLines={2}>{sub}</Mute></View>
          <Icon name="next" color={C.lime} />
        </Card>
      </Tap>
    </Rise>
  );
}

export default function Contacts() {
  const { t, lang, catalog } = useApp();
  const ct = contactsOf(catalog?.contacts);
  const addr = ct.address ? loc(lang, ct.address) : catalog?.address || '';
  const open = (u: string) => Linking.openURL(u).catch(() => {});
  return (
    <Page bottom={40} header={<BackBar title={t('ctH')} onBack={() => router.back()} />}>
      <Rise><H1 style={{ fontSize: 28 }}>{t('ctH')} <Serif style={{ fontSize: 30 }}>Zihn</Serif></H1><Mute style={{ marginTop: 6 }}>{t('ctP')}</Mute></Rise>
      {/* Telegram-бот — главный канал связи */}
      <Rise delay={60}>
        <Tap onPress={() => open(ct.tgUrl)} label={t('ctBot')}>
          <View style={{ borderRadius: 28, backgroundColor: '#229ED9', padding: 22, overflow: 'hidden' }}>
            <Glow color="#ffffff" size={260} style={{ right: -110, top: -120 }} opacity={0.25} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
                <Svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#229ED9" strokeWidth={2} strokeLinejoin="round"><Path d={TG} /></Svg>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.headM, fontSize: 18, color: '#fff' }}>{t('ctBot')}</Text>
                <Text style={{ fontFamily: F.mono, fontSize: 14, color: '#e6f5fd' }}>@{ct.tg}</Text>
              </View>
            </View>
            <Text style={{ fontFamily: F.med, fontSize: 14.5, lineHeight: 21, color: '#f0f9ff', marginTop: 12 }}>{t('ctBotP')}</Text>
            <View style={{ marginTop: 16, backgroundColor: '#fff', borderRadius: 99, minHeight: 50, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.semi, color: '#1a7fb0', fontSize: 15 }}>{t('ctBotBtn')} →</Text>
            </View>
          </View>
        </Tap>
      </Rise>
      {/* Сайт */}
      <Rise delay={120}>
        <Tap onPress={() => open(ct.site)} label={t('ctSite')}>
          <View style={{ borderRadius: 28, backgroundColor: C.lime, padding: 22, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', right: -40, top: -40, width: 160, height: 160, borderRadius: 99, borderWidth: 20, borderColor: 'rgba(6,33,15,0.08)' }} />
            <Text style={{ fontFamily: F.monoM, fontSize: 11, letterSpacing: 1.2, color: C.limeInk, opacity: 0.7 }}>{t('ctSite').toUpperCase()}</Text>
            <Text style={{ fontFamily: F.serif, fontSize: 32, color: C.limeInk, marginTop: 6 }}>{ct.siteName}</Text>
            <Text style={{ fontFamily: F.med, fontSize: 14.5, color: C.limeInk, opacity: 0.85, marginTop: 4 }}>{t('ctSiteP')}</Text>
            <View style={{ marginTop: 16, backgroundColor: C.limeInk, borderRadius: 99, minHeight: 50, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.semi, color: C.lime, fontSize: 15 }}>{t('ctSiteBtn')} →</Text>
            </View>
          </View>
        </Tap>
      </Rise>
      <Row delay={180} icon="chat" color="#25D366" title={t('ctWa')} sub={ct.phone} onPress={() => open(ct.wa)} />
      <Row delay={220} icon="phone" color={C.mint} title={t('ctCall')} sub={ct.phone} onPress={() => open(ct.tel)} />
      <Row delay={260} icon="photo" color={C.amber} title={t('ctIg')} sub={'@' + ct.ig} onPress={() => open(ct.igUrl)} />
      <Rise delay={300}>
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <IconTile name="home" color={C.blue} />
            <View style={{ flex: 1 }}><B>{t('ctAddr')}</B><Mute style={{ fontSize: 13.5 }}>{lang === 'tj' ? 'Истаравшан, Тоҷикистон' : 'Истаравшан, Таджикистан'}{addr ? ` · ${addr}` : ''}</Mute></View>
          </View>
          {addr ? <Btn kind="line" small title={t('ctMap')} onPress={() => open('https://maps.google.com/?q=' + encodeURIComponent('Истаравшан ' + addr))} />
            : <Mute style={{ fontSize: 12.5 }}>{t('ctAddrSoon')}</Mute>}
        </Card>
      </Rise>
    </Page>
  );
}
