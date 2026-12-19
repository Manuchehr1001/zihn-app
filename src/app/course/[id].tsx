// Страница курса: описание, для кого, программа, итоговый проект, запись и пробный урок.
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/lib/app';
import { cname, loc } from '@/lib/fmt';
import { WD } from '@/lib/i18n';
import { B, Btn, Card, Chip, Icon, Label, Mute, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function Course() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { catalog, t, lang, L } = useApp();
  const ins = useSafeAreaInsets();
  const c: any = (catalog?.courses || []).find((x: any) => String(x.id) === String(id));
  if (!c) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  const s = c.site || {}, prog: string[] = (s.prog && (s.prog[lang]?.length ? s.prog[lang] : s.prog.ru)) || [];
  const trialOk = catalog?.trial?.on !== false && (!(catalog?.trial?.courses || []).length || (catalog?.trial?.courses || []).includes(Number(c.id)));
  const go = (opening: boolean) => router.push({ pathname: '/register', params: opening ? { mode: 'opening', course: String(c.id) } : { mode: 'course', course: String(c.id) } });
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 18, paddingTop: ins.top + 10, paddingBottom: ins.bottom + 30, gap: 12 }}>
      <Chip title={`← ${t('back')}`} onPress={() => router.back()} />
      <Card fill={c.col || C.lime}>
        <Text style={{ fontFamily: F.headX, fontSize: 12, color: C.limeInk, opacity: 0.7 }}>{(c.cat || '').toUpperCase()} · {t('fmtOff').toUpperCase()}{s.online ? ` · ${t('fmtOn').toUpperCase()}` : ''}</Text>
        <Text style={{ fontFamily: F.headX, fontSize: 22, lineHeight: 28, color: C.limeInk, marginTop: 6 }}>{cname(lang, c)}</Text>
        <Text style={{ fontFamily: F.med, color: C.limeInk, marginTop: 8, fontSize: 15, lineHeight: 21 }}>{loc(lang, s.desc)}</Text>
      </Card>
      {/* запись — сразу под названием курса, чтобы было видно, куда нажать */}
      {trialOk ? <Btn title={`🎓 ${t('trialBtn')}`} onPress={() => router.push({ pathname: '/register', params: { mode: 'trial', course: String(c.id) } })} /> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn kind={trialOk ? 'ghost' : 'main'} title={t('enroll')} onPress={() => go(false)} style={{ flex: 1 }} />
        {catalog?.opening?.open !== false ? <Btn kind="line" title={`🎉 ${t('opLabel')}`} onPress={() => go(true)} style={{ flex: 1 }} /> : null}
      </View>
      <Card>
        {s.who ? <><Label>{t('forWho')}</Label><T style={{ marginTop: 4 }}>{loc(lang, s.who)}</T></> : null}
        <View style={{ flexDirection: 'row', gap: 16, marginTop: s.who ? 14 : 0, flexWrap: 'wrap' }}>
          <View><Label>{t('duration')}</Label><B style={{ marginTop: 4 }}>{L.months(c.months || 1)}</B></View>
          {s.len ? <View><Label>{t('lessonLen')}</Label><B style={{ marginTop: 4 }}>{s.len} {t('min')}</B></View> : null}
          {(s.days || []).length ? <View><Label>{t('days')}</Label><B style={{ marginTop: 4 }}>{s.days.map((d: number) => WD[lang][d]).join(' · ')}</B></View> : null}
        </View>
      </Card>
      {prog.length ? (
        <Card>
          <Label>{t('program')}</Label>
          {prog.map((p, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <Text style={{ fontFamily: F.mono, color: C.lime, width: 22 }}>{i + 1}</Text>
              <T style={{ flex: 1, fontSize: 14 }}>{p}</T>
            </View>
          ))}
        </Card>
      ) : null}
      {s.final ? (
        <Card style={{ flexDirection: 'row', gap: 12 }}>
          <Icon name="medal" color={C.mint} />
          <View style={{ flex: 1 }}><Label>{t('final')}</Label><T style={{ marginTop: 4 }}>{loc(lang, s.final)}</T></View>
        </Card>
      ) : null}
      <Mute style={{ fontSize: 13 }}>{t('priceNote')}</Mute>
      <Btn title={t('enroll')} onPress={() => go(false)} />
    </ScrollView>
  );
}
