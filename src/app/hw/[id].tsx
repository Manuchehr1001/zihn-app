// Сдача домашнего задания студентом: текст или ссылка и фото. Попадает к учителю в «Задания» и в систему.
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { uploadFile } from '@/lib/api';
import { useApp } from '@/lib/app';
import { cname, fdate } from '@/lib/fmt';
import { byId, courseOf, nid, todayTJ, type Sub } from '@/lib/model';
import { B, Btn, Card, Chip, H1, Icon, inputStyle, Label, Mute, Note, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export default function SubmitHw() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, session, t, lang, push, refreshMe } = useApp();
  const ins = useSafeAreaInsets();
  const hw = byId(db.hw, id), sid = session?.studentId || 0;
  const mine = db.subs.find((x) => String(x.hwId) === String(id) && x.studentId === sid);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<{ uri: string; type: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; color: string } | null>(null);

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!r.canceled && r.assets?.[0]) setPhoto({ uri: r.assets[0].uri, type: r.assets[0].mimeType || 'image/jpeg' });
  };
  const send = async () => {
    if (!hw || !session) return;
    if (!text.trim() && !photo) { setMsg({ text: t('needAnswer'), color: C.amber }); return; }
    setBusy(true); setMsg(null);
    try {
      const sub: Sub = { id: nid(), hwId: hw.id, studentId: sid, text: text.trim(), date: todayTJ(), files: [] };
      if (photo) {
        const ext = photo.type.split('/')[1]?.replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
        const url = await uploadFile(`hw/${sub.id}_0.${ext}`, photo.uri, photo.type);
        sub.files = [{ url, name: `photo.${ext}`, size: 0, type: photo.type }];
      }
      await push([{ coll: 'subs', id: String(sub.id), data: sub }]);
      refreshMe();
      setMsg({ text: t('subOk'), color: C.mint });
    } catch { setMsg({ text: t('offline'), color: C.coral }); }
    setBusy(false);
  };

  if (!hw) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  const g = byId(db.groups, hw.groupId);
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: ins.top + 10, paddingBottom: ins.bottom + 30, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Chip title={`← ${t('back')}`} onPress={() => router.back()} />
        <H1 style={{ fontSize: 24, lineHeight: 30 }}>{t('subH')}</H1>
        <Card fill={C.bg3}>
          <Label>{cname(lang, courseOf(db, g))}</Label>
          <B style={{ marginTop: 6, fontSize: 17 }}>{hw.title}</B>
          {hw.desc ? <T style={{ marginTop: 6, fontSize: 14 }}>{hw.desc}</T> : null}
          <T style={{ marginTop: 8, color: hw.due < todayTJ() ? C.coral : C.amber, fontFamily: F.semi, fontSize: 13 }}>{t('hwDue', { d: fdate(lang, hw.due) })}</T>
        </Card>
        {mine ? (
          <Card accent={C.mint}>
            <T style={{ color: C.mint, fontFamily: F.bold }}>{t('hwDone')} · {fdate(lang, mine.date)}</T>
            {mine.text ? <T style={{ marginTop: 6 }}>{mine.text}</T> : null}
            {mine.grade != null ? <Text style={{ fontFamily: F.mono, color: C.lime, fontSize: 22, marginTop: 8 }}>{mine.grade} / 100</Text> : null}
          </Card>
        ) : msg?.color === C.mint ? null : (
          <>
            <Mute style={{ fontSize: 13 }}>{t('answer')}</Mute>
            <TextInput value={text} onChangeText={setText} multiline style={[inputStyle, { minHeight: 110, paddingTop: 14, textAlignVertical: 'top' }]} accessibilityLabel={t('answer')} />
            {photo ? <Image source={{ uri: photo.uri }} style={{ width: '100%', height: 220, borderRadius: 18 }} resizeMode="cover" accessibilityLabel={t('photoAdded')} /> : null}
            <Btn kind="ghost" title={photo ? t('photoAdded') : t('addPhoto')} icon={<Icon name="camera" size={18} color={C.ink} />} onPress={pick} />
            <Btn title={t('sendAnswer')} onPress={send} busy={busy} />
          </>
        )}
        {msg ? <Note text={msg.text} color={msg.color} /> : null}
        {msg?.color === C.mint ? <Btn kind="ghost" title={t('back')} onPress={() => router.back()} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
