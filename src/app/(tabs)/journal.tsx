// Журнал учителя: посещаемость и баллы урока (ДЗ до 50 + активность до 50 = балл из 100), как в системе.
// Сохранение идёт в ту же базу: отметки сразу видны в системе, у родителей и в рейтинге.
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useApp } from '@/lib/app';
import { cname, fdate } from '@/lib/fmt';
import { byId, courseOf, groupStudents, hasLessonOn, nid, pastLessons, staffGroups, todayTJ, type Grade } from '@/lib/model';
import { Header } from '@/ui/Header';
import { B, Btn, Card, Chip, Mute, Note, Page, Tap, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

type Pts = { hw: number | null; act: number | null };

function Stepper({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  const step = (d: number) => onChange(Math.max(0, Math.min(50, (value ?? (d > 0 ? 35 : 45)) + d)));
  const btn = { width: 34, height: 34, borderRadius: 99, backgroundColor: C.bg3, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
      <Mute style={{ fontSize: 11 }}>{label}</Mute>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Tap style={btn} onPress={() => step(-5)} label={`${label} −5`}><T style={{ fontSize: 18 }}>−</T></Tap>
        <Text style={{ fontFamily: F.mono, color: value == null ? C.dim : C.mint, minWidth: 28, textAlign: 'center' }}>{value ?? '—'}</Text>
        <Tap style={btn} onPress={() => step(5)} label={`${label} +5`}><T style={{ fontSize: 18 }}>+</T></Tap>
      </View>
    </View>
  );
}

export default function Journal() {
  const { g: gParam } = useLocalSearchParams<{ g?: string }>();
  const { db, session, t, lang, push } = useApp();
  const today = todayTJ();
  const groups = staffGroups(db, session?.userId || 0, session?.role || 'teacher');
  // выбранная группа: из ссылки «Открыть журнал», иначе группа с уроком сегодня
  const [gidSel, setGid] = useState<number | null>(gParam ? +gParam : null);
  const [seenParam, setSeenParam] = useState(gParam);
  if (gParam !== seenParam) { setSeenParam(gParam); if (gParam) setGid(+gParam); }
  const g = byId(groups, gidSel ?? undefined) || groups.find((x) => hasLessonOn(db, x, today)) || groups[0];
  const dates = g ? pastLessons(db, g, 4) : [];
  const [dateSel, setDate] = useState('');
  const date = dates.includes(dateSel) ? dateSel : dates[0] || today;

  const studs = g ? groupStudents(db, g.id, date) : [];
  const key = (sid: number) => `${g?.id}|${date}|${sid}`;
  // правки учителя поверх сохранённого (ключ включает группу и дату)
  const [attEdit, setAttEdit] = useState<Record<string, string>>({});
  const [ptsEdit, setPtsEdit] = useState<Record<string, Pts>>({});
  const [msg, setMsg] = useState<{ text: string; color: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const attOf = (k: string) => attEdit[k] ?? db.att[k];
  const ptsOf = (k: string, sid: number): Pts => {
    if (ptsEdit[k]) return ptsEdit[k];
    const gr = db.grades.find((x) => x.studentId === sid && x.groupId === g?.id && x.date === date);
    return { hw: gr?.hw ?? null, act: gr?.act ?? null };
  };
  const att = Object.fromEntries(studs.map((s) => [key(s.id), attOf(key(s.id))]).filter(([, v]) => v)) as Record<string, string>;

  const marked = studs.filter((s) => att[key(s.id)]).length;
  const OPTS: [string, string, string][] = [['p', t('here'), C.mint], ['l', t('late'), C.amber], ['a', t('absent'), C.coral]];

  const save = async () => {
    if (!g) return;
    const left = studs.length - marked;
    if (left) { setMsg({ text: t('markLeft', { n: left }), color: C.amber }); return; }
    const rows: { coll: string; id: string; data?: unknown }[] = [];
    let absent = 0;
    for (const s of studs) {
      const k = key(s.id), v = att[k];
      if (v === 'a') absent++;
      if (v && db.att[k] !== v) rows.push({ coll: 'att', id: k, data: v });
      const p = ptsOf(k, s.id);
      const old = db.grades.find((x) => x.studentId === s.id && x.groupId === g.id && x.date === date);
      if ((v === 'p' || v === 'l') && (p.hw != null || p.act != null) && (old?.hw !== p.hw || old?.act !== p.act)) {
        const gr: Grade = { id: old?.id || nid(), studentId: s.id, groupId: g.id, date, hw: p.hw ?? undefined, act: p.act ?? undefined, value: (p.hw || 0) + (p.act || 0) };
        rows.push({ coll: 'grades', id: String(gr.id), data: { ...old, ...gr } });
      }
    }
    setBusy(true);
    try {
      if (rows.length) await push(rows);
      setMsg({ text: `${t('saved')}. ${absent ? t('parentsNotified') : ''}`.trim(), color: C.mint });
    } catch { setMsg({ text: t('offline'), color: C.coral }); }
    setBusy(false);
  };

  return (
    <Page header={<Header title={t('tab_journal')} />}>
      {!groups.length ? <Card><Mute>{t('noGroups')}</Mute></Card> : null}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {groups.map((x) => <Chip key={x.id} title={x.name} on={x.id === g?.id} onPress={() => { setGid(x.id); setMsg(null); }} />)}
      </View>
      {g ? (
        <>
          <Card fill={C.bg3} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1 }}><B>{cname(lang, courseOf(db, g))}</B><Mute style={{ fontSize: 13 }}>{fdate(lang, date)} · {g.time}</Mute></View>
            <View style={{ alignItems: 'flex-end' }}><Text style={{ fontFamily: F.mono, color: C.lime, fontSize: 20 }}>{marked}/{studs.length}</Text><Mute style={{ fontSize: 12 }}>{t('markedShort')}</Mute></View>
          </Card>
          {dates.length > 1 ? (
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {dates.map((d) => <Chip key={d} title={d === today ? t('today') : fdate(lang, d)} on={d === date} onPress={() => { setDate(d); setMsg(null); }} />)}
            </View>
          ) : null}
          <Btn kind="ghost" title={t('allHere')} onPress={() => { const a = { ...attEdit }; studs.forEach((s) => { a[key(s.id)] = attOf(key(s.id)) || 'p'; }); setAttEdit(a); setMsg(null); }} style={{ minHeight: 44 }} />
          {studs.map((s) => {
            const k = key(s.id), v = attOf(k), p = ptsOf(k, s.id), here = v === 'p' || v === 'l';
            return (
              <Card key={s.id} style={{ paddingVertical: 12, paddingHorizontal: 14 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <B>{s.first} {s.last}</B>
                  {here && (p.hw != null || p.act != null) ? <Text style={{ fontFamily: F.mono, color: C.mint }}>{(p.hw || 0) + (p.act || 0)}</Text> : null}
                </View>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
                  {OPTS.map(([val, label, col]) => (
                    <Tap key={val} label={`${s.first}: ${label}`} style={{ flex: 1 }} onPress={() => { setAttEdit({ ...attEdit, [k]: val }); setMsg(null); }}>
                      <View style={{ minHeight: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: v === val ? col : C.bg3, borderWidth: 1, borderColor: v === val ? col : C.line }}>
                        <Text style={{ fontFamily: F.semi, fontSize: 13, color: v === val ? C.bg : C.soft }}>{label}</Text>
                      </View>
                    </Tap>
                  ))}
                </View>
                {here ? (
                  <View style={{ flexDirection: 'row', marginTop: 12 }}>
                    <Stepper label={t('hwPts')} value={p.hw} onChange={(x) => setPtsEdit({ ...ptsEdit, [k]: { ...p, hw: x } })} />
                    <Stepper label={t('actPts')} value={p.act} onChange={(x) => setPtsEdit({ ...ptsEdit, [k]: { ...p, act: x } })} />
                  </View>
                ) : null}
              </Card>
            );
          })}
          <Btn title={t('saveJournal')} onPress={save} busy={busy} />
          {msg ? <Note text={msg.text} color={msg.color} /> : null}
        </>
      ) : null}
    </Page>
  );
}
