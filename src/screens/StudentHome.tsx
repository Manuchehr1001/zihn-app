// Главная студента: уровень и XP, подарки, быстрые разделы, ближайший урок, баллы, задания, оплата.
// Если студент зарегистрировался сам и ещё не в группе — приглашение на пробный урок.
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useApp, useFeature, useTrialOn } from '@/lib/app';
import { cname, fdate, money, when } from '@/lib/fmt';
import { activeEnr, attStats, avgGrade, byId, courseOf, nextLessons, payInfo, todayTJ } from '@/lib/model';
import { B, Bar, Btn, Card, Glow, H2, Icon, IconTile, Label, Mute, Num, Ring, Rise, Section, T, Tap } from '@/ui/kit';
import { GradsSlider } from './Grads';
import { OpeningBanner } from './Opening';
import { C, F } from '@/ui/theme';
import { GiftCard, MainMenu, QuickGrid, ReviewSheet, TrialPill } from './parts';

export function LevelCard() {
  const { me, t, L, session } = useApp();
  if (!me?.student || !me.lvl) return null;
  const lv = me.lvl, xp = me.xp || 0, pct = lv.max ? 100 : ((xp - lv.from) / (lv.to - lv.from)) * 100;
  const first = (session?.name || '').split(' ')[0];
  return (
    <Rise>
      <View style={{ borderRadius: 28, backgroundColor: C.bg3, borderWidth: 1, borderColor: C.line, padding: 20, overflow: 'hidden' }}>
        <Glow size={300} style={{ right: -120, top: -130 }} opacity={0.3} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ flex: 1 }}>
            {first ? <Mute style={{ fontSize: 13 }}>{t('hi')}, {first}! 👋</Mute> : null}
            <Text style={{ fontFamily: F.serif, color: C.lime, fontSize: 26, marginTop: 4 }}>{L.lvlNames[lv.level - 1]}</Text>
            <Mute style={{ fontSize: 13, marginTop: 2 }}>{t('level')} {lv.level} / 10</Mute>
          </View>
          <Ring pct={pct} size={78}>
            <Num style={{ fontSize: 24, color: C.lime }}>{lv.level}</Num>
          </Ring>
        </View>
        <View style={{ marginTop: 16 }}><Bar pct={pct} /></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
          <Text style={{ fontFamily: F.mono, fontSize: 12, color: C.soft }}>{xp.toLocaleString('ru-RU')} XP</Text>
          <Mute style={{ fontSize: 12 }}>{lv.max ? t('maxLevel') : t('toNext', { n: lv.level + 1, x: lv.to - xp })}</Mute>
        </View>
      </View>
    </Rise>
  );
}

export default function StudentHome() {
  const { db, session, t, lang, me, gifts, reviewed } = useApp();
  const sid = session?.studentId || 0;
  const today = todayTJ();
  const enrolled = db.enr.some((e) => e.studentId === sid);
  const next = nextLessons(db, sid, 1)[0];
  const avg = avgGrade(db, sid), att = attStats(db, sid);
  const gids = new Set(activeEnr(db, sid).map((e) => e.groupId));
  const hws = db.hw.filter((h) => gids.has(h.groupId) && !db.subs.some((x) => x.hwId === h.id && x.studentId === sid))
    .sort((a, b) => a.due.localeCompare(b.due)).slice(0, 2);
  const pays = db.enr.filter((e) => e.studentId === sid).map((e) => ({ e, pi: payInfo(db, e) })).filter((x) => x.pi && x.pi.state !== 'closed');
  const pay = pays.find((x) => x.pi!.state === 'over') || pays.find((x) => x.pi!.state === 'soon' || x.pi!.state === 'ok') || pays[0];
  // курс окончен, а отзыва ещё нет — спросим
  const cert = db.certs.find((c) => String(c.studentId) === String(sid) && !reviewed.includes(`course:${c.id}`));
  const certCourse = cert ? cname(lang, byId(db.courses, cert.courseId)) : '';
  const [rv, setRv] = useState(false);
  const on = useFeature(), trialOn = useTrialOn();

  // уровень, сразу под ним меню главного (расписание, оценки, домашка, оплата, сертификаты), затем пробный урок
  return (
    <>
      <LevelCard />
      {/* День открытия — большой баннер с обратным отсчётом */}
      <OpeningBanner onPress={() => router.push({ pathname: '/register', params: { mode: 'opening' } })} />
      <MainMenu sid={sid} />
      {!enrolled ? (
        <>
          {trialOn ? <TrialPill /> : null}
          <Card accent={C.mint}><Mute style={{ color: C.mint, fontFamily: F.semi }}>{t('notEnrolled')}</Mute></Card>
        </>
      ) : null}
      {enrolled ? (
        <Rise delay={120}>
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
              <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', marginTop: 12 }}>
                <IconTile name="calendar" color={C.lime} />
                <View style={{ flex: 1 }}>
                  <H2 style={{ fontSize: 17 }}>{cname(lang, courseOf(db, next.g))}</H2>
                  <Mute style={{ marginTop: 2, fontSize: 13.5 }}>
                    {when(t, lang, next.d, next.g.time).day}, {next.g.time}{next.g.room ? ` · ${t('room')} ${next.g.room}` : ''} · {t('group')} {next.g.name}
                  </Mute>
                </View>
              </View>
            ) : <Mute style={{ marginTop: 8 }}>{t('noLessons')}</Mute>}
          </Card>
        </Rise>
      ) : null}
      {on('gifts') ? <GiftCard /> : null}
      <Section label={t('more')} />
      <QuickGrid items={[
        ...(on('library') ? [{ icon: 'book', label: 'qLib', go: () => router.push('/library') } as const] : []),
        ...(on('gifts') ? [{ icon: 'gift', label: 'qGifts', go: () => router.push('/gifts'), color: gifts?.boxes ? C.lime : undefined, badge: gifts?.boxes } as const] : []),
        { icon: 'courses', label: 'tab_courses', go: () => router.navigate('/courses') },
        { icon: 'chat', label: 'qContacts', go: () => router.push('/contacts') },
      ]} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1, gap: 2 }}><Mute style={{ fontSize: 12 }}>{t('avg')}</Mute><Num style={{ color: C.mint }}>{avg ?? '—'}</Num><Mute style={{ fontSize: 12 }}>{t('of100')}</Mute></Card>
        <Card style={{ flex: 1, gap: 2 }}><Mute style={{ fontSize: 12 }}>{t('att')}</Mute><Num>{att == null ? '—' : att + '%'}</Num><Mute style={{ fontSize: 12 }}>{t('perAll')}</Mute></Card>
      </View>
      {me?.student ? (
        <Tap onPress={() => router.navigate('/rank')} label={t('tab_rank')}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Card style={{ flex: 1, gap: 2 }}><Mute style={{ fontSize: 12 }}>{t('placeInGroup')}</Mute><Num>{me.place ?? '—'}<Mute> / {me.of}</Mute></Num></Card>
            <Card style={{ flex: 1, gap: 2 }}><Mute style={{ fontSize: 12 }}>{t('xpMonth')}</Mute><Num style={{ color: C.lime }}>{me.monthXp ?? 0}</Num></Card>
          </View>
        </Tap>
      ) : null}
      {enrolled ? (
        <Card>
          <Label>{t('hwH')}</Label>
          {hws.length ? hws.map((h) => (
            <View key={h.id} style={{ marginTop: 12 }}>
              <B>{h.title}</B>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, gap: 10 }}>
                <T style={{ color: h.due < today ? C.coral : C.amber, fontFamily: F.semi, fontSize: 13, flex: 1 }}>{h.due < today ? t('hwLate') : t('hwDue', { d: fdate(lang, h.due) })}</T>
                <Btn small title={t('submit')} onPress={() => router.push({ pathname: '/hw/[id]', params: { id: String(h.id) } })} />
              </View>
            </View>
          )) : <Mute style={{ marginTop: 8 }}>{t('noHw')}</Mute>}
        </Card>
      ) : null}
      {on('games') ? <Tap onPress={() => router.navigate('/games')} label={t('gamesH')}>
        <Card accent={C.lime} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <IconTile name="games" />
          <View style={{ flex: 1 }}><B>{t('gamesH')}</B><Mute style={{ fontSize: 13 }}>{t('gAiP')} · JavaScript · HTML</Mute></View>
          <Icon name="next" color={C.lime} />
        </Card>
      </Tap> : null}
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
      {cert ? (
        <Card accent={C.gold} style={{ gap: 10 }}>
          <B>{t('rvCourse', { c: certCourse })}</B>
          <Btn kind="ghost" title={t('writeReview')} onPress={() => setRv(true)} />
          <ReviewSheet open={rv} ctx="course" refId={String(cert.id)} course={certCourse} title={t('rvCourse', { c: certCourse })} onClose={() => setRv(false)} />
        </Card>
      ) : null}
      <Section label={lang === 'tj' ? 'Хатмкунандагон' : 'Выпускники'} />
      <GradsSlider />
    </>
  );
}
