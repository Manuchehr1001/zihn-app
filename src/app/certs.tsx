// Электронные сертификаты студента (выдаёт система центра после окончания курса).
import { router, useLocalSearchParams } from 'expo-router';
import { Share, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useApp } from '@/lib/app';
import { cname, fday } from '@/lib/fmt';
import { byId, stuName, type Cert } from '@/lib/model';
import { BackBar, Btn, Empty, Glow, Page, Rise, Tap, Wordmark } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export function CertView({ c, small }: { c: Cert; small?: boolean }) {
  const { db, lang, t } = useApp();
  const st = byId(db.students, c.studentId), co = byId(db.courses, c.courseId);
  const k = small ? 0.62 : 1;
  return (
    <View style={{ borderRadius: 26 * k, backgroundColor: '#f6fbf3', padding: 22 * k, overflow: 'hidden', borderWidth: 1, borderColor: '#dfeadb' }}>
      <View style={{ position: 'absolute', left: 10 * k, right: 10 * k, top: 10 * k, bottom: 10 * k, borderRadius: 18 * k, borderWidth: 1.5, borderColor: '#c8dcc2' }} />
      <Glow color={C.lime} size={300 * k} style={{ right: -120 * k, top: -140 * k }} opacity={0.45} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontFamily: F.logo, color: '#0d3b25', fontSize: 22 * k }}>Zihn<Text style={{ color: '#6f9a12', fontSize: 12 * k }}> ai</Text></Text>
        <Text style={{ fontFamily: F.mono, color: '#4f7a62', fontSize: 11 * k }}>№ {c.no}</Text>
      </View>
      <Text style={{ fontFamily: F.head, color: '#0d3b25', fontSize: 26 * k, marginTop: 18 * k, letterSpacing: 2 * k }}>{t('certTitle').toUpperCase()}</Text>
      <Text style={{ fontFamily: F.med, color: '#4f7a62', fontSize: 13 * k }}>{t('certOf')}</Text>
      <Text style={{ fontFamily: F.med, color: '#4f7a62', fontSize: 13 * k, marginTop: 14 * k }}>{t('certText')}</Text>
      <Text style={{ fontFamily: F.serif, color: '#0d3b25', fontSize: 30 * k, lineHeight: 38 * k, marginTop: 4 * k }} numberOfLines={2}>{stuName(st)}</Text>
      <Text style={{ fontFamily: F.med, color: '#4f7a62', fontSize: 13 * k, marginTop: 6 * k }}>{t('certDone')}</Text>
      <Text style={{ fontFamily: F.headM, color: '#0d3b25', fontSize: 19 * k, marginTop: 4 * k }}>«{cname(lang, co)}»</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 20 * k }}>
        <View style={{ gap: 2 }}>
          <Text style={{ fontFamily: F.semi, color: '#4f7a62', fontSize: 11 * k }}>{t('certGiven')}: {fday(lang, c.date)} {c.date.slice(0, 4)}</Text>
          {c.score != null ? <Text style={{ fontFamily: F.semi, color: '#4f7a62', fontSize: 11 * k }}>{t('certScore')}: {Math.round(c.score)} / 100</Text> : null}
          <Text style={{ fontFamily: F.semi, color: '#4f7a62', fontSize: 11 * k }}>{t('certCenter')}</Text>
        </View>
        <Svg width={64 * k} height={64 * k} viewBox="0 0 64 64">
          <Circle cx="32" cy="28" r="20" fill="#c8f53b" stroke="#0d3b25" strokeWidth="2" />
          <Path d="M22 44l-4 16 14-7 14 7-4-16" fill="#0d3b25" />
          <Path d="M24 28l6 6 11-12" stroke="#0d3b25" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
    </View>
  );
}

export default function Certs() {
  const { db, session, t, lang } = useApp();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const sid = session?.studentId;
  const list = db.certs.filter((c) => String(c.studentId) === String(sid)).sort((a, b) => b.date.localeCompare(a.date));
  const one = id ? list.find((c) => String(c.id) === id) : undefined;
  const share = (c: Cert) => {
    const co = byId(db.courses, c.courseId);
    Share.share({ message: `🎓 ${t('certTitle')} Zihn AI № ${c.no}\n${stuName(byId(db.students, c.studentId))} — «${cname(lang, co)}»\nzihnai.org` }).catch(() => {});
  };
  return (
    <Page bottom={40} header={<BackBar title={t('myCerts')} onBack={() => router.back()} />}>
      {one ? (
        <>
          <Rise><CertView c={one} /></Rise>
          <Btn title={t('certShare')} onPress={() => share(one)} />
        </>
      ) : !list.length ? <Empty text={t('noCerts')} icon="cert" /> : list.map((c, i) => (
        <Rise key={c.id} delay={i * 80}>
          <Tap onPress={() => router.setParams({ id: String(c.id) })} label={c.no}><CertView c={c} small /></Tap>
        </Rise>
      ))}
      {!one && list.length ? <View style={{ alignItems: 'center', marginTop: 6 }}><Wordmark size={18} /></View> : null}
    </Page>
  );
}
