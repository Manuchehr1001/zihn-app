// «Моя учёба» студента (и ребёнка у родителя): расписание, оценки и посещаемость, задания, оплата.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useApp } from '@/lib/app';
import { cname, fdate, money, when } from '@/lib/fmt';
import { WD } from '@/lib/i18n';
import { activeEnr, byId, courseOf, nextLessons, payInfo, todayTJ } from '@/lib/model';
import { B, BackBar, Bar, Btn, Card, Empty, H2, Label, Mute, Num, Page, Rise, Segs, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

type Tab = 'sched' | 'grades' | 'hw' | 'pay';
const ATT_COL: Record<string, string> = { p: C.mint, l: C.amber, a: C.coral, e: C.blue };

export default function My() {
  const { tab: t0 } = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(t0 === 'grades' || t0 === 'hw' || t0 === 'pay' ? t0 : 'sched');
  const { db, session, t, lang } = useApp();
  const sid = session?.studentId || 0;
  const today = todayTJ();
  const ens = activeEnr(db, sid);
  const gids = new Set(ens.map((e) => e.groupId));

  const sched = () => {
    const next = nextLessons(db, sid, 8);
    if (!ens.length) return <Empty text={t('notEnrolled')} icon="calendar" />;
    return (
      <>
        {ens.map((e, i) => {
          const g = byId(db.groups, e.groupId); if (!g) return null;
          const c = courseOf(db, g), tch = db.users.find((u) => String(u.id) === String(g.teacherId));
          return (
            <Rise key={e.id} delay={i * 60}>
              <Card style={{ gap: 6 }}>
                <H2 style={{ fontSize: 17 }}>{cname(lang, c)}</H2>
                <Mute style={{ fontSize: 13.5 }}>{t('group')} {g.name}{g.room ? ` · ${t('room')} ${g.room}` : ''}{tch ? ` · ${tch.name}` : ''}</Mute>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                  {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                    const on = (g.days || []).includes(d);
                    return (
                      <View key={d} style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.lime : C.bg3 }}>
                        <Text style={{ fontFamily: F.bold, fontSize: 12, color: on ? C.limeInk : C.dim }}>{WD[lang][d]}</Text>
                      </View>
                    );
                  })}
                  <View style={{ justifyContent: 'center', marginLeft: 6 }}><Text style={{ fontFamily: F.mono, color: C.lime, fontSize: 18 }}>{g.time}</Text></View>
                </View>
              </Card>
            </Rise>
          );
        })}
        <Label style={{ marginTop: 6 }}>{t('nextLesson')}</Label>
        {next.map((n, i) => {
          const w = when(t, lang, n.d, n.g.time);
          return (
            <Card key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
              <View style={{ width: 54 }}><Text style={{ fontFamily: F.mono, color: n.d === today ? C.lime : C.ink, fontSize: 16 }}>{n.g.time}</Text></View>
              <View style={{ flex: 1 }}><B style={{ fontSize: 14 }}>{cname(lang, courseOf(db, n.g))}</B><Mute style={{ fontSize: 12.5 }}>{w.day}{w.soon ? ` · ${w.soon}` : ''}</Mute></View>
            </Card>
          );
        })}
      </>
    );
  };

  const grades = () => {
    const gs = db.grades.filter((g) => g.studentId === sid).sort((a, b) => b.date.localeCompare(a.date));
    const marks = Object.entries(db.att).filter(([k]) => +k.split('|')[2] === sid).map(([k, v]) => ({ d: k.split('|')[1], g: +k.split('|')[0], v }))
      .filter((x) => x.d <= today).sort((a, b) => b.d.localeCompare(a.d));
    if (!gs.length && !marks.length) return <Empty text={t('noGrades')} icon="chart" />;
    const avg = gs.length ? Math.round(gs.reduce((a, g) => a + (+g.value || 0), 0) / gs.length) : null;
    const top = gs.filter((g) => g.value >= 95).length;
    return (
      <>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Card style={{ flex: 1 }}><Mute style={{ fontSize: 12 }}>{t('avg')}</Mute><Num style={{ color: C.mint }}>{avg ?? '—'}</Num></Card>
          <Card style={{ flex: 1 }}><Mute style={{ fontSize: 12 }}>95+</Mute><Num style={{ color: C.lime }}>{top}</Num><Mute style={{ fontSize: 11.5 }}>+30 XP</Mute></Card>
        </View>
        {marks.slice(0, 30).map((m, i) => {
          const gr = gs.find((x) => x.date === m.d && x.groupId === m.g);
          const g = byId(db.groups, m.g);
          return (
            <Card key={i} style={{ paddingVertical: 14, gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: ATT_COL[m.v] || C.dim }} />
                <View style={{ flex: 1 }}>
                  <B style={{ fontSize: 14 }}>{fdate(lang, m.d)}</B>
                  <Mute style={{ fontSize: 12.5 }}>{cname(lang, courseOf(db, g))} · {t(('st_' + m.v) as any)}</Mute>
                </View>
                {gr ? <Text style={{ fontFamily: F.mono, fontSize: 22, color: gr.value >= 95 ? C.lime : gr.value >= 70 ? C.mint : C.amber }}>{gr.value}</Text> : null}
              </View>
              {gr ? <Bar pct={gr.value} height={6} color={gr.value >= 95 ? C.lime : gr.value >= 70 ? C.mint : C.amber} /> : null}
            </Card>
          );
        })}
      </>
    );
  };

  const hw = () => {
    const list = db.hw.filter((h) => gids.has(h.groupId)).sort((a, b) => b.due.localeCompare(a.due));
    if (!list.length) return <Empty text={t('noHw')} icon="tasks" />;
    return list.map((h) => {
      const sub = db.subs.find((x) => x.hwId === h.id && x.studentId === sid);
      const late = !sub && h.due < today;
      return (
        <Card key={h.id} accent={!sub && !late ? C.lime : undefined} style={{ gap: 6 }}>
          <B>{h.title}</B>
          {h.desc ? <Mute style={{ fontSize: 13.5 }} numberOfLines={3}>{h.desc}</Mute> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, gap: 10 }}>
            <T style={{ fontFamily: F.semi, fontSize: 13, color: sub ? C.mint : late ? C.coral : C.amber, flex: 1 }}>
              {sub ? `${t('hwDone')}${sub.grade != null ? ` · ${sub.grade}` : ''}` : late ? t('hwLate') : t('hwDue', { d: fdate(lang, h.due) })}
            </T>
            {!sub && session?.ui === 'student' ? <Btn small title={t('submit')} onPress={() => router.push({ pathname: '/hw/[id]', params: { id: String(h.id) } })} /> : null}
          </View>
        </Card>
      );
    });
  };

  const pay = () => {
    const list = db.enr.filter((e) => e.studentId === sid).map((e) => ({ e, pi: payInfo(db, e) })).filter((x) => x.pi);
    if (!list.length) return <Empty text={t('notEnrolled')} icon="card" />;
    return list.map(({ e, pi }) => {
      const g = byId(db.groups, e.groupId), c = courseOf(db, g);
      const col = pi!.state === 'over' ? C.coral : pi!.state === 'soon' ? C.amber : C.mint;
      return (
        <Card key={e.id} accent={pi!.state === 'over' ? C.coral : undefined} style={{ gap: 8 }}>
          <H2 style={{ fontSize: 17 }}>{cname(lang, c)}</H2>
          <Mute style={{ fontSize: 13 }}>{t('paid')}: {money(pi!.paid, t('som'))}</Mute>
          <T style={{ fontFamily: F.semi, color: col }}>
            {pi!.state === 'over' ? t('payDebt', { s: money(pi!.amount, t('som')) }) : pi!.state === 'done' ? t('payDone')
              : pi!.state === 'closed' ? '—' : t('payNext', { s: money(pi!.amount, t('som')), d: fdate(lang, pi!.date) })}
          </T>
        </Card>
      );
    });
  };

  return (
    <Page bottom={40} header={<BackBar title={t(tab === 'sched' ? 'schedH' : tab === 'grades' ? 'gradesH' : tab === 'hw' ? 'hwH' : 'payH')} onBack={() => router.back()} />}>
      <Segs value={tab} onChange={setTab} items={[{ k: 'sched', t: t('qSched') }, { k: 'grades', t: t('qGrades') }, { k: 'hw', t: t('qHw') }, { k: 'pay', t: t('qPay') }]} />
      {tab === 'sched' ? sched() : tab === 'grades' ? grades() : tab === 'hw' ? hw() : pay()}
    </Page>
  );
}
