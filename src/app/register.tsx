// Регистрация на день открытия (билет на розыгрыш), запись на пробный урок и заявка на курс (с купоном) — форма в стиле сайта.
// Экран называется «register», а не «apply»: веб-версия живёт по адресу /app, и путь /apply
// роутер принимал за /app + «ly».
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError, rpc } from '@/lib/api';
import { useApp } from '@/lib/app';
import { cname, fdate, loc } from '@/lib/fmt';
import { OpeningBanner } from '@/screens/Opening';
import { B, BackBar, Btn, Card, Chip, Glow, H1, Icon, inputStyle, Label, Mute, Rise, Tap, T } from '@/ui/kit';
import { C, F } from '@/ui/theme';

const field = { ...inputStyle, backgroundColor: C.bg } as const;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <View style={{ marginTop: 12 }}><Text style={{ fontFamily: F.body, fontSize: 14, color: C.mute, marginBottom: 6 }}>{label}</Text>{children}</View>;
}

function Ticket({ n, name, again }: { n: number; name: string; again: boolean }) {
  const { t, lang, catalog } = useApp();
  const op = catalog?.opening;
  return (
    <View style={{ borderRadius: 24, backgroundColor: C.lime, overflow: 'hidden' }}>
      <View style={{ padding: 22 }}>
        <Text style={{ fontFamily: F.headX, fontSize: 12, letterSpacing: 1, color: C.limeInk, opacity: 0.7 }}>ZIHN AI · {t('opLabel').toUpperCase()}</Text>
        <Text style={{ fontFamily: F.semi, fontSize: 14, color: C.limeInk, marginTop: 14 }}>{t('ticket')}</Text>
        <Text style={{ fontFamily: F.mono, fontSize: 56, lineHeight: 64, color: C.limeInk }}>№ {String(n).padStart(3, '0')}</Text>
        <Text style={{ fontFamily: F.headX, fontSize: 18, color: C.limeInk }} numberOfLines={1}>{name}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 22, height: 22, borderRadius: 99, backgroundColor: C.bg, marginLeft: -11 }} />
        <View style={{ flex: 1, borderTopWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(6,33,15,0.35)' }} />
        <View style={{ width: 22, height: 22, borderRadius: 99, backgroundColor: C.bg, marginRight: -11 }} />
      </View>
      <View style={{ padding: 22, paddingTop: 14 }}>
        <Text style={{ fontFamily: F.semi, fontSize: 14, color: C.limeInk }}>
          {op?.date ? `${fdate(lang, op.date)}${op.time ? ', ' + op.time : ''}` : t('opSoon')}
        </Text>
        {again ? <Text style={{ fontFamily: F.semi, fontSize: 13, color: C.limeInk, marginTop: 6, opacity: 0.75 }}>{t('ticketAgain')}</Text> : null}
      </View>
    </View>
  );
}

export default function Register() {
  const { mode: m, course } = useLocalSearchParams<{ mode?: string; course?: string }>();
  const mode: 'opening' | 'course' | 'trial' = m === 'course' ? 'course' : m === 'trial' ? 'trial' : 'opening';
  const opening = mode === 'opening', trial = mode === 'trial';
  const { t, lang, catalog, session, gifts } = useApp();
  const coupons = mode === 'course' ? (gifts?.coupons || []).filter((x) => x.status === 'new' && x.scratched) : [];
  const [cp, setCp] = useState<string>('');
  const ins = useSafeAreaInsets();
  const only = trial ? (catalog?.trial?.courses || []).map(Number) : [];
  const courses = (catalog?.courses || []).filter((x: any) => !only.length || only.includes(Number(x.id)));
  const terms = trial && catalog?.trial?.text ? loc(lang, catalog.trial.text) : '';
  const closedTrial = trial && catalog?.trial?.on === false;
  const [cid, setCid] = useState<string>(course || (opening ? '' : String(courses[0]?.id || '')));
  const [name, setName] = useState(session && session.ui !== 'parent' && session.ui !== 'teacher' ? session.name : '');
  const [phone, setPhone] = useState('+992 ');
  const [guests, setGuests] = useState(1);
  const [fmt, setFmt] = useState<'off' | 'on'>('off');
  const [who, setWho] = useState<'self' | 'child'>('self');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<null | { ticket?: number; again?: boolean }>(null);
  const coupon = coupons.find((x) => x.code === cp);
  const c: any = courses.find((x: any) => String(x.id) === cid);

  const submit = async () => {
    if (name.trim().length < 2) { setErr(t('needName')); return; }
    if (phone.replace(/\D/g, '').length < 9) { setErr(t('needPhone')); return; }
    setBusy(true); setErr('');
    try {
      const r = await rpc<{ ok: boolean; ticket?: number; again?: boolean; closed?: boolean }>('app_register', {
        p_kind: mode, p_name: name.trim(), p_phone: phone, p_course: c ? c.name : null, p_who: who,
        p_guests: guests, p_note: [opening ? '' : (fmt === 'on' ? 'Онлайн' : 'Оффлайн'), coupon ? `🏷 Купон ${coupon.code} (−${coupon.pct}%)` : '', note.trim()].filter(Boolean).join(' · '),
        p_lang: lang, p_source: 'app',
      });
      if (!r.ok) setErr(r.closed ? (trial ? t('trialClosed') : t('opClosed')) : t('sendFail'));
      else setDone({ ticket: r.ticket, again: r.again });
    } catch (e) {
      setErr(e instanceof ApiError && /phone/.test(e.message) ? t('needPhone') : e instanceof ApiError && /name/.test(e.message) ? t('needName') : t('sendFail'));
    } finally { setBusy(false); }
  };

  const pad = { maxWidth: 620, width: '100%' as const, alignSelf: 'center' as const, padding: 18, paddingTop: ins.top + 10, paddingBottom: ins.bottom + 30, gap: 14 };
  if (done) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={pad}>
        <View style={{ alignItems: 'center', gap: 10, marginTop: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 99, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" color={C.bg} size={38} width={3} />
          </View>
          <H1 style={{ textAlign: 'center', fontSize: 24, lineHeight: 30 }}>{opening ? t('ticketH') : trial ? t('trialDoneH') : t('sentH')}</H1>
        </View>
        {opening && done.ticket ? <><Ticket n={done.ticket} name={name.trim()} again={!!done.again} /><Mute style={{ textAlign: 'center' }}>{t('ticketP')}</Mute></>
          : <Mute style={{ textAlign: 'center' }}>{trial ? (done.again ? t('trialAgain') : t('trialDoneP')) : t('sentP')}</Mute>}
        <Btn title={t('back')} onPress={() => router.back()} />
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={pad} keyboardShouldPersistTaps="handled">
        <Glow size={380} style={{ top: -120, right: -160 }} opacity={0.18} />
        <BackBar onBack={() => router.back()} />
        {opening ? <Rise><OpeningBanner dark /></Rise> : null}
        <Rise delay={80}><Card style={{ padding: 20, borderRadius: 26 }}>
          <B style={{ fontFamily: F.head, fontSize: 19, lineHeight: 25 }}>{opening ? t('opFormH') : trial ? t('trialFormH') : t('formH')}</B>
          {trial ? <Mute style={{ marginTop: 6, fontSize: 13.5 }}>{t('trialP')}</Mute> : null}
          {terms ? <Text style={{ marginTop: 8, fontFamily: F.semi, color: C.lime, fontSize: 14 }}>📌 {terms}</Text> : null}
          {closedTrial ? <Text style={{ marginTop: 10, fontFamily: F.semi, color: C.coral, fontSize: 14 }}>{t('trialClosed')}</Text> : null}
          {!opening ? (
            <Field label={t('tab_courses')}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {courses.map((x: any) => <Chip key={x.id} title={cname(lang, x)} on={String(x.id) === cid} onPress={() => setCid(String(x.id))} />)}
              </View>
            </Field>
          ) : null}
          <Field label={t('yourName')}>
            <TextInput value={name} onChangeText={setName} autoComplete="name" style={field} accessibilityLabel={t('yourName')} />
          </Field>
          <Field label={t('yourPhone')}>
            <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" style={field} accessibilityLabel={t('yourPhone')} />
          </Field>
          {/* главная кнопка — сразу после имени и телефона; остальное необязательно */}
          {err ? <Text style={{ color: C.coral, fontFamily: F.semi, marginTop: 12 }}>{err}</Text> : null}
          <Btn title={opening ? t('opBtn') : trial ? t('trialBtn') : t('send')} onPress={submit} busy={busy} disabled={closedTrial} style={{ marginTop: 16 }} />
          <Label style={{ marginTop: 22 }}>{t('optH')}</Label>
          {opening ? (
            <Field label={t('guests')}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Tap label="−" onPress={() => setGuests(Math.max(1, guests - 1))} style={{ width: 48, height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 22 }}>−</T></Tap>
                <Text style={{ fontFamily: F.mono, fontSize: 22, color: C.lime, minWidth: 30, textAlign: 'center' }}>{guests}</Text>
                <Tap label="+" onPress={() => setGuests(Math.min(10, guests + 1))} style={{ width: 48, height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 22 }}>+</T></Tap>
              </View>
            </Field>
          ) : trial ? null : (
            <Field label={t('format')}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Chip title={t('fmtOff')} on={fmt === 'off'} onPress={() => setFmt('off')} />
                <Chip title={t('fmtOn')} on={fmt === 'on'} onPress={() => setFmt('on')} />
              </View>
            </Field>
          )}
          <Field label={t('whoStudies')}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip title={t('me')} on={who === 'self'} onPress={() => setWho('self')} />
              <Chip title={t('child')} on={who === 'child'} onPress={() => setWho('child')} />
            </View>
          </Field>
          {opening ? (
            <Field label={t('interest')}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {courses.map((x: any) => <Chip key={x.id} title={cname(lang, x)} on={String(x.id) === cid} onPress={() => setCid(String(x.id) === cid ? '' : String(x.id))} />)}
                <Chip title={t('notSure')} on={!cid} onPress={() => setCid('')} />
              </View>
            </Field>
          ) : null}
          {coupons.length ? (
            <Field label={t('useCoupon')}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {coupons.map((x) => <Chip key={x.id} title={`${x.code} · −${x.pct}%`} on={cp === x.code} onPress={() => setCp(cp === x.code ? '' : x.code)} />)}
              </View>
              {coupon ? <Text style={{ fontFamily: F.semi, color: C.lime, marginTop: 8 }}>{t('couponApplied', { c: coupon.code, p: coupon.pct })}</Text> : null}
            </Field>
          ) : null}
          <Field label={t('note')}>
            <TextInput value={note} onChangeText={setNote} multiline style={[field, { minHeight: 96, paddingTop: 12, textAlignVertical: 'top' }]} accessibilityLabel={t('note')} />
          </Field>
          <Btn kind="ghost" title={opening ? t('opBtn') : trial ? t('trialBtn') : t('send')} onPress={submit} busy={busy} disabled={closedTrial} style={{ marginTop: 18 }} />
        </Card></Rise>
        {opening ? (
          <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Icon name="medal" color={C.lime} />
            <View style={{ flex: 1 }}><Label>{t('opPrizes')}</Label>
              <T style={{ fontSize: 14, marginTop: 4 }}>{(catalog?.opening?.prizes || []).length ? (catalog?.opening?.prizes || []).map((p: any) => loc(lang, p)).join(' · ') : t('opPrizesP')}</T>
            </View>
          </Card>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
