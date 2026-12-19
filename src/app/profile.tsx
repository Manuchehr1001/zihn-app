// Профиль: фото, имя и логин, уровень, данные студента (можно изменить), сертификаты, купоны,
// язык, входы на этом телефоне, контакты. Фото и данные сохраняются в системе центра.
import Constants from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, TextInput, View } from 'react-native';

import { contactsOf, rpc, uploadFile } from '@/lib/api';
import { useApp } from '@/lib/app';
import { Avatar, B, BackBar, Btn, Card, Chip, Glow, Icon, inputStyle, Label, Logo, Mute, Page, Rise, Tap, T } from '@/ui/kit';
import { useMyPhoto } from '@/ui/Header';
import { C, F } from '@/ui/theme';
import { Field } from './signup';

const FIELDS = ['phone', 'birth', 'city', 'school', 'parentPhone', 'about'] as const;

export default function Profile() {
  const { t, lang, setLang, sessions, active, switchTo, logout, logoutAll, leaveRole, role, session, db, me, L, gifts, reloadDB } = useApp();
  const photo = useMyPhoto();
  const ct = contactsOf(useApp().catalog?.contacts);
  const st = session?.studentId ? db.students.find((x) => String(x.id) === String(session.studentId)) : undefined;
  const user = db.users.find((x) => String(x.id) === String(session?.userId));
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [upl, setUpl] = useState(false);
  const certs = db.certs.filter((c) => String(c.studentId) === String(session?.studentId));
  const coupons = (gifts?.coupons || []).filter((c) => c.status === 'new');
  const student = role === 'student' && !!st;

  const pickPhoto = async () => {
    if (!session) return;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 });
    if (r.canceled || !r.assets?.[0]) return;
    const a = r.assets[0];
    setUpl(true); setMsg('');
    try {
      const ext = (a.mimeType || 'image/jpeg').includes('png') ? 'png' : 'jpg';
      const url = await uploadFile(`av/${session.userId}_${Date.now()}.${ext}`, a.uri, a.mimeType || 'image/jpeg');
      await rpc('app_profile_save', { p_token: session.token, p: { av: url } });
      await reloadDB();
    } catch { setMsg(t('photoFail')); }
    setUpl(false);
  };

  const startEdit = () => { setF(Object.fromEntries(FIELDS.map((k) => [k, String((st as any)?.[k] || '')]))); setEdit(true); setMsg(''); };
  const save = async () => {
    if (!session) return;
    setBusy(true);
    try { await rpc('app_profile_save', { p_token: session.token, p: f }); await reloadDB(); setEdit(false); setMsg(t('savedOk')); }
    catch { setMsg(t('sendFail')); }
    setBusy(false);
  };
  const label = (k: string) => t((k === 'phone' ? 'yourPhone' : k) as any);

  return (
    <Page bottom={40} header={<BackBar title={t('profile')} onBack={() => router.back()}
      right={session ? <Tap onPress={() => router.push('/password')} label={t('pwH')} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}><Icon name="key" size={19} color={C.lime} /></Tap> : null} />}>
      {session ? (
        <Rise>
          <View style={{ alignItems: 'center', gap: 8, paddingVertical: 10, overflow: 'visible' }}>
            <Glow size={340} style={{ top: -110 }} opacity={0.28} />
            <Tap onPress={pickPhoto} label={t('changePhoto')} disabled={upl}>
              <Avatar uri={photo} name={session.name} size={112} ring={C.lime} />
              <View style={{ position: 'absolute', right: 2, bottom: 2, width: 36, height: 36, borderRadius: 18, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: C.bg }}>
                <Icon name="camera" size={17} color={C.limeInk} width={2.3} />
              </View>
            </Tap>
            {upl ? <Mute style={{ fontSize: 12 }}>…</Mute> : null}
            <Text style={{ fontFamily: F.serif, fontSize: 28, color: C.ink, marginTop: 4, textAlign: 'center' }}>{session.ui === 'parent' && session.kidName ? session.name : session.name}</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Chip title={t(('r_' + session.role) as any)} />
              {user?.login ? <Chip title={`${t('yourLogin')}: ${user.login}`} /> : null}
              {student && me?.lvl ? <Chip on title={`${t('level')} ${me.lvl.level} · ${L.lvlNames[me.lvl.level - 1]}`} /> : null}
            </View>
          </View>
        </Rise>
      ) : null}
      {session ? <Btn kind="line" small icon="key" title={t('pwH')} onPress={() => router.push('/password')} style={{ alignSelf: 'center' }} /> : null}
      {session?.ui === 'staff' ? <Btn small icon="home" title={t('tab_panel')} onPress={() => router.navigate('/home')} style={{ alignSelf: 'center' }} /> : null}
      {msg ? <Text style={{ textAlign: 'center', fontFamily: F.semi, color: msg === t('savedOk') ? C.mint : C.coral }}>{msg}</Text> : null}

      {student ? (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Tap style={{ flex: 1 }} onPress={() => router.push('/certs')} label={t('myCerts')}>
              <Card style={{ gap: 4 }}><Icon name="cert" color={C.gold} /><B>{t('qCerts')}</B><Mute style={{ fontSize: 13 }}>{certs.length}</Mute></Card>
            </Tap>
            <Tap style={{ flex: 1 }} onPress={() => router.push('/gifts')} label={t('myCoupons')}>
              <Card style={{ gap: 4 }}><Icon name="gift" color={C.lime} /><B>{t('myCoupons')}</B><Mute style={{ fontSize: 13 }}>{coupons.length}{gifts?.boxes ? ` · 🎁 ${gifts.boxes}` : ''}</Mute></Card>
            </Tap>
          </View>
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Label>{t('myData')}</Label>
              {!edit ? <Tap onPress={startEdit} label={t('editProfile')}><Text style={{ fontFamily: F.semi, color: C.lime }}>{t('editProfile')}</Text></Tap> : null}
            </View>
            {edit ? (
              <>
                {FIELDS.map((k) => (
                  <Field key={k} label={label(k)}>
                    <TextInput value={f[k]} onChangeText={(v) => setF((x) => ({ ...x, [k]: v }))} multiline={k === 'about'}
                      placeholder={k === 'birth' ? t('birthPh') : undefined} placeholderTextColor={C.dim}
                      keyboardType={k.toLowerCase().includes('phone') ? 'phone-pad' : 'default'}
                      style={[inputStyle, k === 'about' ? { minHeight: 90, paddingTop: 14, textAlignVertical: 'top' } : null]} accessibilityLabel={label(k)} />
                  </Field>
                ))}
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Btn kind="line" title={t('cancel')} onPress={() => setEdit(false)} style={{ flex: 1 }} />
                  <Btn title={t('saveBtn')} onPress={save} busy={busy} style={{ flex: 2 }} />
                </View>
              </>
            ) : FIELDS.map((k) => (st as any)?.[k] ? (
              <View key={k} style={{ gap: 2 }}>
                <Mute style={{ fontSize: 12 }}>{label(k)}</Mute>
                <T>{(st as any)[k]}</T>
              </View>
            ) : null)}
          </Card>
        </>
      ) : null}

      <Card>
        <Label>{t('language')}</Label>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <Chip title="Русский" on={lang === 'ru'} onPress={() => setLang('ru')} />
          <Chip title="Тоҷикӣ" on={lang === 'tj'} onPress={() => setLang('tj')} />
        </View>
      </Card>
      {sessions.length ? (
        <Card>
          <Label>{t('accounts')}</Label>
          {sessions.map((s, i) => (
            <View key={s.token} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: i < sessions.length - 1 ? 1 : 0, borderBottomColor: C.line }}>
              <Tap style={{ flex: 1 }} onPress={() => { switchTo(i); router.replace('/home'); }} label={s.name}>
                <B style={{ color: i === active && role !== 'guest' ? C.lime : C.ink }}>{s.ui === 'parent' && s.kidName ? s.kidName : s.name}</B>
                <Mute style={{ fontSize: 13 }}>{t(('r_' + s.role) as any)}{s.ui === 'parent' ? ` · ${s.name}` : ''}</Mute>
              </Tap>
              <Btn small kind="ghost" title={t('logout')} onPress={() => logout(i)} />
            </View>
          ))}
        </Card>
      ) : null}
      <Btn kind="ghost" title={t('changeRole')} onPress={() => { leaveRole(); router.replace('/'); }} />
      {sessions.length > 1 ? <Btn kind="line" title={t('logoutAll')} onPress={() => { logoutAll(); router.replace('/'); }} /> : null}
      <Card style={{ gap: 12 }}>
        <Label>{t('contacts')}</Label>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn small title={`✈ ${t('qBot')}`} onPress={() => Linking.openURL(ct.tgUrl)} style={{ flex: 1, backgroundColor: '#229ED9' }} />
          <Btn small kind="ghost" title={`🌐 ${t('qSite')}`} onPress={() => Linking.openURL(ct.site)} style={{ flex: 1 }} />
        </View>
        <Btn small kind="line" title={`${t('ctH')} →`} onPress={() => router.push('/contacts')} />
      </Card>
      <View style={{ alignItems: 'center', gap: 6, marginTop: 10 }}>
        <Logo size={44} />
        <T style={{ fontFamily: F.semi }}>Zihn AI</T>
        <Mute style={{ fontSize: 12 }}>{t('version')} {Constants.expoConfig?.version || '1.0.0'}</Mute>
      </View>
    </Page>
  );
}
