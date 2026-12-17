// Главная студента: уровень и XP, ближайший урок, баллы, домашнее задание, игра дня, оплата.
import { router } from 'expo-router';
import { View } from 'react-native';

import { useApp } from '@/lib/app';
import { cname, fdate, money, when } from '@/lib/fmt';
import { activeEnr, attStats, avgGrade, byId, courseOf, nextLessons, payInfo, todayTJ } from '@/lib/model';
import { B, Bar, Btn, Card, Icon, Label, Mute, Num, T, Tap, H2 } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export function LevelCard() {
  const { me, t, L, session } = useApp();
  if (!me?.student || !me.lvl) return null;
  const lv = me.lvl, xp = me.xp || 0, pct = lv.max ? 100 : ((xp - lv.from) / (lv.to - lv.from)) * 100;
  const first = (session?.name || '').split(' ')[0];
  return (
    <Card fill={C.bg3}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          {first ? <Mute style={{ fontSize: 13 }}>{t('hi')}, {first}!</Mute> : null}
          <H2 style={{ marginTop: 2 }}>{t('level')} {lv.level} · {L.lvlNames[lv.level - 1]}</H2>
        </View>
        <View style={{ width: 54, height: 54, borderRadius: 99, borderWidth: 3, borderColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
          <Num style={{ fontSize: 20 }}>{lv.level}</Num>
        </View>
      </View>
      <View style={{ marginTop: 14 }}><Bar pct={pct} /></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        <Mute style={{ fontSize: 12 }}>{xp.toLocaleString('ru-RU')} / {lv.to.toLocaleString('ru-RU')} XP</Mute>
        <Mute style={{ fontSize: 12 }}>{lv.max ? t('maxLevel') : t('toNext', { n: lv.level + 1, x: lv.to - xp })}</Mute>
      </View>
    </Card>
  );
}

export default function StudentHome() {
  const { db, session, t, lang, me } = useApp();
  const sid = session?.studentId || 0;
  const today = todayTJ();
  const next = nextLessons(db, sid, 1)[0];
  const avg = avgGrade(db, sid), att = attStats(db, sid);
  const gids = new Set(activeEnr(db, sid).map((e) => e.groupId));
  const hws = db.hw.filter((h) => gids.has(h.groupId) && !db.subs.some((x) => x.hwId === h.id && x.studentId === sid))
    .sort((a, b) => a.due.localeCompare(b.due)).slice(0, 2);
  const pays = db.enr.filter((e) => e.studentId === sid).map((e) => ({ e, pi: payInfo(db, e) })).filter((x) => x.pi && x.pi.state !== 'closed');
  const pay = pays.find((x) => x.pi!.state === 'over') || pays.find((x) => x.pi!.state === 'soon' || x.pi!.state === 'ok') || pays[0];

  return (
    <>
      <LevelCard />
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Label>{t('nextLesson')}</Label>
          {next && when(t, lang, next.d, next.g.time).soon ? (
            <View style={{ backgroundColor: C.lime, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }}>
              <T style={{ color: C.limeInk, fontFamily: F.semi, fontSize: 12 }}>{when(t, lang, next.d, next.g.time).soon}</T>
            </View>
          ) : null}
        </View>
        {next ? (
          <>
            <H2 style={{ marginTop: 10 }}>{cname(lang, courseOf(db, next.g))}</H2>
            <Mute style={{ marginTop: 4 }}>
              {when(t, lang, next.d, next.g.time).day}, {next.g.time}{next.g.room ? ` · ${t('room')} ${next.g.room}` : ''} · {t('group')} {next.g.name}
            </Mute>
          </>
        ) : <Mute style={{ marginTop: 8 }}>{t('noLessons')}</Mute>}
      </Card>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1 }}><Mute style={{ fontSize: 12 }}>{t('avg')}</Mute><Num style={{ color: C.mint, marginTop: 4 }}>{avg ?? '—'}</Num><Mute style={{ fontSize: 12 }}>{t('of100')}</Mute></Card>
        <Card style={{ flex: 1 }}><Mute style={{ fontSize: 12 }}>{t('att')}</Mute><Num style={{ marginTop: 4 }}>{att == null ? '—' : att + '%'}</Num><Mute style={{ fontSize: 12 }}>{t('perAll')}</Mute></Card>
      </View>
      {me?.student ? (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Card style={{ flex: 1 }}><Mute style={{ fontSize: 12 }}>{t('placeInGroup')}</Mute><Num style={{ marginTop: 4 }}>{me.place ?? '—'}<Mute> / {me.of}</Mute></Num></Card>
          <Card style={{ flex: 1 }}><Mute style={{ fontSize: 12 }}>{t('xpMonth')}</Mute><Num style={{ color: C.lime, marginTop: 4 }}>{me.monthXp ?? 0}</Num></Card>
        </View>
      ) : null}
      <Card>
        <Label>{t('hwH')}</Label>
        {hws.length ? hws.map((h) => (
          <View key={h.id} style={{ marginTop: 10 }}>
            <B>{h.title}</B>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, gap: 10 }}>
              <T style={{ color: h.due < today ? C.coral : C.amber, fontFamily: F.semi, fontSize: 13, flex: 1 }}>{h.due < today ? t('hwLate') : t('hwDue', { d: fdate(lang, h.due) })}</T>
              <Btn title={t('submit')} onPress={() => router.push({ pathname: '/hw/[id]', params: { id: String(h.id) } })} style={{ minHeight: 40 }} />
            </View>
          </View>
        )) : <Mute style={{ marginTop: 8 }}>{t('noHw')}</Mute>}
      </Card>
      <Tap onPress={() => router.push('/game/prompt')} label={t('gameOfDay')}>
        <Card accent={C.lime} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="games" color={C.limeInk} size={26} />
          </View>
          <View style={{ flex: 1 }}><B>{t('gameOfDay')}</B><Mute style={{ fontSize: 13 }}>{t('gameOfDaySub')}</Mute></View>
          <T style={{ color: C.lime, fontSize: 20 }}>→</T>
        </Card>
      </Tap>
      {pay ? (
        <Card accent={pay.pi!.state === 'over' ? C.coral : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Mute style={{ fontSize: 12 }}>{t('payH')} · {cname(lang, courseOf(db, byId(db.groups, pay.e.groupId)))}</Mute>
            <B style={{ marginTop: 2 }}>
              {pay.pi!.state === 'over' ? t('payDebt', { s: money(pay.pi!.amount, t('som')) })
                : pay.pi!.state === 'done' ? t('payDone')
                : t('payNext', { s: money(pay.pi!.amount, t('som')), d: fdate(lang, pay.pi!.date) })}
            </B>
          </View>
          <T style={{ color: pay.pi!.state === 'over' ? C.coral : C.mint, fontFamily: F.semi, fontSize: 13 }}>{pay.pi!.state === 'over' ? t('debt') : t('noDebt')}</T>
        </Card>
      ) : null}
    </>
  );
}
