// «Сегодня» для учителя: уроки дня, работы на проверке, средний балл и посещаемость групп, кому нужно внимание.
import { router } from 'expo-router';
import { View } from 'react-native';

import { useApp } from '@/lib/app';
import { cname } from '@/lib/fmt';
import { courseOf, groupStudents, hasLessonOn, pastLessons, staffGroups, todayTJ } from '@/lib/model';
import { B, Btn, Card, Chip, Label, Mute, Num, T, H2 } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function TeacherHome() {
  const { db, session, t, lang } = useApp();
  const today = todayTJ();
  const groups = staffGroups(db, session?.userId || 0, session?.role || 'teacher');
  const gids = new Set(groups.map((g) => g.id));
  const todays = groups.filter((g) => hasLessonOn(db, g, today)).sort((a, b) => a.time.localeCompare(b.time));
  const myHw = db.hw.filter((h) => gids.has(h.groupId));
  const toCheck = db.subs.filter((x) => myHw.some((h) => h.id === x.hwId) && (x.grade == null)).length;
  const grs = db.grades.filter((x) => gids.has(x.groupId));
  const avg = grs.length ? Math.round(grs.reduce((a, x) => a + (+x.value || 0), 0) / grs.length) : null;
  let ok = 0, n = 0;
  for (const k in db.att) { if (!gids.has(+k.split('|')[0])) continue; n++; if (db.att[k] === 'p' || db.att[k] === 'l') ok++; }
  const att = n ? Math.round((ok / n) * 100) : null;

  // кому нужно внимание: пропуски подряд и несданные задания
  const alerts: { name: string; text: string; color: string }[] = [];
  for (const g of groups) {
    const lessons = pastLessons(db, g, 4);
    for (const s of groupStudents(db, g.id)) {
      let miss = 0;
      for (const d of lessons) { const v = db.att[`${g.id}|${d}|${s.id}`]; if (v === 'a') miss++; else if (v) break; }
      if (miss >= 2) alerts.push({ name: `${s.first} ${(s.last || '')[0] || ''}.`, text: t('missedTwice', { n: miss }), color: C.coral });
      const late = db.hw.filter((h) => h.groupId === g.id && h.due < today && !db.subs.some((x) => x.hwId === h.id && x.studentId === s.id)).length;
      if (late >= 2) alerts.push({ name: `${s.first} ${(s.last || '')[0] || ''}.`, text: t('noHwN', { n: late }), color: C.amber });
    }
  }
  const cnt = todays.length;
  const word = cnt === 1 ? t('tLesson1') : cnt > 1 && cnt < 5 ? t('tLessons2') : t('tLessons5');

  return (
    <>
      <Card fill={C.bg3}>
        <Mute style={{ fontSize: 13 }}>{t('hi')}, {(session?.name || '').split(' ')[0]}!</Mute>
        <H2 style={{ marginTop: 2 }}>{cnt ? t('tToday', { n: `${cnt} ${word}` }) : t('tLessons0')}</H2>
        {toCheck ? <Mute style={{ marginTop: 4 }}>{t('toCheck', { n: toCheck })}</Mute> : null}
      </Card>
      {!groups.length ? <Card><Mute>{t('noGroups')}</Mute></Card> : null}
      {todays.map((g) => {
        const studs = groupStudents(db, g.id), marked = studs.filter((s) => db.att[`${g.id}|${today}|${s.id}`]).length;
        return (
          <Card key={g.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Num style={{ color: C.lime, fontSize: 22 }}>{g.time}</Num>
              <Chip title={t('marked', { a: marked, b: studs.length })} color={marked === studs.length && studs.length ? C.mint : undefined} />
            </View>
            <H2 style={{ marginTop: 8 }}>{cname(lang, courseOf(db, g))}</H2>
            <Mute style={{ fontSize: 14 }}>{t('group')} {g.name}{g.room ? ` · ${t('room')} ${g.room}` : ''} · {studs.length} {t('students')}</Mute>
            <Btn title={t('openJournal')} onPress={() => router.push({ pathname: '/journal', params: { g: String(g.id) } })} style={{ marginTop: 12 }} />
          </Card>
        );
      })}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1 }}><Mute style={{ fontSize: 12 }}>{t('avgGroups')}</Mute><Num style={{ color: C.mint, marginTop: 4 }}>{avg ?? '—'}</Num></Card>
        <Card style={{ flex: 1 }}><Mute style={{ fontSize: 12 }}>{t('att')}</Mute><Num style={{ marginTop: 4 }}>{att == null ? '—' : att + '%'}</Num></Card>
      </View>
      <Card>
        <Label>{t('attention')}</Label>
        {alerts.length ? alerts.slice(0, 8).map((a, i) => (
          <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 11, borderBottomWidth: i < alerts.length - 1 ? 1 : 0, borderBottomColor: C.line }}>
            <B>{a.name}</B><T style={{ color: a.color, fontSize: 14, fontFamily: F.semi }}>{a.text}</T>
          </View>
        )) : <Mute style={{ marginTop: 8 }}>{t('allGood')}</Mute>}
      </Card>
    </>
  );
}
