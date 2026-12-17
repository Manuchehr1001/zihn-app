// Задания учителя: выдать новое ДЗ группе, посмотреть, кто сдал, и поставить балл за работу.
import { useState } from 'react';
import { Image, Linking, Text, TextInput, View } from 'react-native';

import { useApp } from '@/lib/app';
import { fdate } from '@/lib/fmt';
import { addD, byId, groupStudents, nid, staffGroups, todayTJ, type Hw, type Sub } from '@/lib/model';
import { Header } from '@/ui/Header';
import { B, Bar, Btn, Card, Chip, inputStyle, Mute, Note, Page, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

const GRADES = [50, 70, 85, 100];

export default function Tasks() {
  const { db, session, t, lang, push } = useApp();
  const today = todayTJ();
  const groups = staffGroups(db, session?.userId || 0, session?.role || 'teacher');
  const gids = new Set(groups.map((g) => g.id));
  const list = db.hw.filter((h) => gids.has(h.groupId)).sort((a, b) => (b.created || '').localeCompare(a.created || '') || b.id - a.id);
  const [form, setForm] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [hg, setHg] = useState<number | null>(null);
  const [days, setDays] = useState(3);
  const [open, setOpen] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ text: string; color: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const gSel = hg ?? groups[0]?.id ?? null;

  const give = async () => {
    if (!title.trim() || gSel == null) { setMsg({ text: t('hwTitle'), color: C.amber }); return; }
    const hw: Hw = { id: nid(), groupId: gSel, title: title.trim(), desc: desc.trim(), created: today, due: addD(today, days) };
    setBusy(true);
    try {
      await push([{ coll: 'hw', id: String(hw.id), data: hw }]);
      setForm(false); setTitle(''); setDesc(''); setMsg({ text: t('hwGiven'), color: C.mint });
    } catch { setMsg({ text: t('offline'), color: C.coral }); }
    setBusy(false);
  };
  const grade = async (sub: Sub, v: number) => {
    try { await push([{ coll: 'subs', id: String(sub.id), data: { ...sub, grade: v } }]); } catch { setMsg({ text: t('offline'), color: C.coral }); }
  };

  return (
    <Page header={<Header title={t('tab_tasks')} />}>
      {!form ? <Btn title={t('newHw')} onPress={() => { setForm(true); setMsg(null); }} /> : (
        <Card accent={C.lime} style={{ gap: 10 }}>
          <Mute style={{ fontSize: 13 }}>{t('hwTitle')}</Mute>
          <TextInput value={title} onChangeText={setTitle} style={inputStyle} accessibilityLabel={t('hwTitle')} />
          <Mute style={{ fontSize: 13 }}>{t('hwDesc')}</Mute>
          <TextInput value={desc} onChangeText={setDesc} multiline style={[inputStyle, { minHeight: 70, paddingTop: 14, textAlignVertical: 'top' }]} accessibilityLabel={t('hwDesc')} />
          <Mute style={{ fontSize: 13 }}>{t('group')}</Mute>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{groups.map((g) => <Chip key={g.id} title={g.name} on={g.id === gSel} onPress={() => setHg(g.id)} />)}</View>
          <Mute style={{ fontSize: 13 }}>{t('dueIn')}</Mute>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {([[1, 'd1'], [3, 'd3'], [7, 'd7']] as const).map(([n, k]) => <Chip key={n} title={t(k)} on={days === n} onPress={() => setDays(n)} />)}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            <Btn title={t('give')} onPress={give} busy={busy} style={{ flex: 1 }} />
            <Btn kind="ghost" title={t('cancel')} onPress={() => setForm(false)} />
          </View>
        </Card>
      )}
      {msg ? <Note text={msg.text} color={msg.color} /> : null}
      {!groups.length ? <Card><Mute>{t('noGroups')}</Mute></Card> : null}
      {list.map((h) => {
        const g = byId(db.groups, h.groupId), studs = groupStudents(db, h.groupId), subs = db.subs.filter((x) => x.hwId === h.id);
        const wait = subs.filter((x) => x.grade == null).length, isOpen = open === h.id;
        return (
          <Card key={h.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
              <B style={{ flex: 1 }}>{h.title}</B><Chip title={g?.name || ''} />
            </View>
            <T style={{ fontSize: 13, marginTop: 4, color: h.due < today ? C.coral : C.mute }}>{h.due < today ? t('hwLate') : t('hwDue', { d: fdate(lang, h.due) })}</T>
            <View style={{ marginTop: 12 }}><Bar pct={studs.length ? (subs.length / studs.length) * 100 : 0} height={8} /></View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8 }}>
              <Mute style={{ fontSize: 13, flex: 1 }}>{t('subsOf', { a: subs.length, b: studs.length })} · {wait ? t('waitCheck', { n: wait }) : t('allChecked')}</Mute>
              <Btn kind="ghost" title={isOpen ? t('hide') : t('check')} onPress={() => setOpen(isOpen ? null : h.id)} style={{ minHeight: 38, paddingHorizontal: 14 }} />
            </View>
            {isOpen ? (subs.length ? subs.map((x) => {
              const s = byId(db.students, x.studentId);
              return (
                <View key={x.id} style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10, marginTop: 10, gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <B>{s ? `${s.first} ${s.last}` : '—'}</B>
                    <Mute style={{ fontSize: 12 }}>{fdate(lang, x.date)}</Mute>
                  </View>
                  {x.text ? <T style={{ fontSize: 14 }}>{x.text}</T> : null}
                  {(x.files || []).map((f: any, i: number) => f.url ? (
                    String(f.type || '').startsWith('image/')
                      ? <Image key={i} source={{ uri: f.url }} style={{ width: '100%', height: 180, borderRadius: 14 }} resizeMode="cover" accessibilityLabel={f.name || 'photo'} />
                      : <Text key={i} onPress={() => Linking.openURL(f.url)} style={{ color: C.lime, fontFamily: F.semi }}>📎 {f.name || 'file'}</Text>
                  ) : null)}
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Mute style={{ fontSize: 12 }}>{t('gradeIt')}:</Mute>
                    {GRADES.map((v) => <Chip key={v} title={String(v)} on={x.grade === v} onPress={() => grade(x, v)} />)}
                  </View>
                </View>
              );
            }) : <Mute style={{ marginTop: 10 }}>{t('noSubs')}</Mute>) : null}
          </Card>
        );
      })}
    </Page>
  );
}
