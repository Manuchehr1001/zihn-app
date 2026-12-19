// Студенты (руководство и админ): поиск по имени, телефону и ID, должники, без группы. Карточка — по нажатию.
import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, TextInput, View } from 'react-native';

import { useApp } from '@/lib/app';
import { cname, money } from '@/lib/fmt';
import { activeEnr, byId, courseOf, stuName } from '@/lib/model';
import { can, debts } from '@/lib/staff';
import { Header } from '@/ui/Header';
import { Avatar, B, Btn, Chip, Empty, Icon, inputStyle, Mute, Note, Page, T, Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';

type Filter = 'all' | 'debt' | 'nogroup';

export default function Students() {
  const { db, t, lang, loading, refresh, session } = useApp();
  const [q, setQ] = useState('');
  const [f, setF] = useState<Filter>('all');
  if (!can(session?.role, 'students') && !can(session?.role, 'pays')) return <Page header={<Header title={t('tab_students')} />}><Note text={t('noRight')} /></Page>;
  const dmap = new Map<number, number>();
  for (const d of debts(db)) dmap.set(d.e.studentId, (dmap.get(d.e.studentId) || 0) + d.amount);
  const needle = q.trim().toLowerCase(), dig = needle.replace(/\D/g, '');
  const list = db.students.filter((s) => {
    if (f === 'debt' && !dmap.get(s.id)) return false;
    if (f === 'nogroup' && activeEnr(db, s.id).length) return false;
    if (!needle) return true;
    return stuName(s).toLowerCase().includes(needle) || (s.code || '').toLowerCase().includes(needle)
      || (dig.length >= 3 && (String(s.phone || '').replace(/\D/g, '').includes(dig) || String(s.parentPhone || '').replace(/\D/g, '').includes(dig)));
  }).sort((a, b) => (dmap.get(b.id) || 0) - (dmap.get(a.id) || 0) || stuName(a).localeCompare(stuName(b))).slice(0, 200);

  return (
    <Page header={<Header title={t('tab_students')} />} refresh={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={C.lime} />}>
      {can(session?.role, 'students') ? <Btn icon="plus" title={t('aNewStu')} onPress={() => router.push('/staff/new-student')} /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, ...inputStyle, paddingVertical: 0 }}>
        <Icon name="search" size={18} color={C.dim} />
        <TextInput value={q} onChangeText={setQ} placeholder={t('stuSearch')} placeholderTextColor={C.dim} autoCorrect={false}
          style={{ flex: 1, color: C.ink, fontFamily: F.body, fontSize: 16, paddingVertical: 14 }} accessibilityLabel={t('stuSearch')} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ flexGrow: 0 }}>
        <Chip title={`${t('stAll')} · ${db.students.length}`} on={f === 'all'} onPress={() => setF('all')} />
        <Chip title={`${t('stuDebt')} · ${dmap.size}`} on={f === 'debt'} color={C.coral} onPress={() => setF('debt')} />
        <Chip title={t('stuNoGroup')} on={f === 'nogroup'} onPress={() => setF('nogroup')} />
      </ScrollView>
      {!list.length ? <Empty text={t('stuNone')} icon="users" /> : null}
      <View style={{ gap: 8 }}>
        {list.map((s) => {
          const e = activeEnr(db, s.id)[0], g = e ? byId(db.groups, e.groupId) : undefined, debt = dmap.get(s.id) || 0;
          const u = byId(db.users, s.userId);
          return (
            <Tap key={s.id} onPress={() => router.push({ pathname: '/staff/student', params: { id: String(s.id) } })} label={stuName(s)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: C.bg2, borderWidth: 1, borderColor: debt ? C.coral : C.line }}>
              <Avatar uri={u?.av || s.av} name={stuName(s)} size={42} />
              <View style={{ flex: 1 }}>
                <B numberOfLines={1}>{stuName(s)}</B>
                <Mute numberOfLines={1} style={{ fontSize: 12.5 }}>{s.code || ''}{g ? ` · ${g.name} · ${cname(lang, courseOf(db, g))}` : ` · ${t('stuNoGroup')}`}</Mute>
              </View>
              {debt ? <T style={{ color: C.coral, fontFamily: F.semi, fontSize: 13 }}>{t('debtS', { s: money(debt, t('som')) })}</T> : <Icon name="next" size={18} color={C.dim} />}
            </Tap>
          );
        })}
      </View>
    </Page>
  );
}
