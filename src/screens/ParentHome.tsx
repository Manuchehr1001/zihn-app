// Главная родителя: дети (у каждого ребёнка свой вход родителя), баллы, посещаемость, уроки, оплата.
import { router } from 'expo-router';
import { Linking, View } from 'react-native';

import { TG_BOT } from '@/lib/api';
import { useApp } from '@/lib/app';
import { cname, fdate, money, when } from '@/lib/fmt';
import { activeEnr, attStats, avgGrade, byId, courseOf, nextLessons, payInfo } from '@/lib/model';
import { B, Btn, Card, Chip, Icon, Label, Mute, Num, Section, T, H2 } from '@/ui/kit';
import { C } from '@/ui/theme';
import { GradsSlider } from './Grads';
import { MainMenu } from './parts';

export default function ParentHome() {
  const { db, session, sessions, active, switchTo, t, lang, me } = useApp();
  const sid = session?.studentId || 0;
  const kid = byId(db.students, sid);
  const enr = activeEnr(db, sid)[0];
  const g = enr ? byId(db.groups, enr.groupId) : undefined;
  const avg = avgGrade(db, sid), att = attStats(db, sid);
  const marks = Object.entries(db.att).filter(([k]) => +k.split('|')[2] === sid)
    .map(([k, v]) => ({ d: k.split('|')[1], g: +k.split('|')[0], v })).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 5);
  const lastMiss = marks.find((m) => m.v === 'a');
  const pays = db.enr.filter((e) => e.studentId === sid).map((e) => ({ e, pi: payInfo(db, e) })).filter((x) => x.pi && x.pi.state !== 'closed');
  const debt = pays.find((x) => x.pi!.state === 'over');
  const pay = debt || pays.find((x) => x.pi!.state === 'soon' || x.pi!.state === 'ok') || pays[0];
  const headline = debt ? t('kidDebt') : lastMiss && lastMiss.d === marks[0]?.d ? t('kidMiss', { d: fdate(lang, lastMiss.d) }) : t('kidOk');
  const next = nextLessons(db, sid, 2);
  const kids = sessions.map((s, i) => ({ s, i })).filter((x) => x.s.ui === 'parent');

  return (
    <>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {kids.map(({ s, i }) => <Chip key={s.token} title={(s.kidName || s.name).split(' ')[0]} on={i === active} onPress={() => switchTo(i)} />)}
        <Chip title={t('addKid')} onPress={() => router.push({ pathname: '/login', params: { role: 'parent' } })} />
      </View>
      <MainMenu sid={sid} />
      <Card fill={C.bg3}>
        <Mute style={{ fontSize: 13 }}>{kid ? `${kid.first} ${kid.last}` : session?.kidName}{g ? ` · ${cname(lang, courseOf(db, g))} · ${g.name}` : ''}</Mute>
        <H2 style={{ marginTop: 4, color: debt ? C.coral : C.ink }}>{headline}</H2>
        <View style={{ flexDirection: 'row', marginTop: 14 }}>
          <View style={{ flex: 1 }}><Num style={{ color: C.mint, fontSize: 24 }}>{avg ?? '—'}</Num><Mute style={{ fontSize: 12 }}>{t('avg')}</Mute></View>
          <View style={{ flex: 1 }}><Num style={{ fontSize: 24 }}>{att == null ? '—' : att + '%'}</Num><Mute style={{ fontSize: 12 }}>{t('att')}</Mute></View>
          <View style={{ flex: 1 }}><Num style={{ fontSize: 24 }}>{me?.place ?? '—'}</Num><Mute style={{ fontSize: 12 }}>{t('placeShort')}</Mute></View>
        </View>
      </Card>
      {next.length ? (
        <Card>
          <Label>{t('nextLesson')}</Label>
          {next.map((x) => {
            const w = when(t, lang, x.d, x.g.time);
            return <View key={x.d + x.g.id} style={{ marginTop: 10 }}><B>{w.day}, {x.g.time}{w.soon ? ` · ${w.soon}` : ''}</B><Mute style={{ fontSize: 13 }}>{cname(lang, courseOf(db, x.g))}{x.g.room ? ` · ${t('room')} ${x.g.room}` : ''}</Mute></View>;
          })}
        </Card>
      ) : null}
      <Card>
        <Label>{t('lastLessons')}</Label>
        {marks.length ? marks.map((m) => {
          const gr = db.grades.find((x) => x.studentId === sid && x.groupId === m.g && x.date === m.d);
          const col = m.v === 'p' ? C.mint : m.v === 'l' ? C.amber : m.v === 'a' ? C.coral : C.blue;
          return (
            <View key={m.d + m.g} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <View><B>{fdate(lang, m.d)}</B><T style={{ color: col, fontSize: 13 }}>{t(('st_' + m.v) as any)}</T></View>
              <Num style={{ fontSize: 18 }}>{gr ? gr.value : '—'}</Num>
            </View>
          );
        }) : <Mute style={{ marginTop: 8 }}>{t('noLessons')}</Mute>}
      </Card>
      {pay ? (
        <Card accent={debt ? C.coral : undefined}>
          <Mute style={{ fontSize: 12 }}>{t('payH')}</Mute>
          <B style={{ marginTop: 4 }}>
            {pay.pi!.state === 'over' ? t('payDebt', { s: money(pay.pi!.amount, t('som')) })
              : pay.pi!.state === 'done' ? t('payDone') : t('payNext', { s: money(pay.pi!.amount, t('som')), d: fdate(lang, pay.pi!.date) })}
          </B>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Btn title={t('payReq')} onPress={() => Linking.openURL(TG_BOT)} style={{ flex: 1, minHeight: 44 }} />
            <Btn kind="ghost" title={t('sendCheck')} onPress={() => Linking.openURL(TG_BOT)} style={{ flex: 1, minHeight: 44 }} />
          </View>
        </Card>
      ) : null}
      <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Icon name="bell" color={C.lime} />
        <T style={{ flex: 1, fontSize: 14 }}>{t('parentNote')}</T>
      </Card>
      <Section label={lang === 'tj' ? 'Хатмкунандагон' : 'Выпускники'} />
      <GradsSlider />
    </>
  );
}
