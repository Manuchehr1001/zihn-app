// Общие блоки экранов: плитки быстрых разделов, карусель курсов, лента отзывов, окно «Оставьте отзыв»,
// баннер пробного урока, карточка подарков.
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Animated, Modal, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { rpc } from '@/lib/api';
import { useApp, type Review } from '@/lib/app';
import { cname, fday, loc } from '@/lib/fmt';
import { activeEnr, nextLessons, payInfo, todayTJ } from '@/lib/model';
import type { Key } from '@/lib/i18n';
import { GiftBox, Float } from '@/ui/art';
import { Avatar, B, Bar, Btn, Card, Glow, H2, Icon, IconTile, inputStyle, Label, Mute, Rise, Stars, T, Tap, usePulse, type IconName } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export type Quick = { icon: IconName; label: Key; go: () => void; color?: string; badge?: number };

export function QuickGrid({ items }: { items: Quick[] }) {
  const { t } = useApp();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {items.map((q, i) => (
        <Rise key={q.label} delay={i * 40} style={{ width: '23%', flexGrow: 1 }}>
          <Tap onPress={q.go} label={t(q.label)} style={{ alignItems: 'center', gap: 8, paddingVertical: 14, borderRadius: 20, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line }}>
            <IconTile name={q.icon} size={40} color={q.color || C.bg3} ink={q.color ? C.limeInk : C.lime} />
            <Text numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 12, color: C.soft }}>{t(q.label)}</Text>
            {q.badge ? <View style={{ position: 'absolute', top: 8, right: 10, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.coral, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.bold, fontSize: 10.5, color: '#fff' }}>{q.badge}</Text></View> : null}
          </Tap>
        </Rise>
      ))}
    </View>
  );
}

const CAT_COL: Record<string, string> = { ai: C.lime, it: C.blue };

export function CourseCarousel() {
  const { catalog, lang, t } = useApp();
  const cs = catalog?.courses || [];
  if (!cs.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 20 }} style={{ marginHorizontal: -20, paddingLeft: 20 }}>
      {cs.map((c: any, i: number) => {
        const col = c.col || CAT_COL[c.cat] || C.lime;
        return (
          <Rise key={c.id} delay={i * 70}>
            <Tap onPress={() => router.push({ pathname: '/course/[id]', params: { id: String(c.id) } })} label={c.name}
              style={{ width: 230, height: 250, borderRadius: 26, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, padding: 18, overflow: 'hidden', justifyContent: 'space-between' }}>
              <Glow color={col} size={260} style={{ right: -120, top: -120 }} opacity={0.35} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: col }}>
                  <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.limeInk }}>{c.cat === 'ai' ? 'AI' : 'IT'}</Text>
                </View>
                <Text style={{ fontFamily: F.mono, fontSize: 12, color: C.mute }}>{c.months} {lang === 'tj' ? 'моҳ' : 'мес.'}</Text>
              </View>
              <View>
                <H2 style={{ fontSize: 19, lineHeight: 24 }} numberOfLines={2}>{cname(lang, c)}</H2>
                <Mute numberOfLines={3} style={{ fontSize: 13, marginTop: 6, lineHeight: 18 }}>{loc(lang, c.site?.desc)}</Mute>
              </View>
              <Text style={{ fontFamily: F.semi, color: col, fontSize: 14 }}>{t('open')} →</Text>
            </Tap>
          </Rise>
        );
      })}
    </ScrollView>
  );
}

export function ReviewCard({ r, wide }: { r: Review; wide?: boolean }) {
  // Отзыв как красивая цитата: ярлык, короткая цитата-заголовок, текст на языке пользователя,
  // кнопка видео-отзыва (если есть), фото в лаймовой рамке, имя, курс и звёзды.
  const { lang } = useApp();
  const tj = lang === 'tj';
  const text = tj && r.textTj ? r.textTj : r.text;
  const short = tj && r.shortTj ? r.shortTj : r.short;
  const sub = [r.course, r.date ? fday(lang, r.date) : ''].filter(Boolean).join(' · ');
  const openVideo = () => { if (r.video) WebBrowser.openBrowserAsync(r.video).catch(() => {}); };
  return (
    <Card style={{ width: wide ? undefined : 300, gap: 12, padding: 20, borderRadius: 26, borderWidth: 1, borderColor: 'rgba(200,245,59,0.35)', backgroundColor: C.bg2, overflow: 'hidden' }}>
      <Text style={{ position: 'absolute', top: -34, right: 10, fontSize: 150, lineHeight: 170, color: C.lime, opacity: 0.09, fontFamily: F.serif }}>”</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: 'rgba(200,245,59,0.14)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="quote" size={18} color={C.lime} width={2.4} />
        </View>
        <Mute style={{ fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', fontFamily: F.semi }}>
          {r.video ? (tj ? 'Видео-фикри хатмкунанда' : 'Видео-отзыв выпускника') : (tj ? 'Фикри хатмкунанда' : 'Отзыв выпускника')}
        </Mute>
      </View>
      {short ? <T style={{ fontFamily: F.headM, fontSize: 16.5, lineHeight: 23, color: C.lime }}>«{short}»</T> : null}
      <T style={{ fontFamily: F.body, fontSize: 15, lineHeight: 23, color: C.ink, opacity: 0.88 }} numberOfLines={wide ? undefined : 5}>{text}</T>
      {r.video ? (
        <Tap onPress={openVideo} label={tj ? 'Тамошо' : 'Смотреть'} style={{ flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 8, backgroundColor: C.lime, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 999 }}>
          <Icon name="play" size={15} color={C.limeInk} fill={C.limeInk} />
          <B style={{ color: C.limeInk, fontSize: 14 }}>{tj ? 'Видео-фикрро тамошо кунед' : 'Смотреть видео-отзыв'}</B>
        </Tap>
      ) : null}
      <View style={{ height: 1, backgroundColor: C.line, marginTop: 4 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ padding: 2, borderRadius: 30, borderWidth: 2, borderColor: C.lime }}>
          <Avatar uri={r.av} name={r.name} size={48} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <B style={{ fontSize: 15 }}>{r.name}</B>
          <Mute style={{ fontSize: 12 }} numberOfLines={1}>{sub}</Mute>
        </View>
        <Stars value={r.rating} size={14} />
      </View>
    </Card>
  );
}

export function ReviewsStrip() {
  const { catalog } = useApp();
  const rs = catalog?.reviews || [];
  if (!rs.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 20 }} style={{ marginHorizontal: -20, paddingLeft: 20 }}>
      {rs.slice(0, 10).map((r) => <ReviewCard key={r.id} r={r} />)}
    </ScrollView>
  );
}

/** Окно «Оставьте отзыв». ctx: game / quiz / course / gift / app. */
export function ReviewSheet({ open, ctx, refId, course, title, onClose }: { open: boolean; ctx: string; refId?: string; course?: string; title: string; onClose: () => void }) {
  const { t, session, markReviewed } = useApp();
  const ins = useSafeAreaInsets();
  const [stars, setStars] = useState(0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const close = () => { markReviewed(`${ctx}:${refId || ''}`); setStars(0); setText(''); setMsg(''); onClose(); };
  const send = async () => {
    if (!stars || text.trim().length < 3) { setMsg(t('rvNeed')); return; }
    if (!session) { close(); return; }
    setBusy(true);
    try { await rpc('app_review_add', { p_token: session.token, p_rating: stars, p_text: text.trim(), p_ctx: ctx, p_ref: refId || null, p_course: course || null }); setMsg(t('rvThanks')); setTimeout(close, 1100); }
    catch { setMsg(t('sendFail')); }
    setBusy(false);
  };
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: C.bg, borderTopLeftRadius: 30, borderTopRightRadius: 30, borderWidth: 1, borderColor: C.line, padding: 22, paddingBottom: ins.bottom + 22, gap: 14, maxWidth: 620, width: '100%', alignSelf: 'center' }}>
          <View style={{ alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: C.line }} />
          <Label>{t('rvH')}</Label>
          <H2>{title}</H2>
          <View style={{ alignItems: 'center', paddingVertical: 6 }}><Stars value={stars} size={38} onChange={setStars} /></View>
          <TextInput value={text} onChangeText={setText} multiline placeholder={t('rvPh')} placeholderTextColor={C.dim} accessibilityLabel={t('rvPh')}
            style={[inputStyle, { minHeight: 110, paddingTop: 14, textAlignVertical: 'top' }]} />
          <Mute style={{ fontSize: 12.5 }}>{t('rvP')}</Mute>
          {msg ? <Text style={{ fontFamily: F.semi, color: msg === t('rvThanks') ? C.mint : C.coral }}>{msg}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn kind="line" title={t('rvLater')} onPress={close} style={{ flex: 1 }} />
            <Btn title={t('rvSend')} onPress={send} busy={busy} style={{ flex: 2 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Большой баннер «Первый урок — бесплатно». */
export function TrialBanner() {
  const { t } = useApp();
  return (
    <Tap onPress={() => router.push('/trial')} label={t('trialBtn')}>
      <View style={{ borderRadius: 28, backgroundColor: C.lime, padding: 22, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: -50, top: -50, width: 190, height: 190, borderRadius: 99, borderWidth: 22, borderColor: 'rgba(6,33,15,0.08)' }} />
        <Text style={{ fontFamily: F.monoM, fontSize: 11, letterSpacing: 1.2, color: C.limeInk, opacity: 0.7 }}>{t('trialL').toUpperCase()}</Text>
        <Text style={{ fontFamily: F.head, fontSize: 25, lineHeight: 31, color: C.limeInk, marginTop: 8, letterSpacing: -0.5 }}>
          {t('sl4A')}<Text style={{ fontFamily: F.serif, fontSize: 29 }}>{t('sl4B')}</Text>
        </Text>
        <Text style={{ fontFamily: F.med, fontSize: 14.5, lineHeight: 21, color: C.limeInk, marginTop: 8, opacity: 0.85 }}>{t('sl4P')}</Text>
        <View style={{ marginTop: 16, backgroundColor: C.limeInk, borderRadius: 99, minHeight: 50, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.semi, color: C.lime, fontSize: 15 }}>{t('trialBtn')} →</Text>
        </View>
      </View>
    </Tap>
  );
}

/** Карточка прогресса до подарка (студент). */
export function GiftCard() {
  const { gifts, t } = useApp();
  if (!gifts) return null;
  const step = gifts.step || 500, xp = gifts.xp || 0, pct = ((xp % step) / step) * 100;
  return (
    <Tap onPress={() => router.push('/gifts')} label={t('giftsH')}>
      <Card accent={gifts.boxes ? C.lime : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden' }}>
        {gifts.boxes ? <Glow size={240} style={{ left: -90, top: -90 }} opacity={0.3} /> : null}
        <Float amp={gifts.boxes ? 5 : 0}><GiftBox size={70} /></Float>
        <View style={{ flex: 1, gap: 6 }}>
          <B>{gifts.boxes ? t('giftOpen') : t('giftBox')}</B>
          {gifts.boxes ? <Text style={{ fontFamily: F.semi, color: C.lime }}>{t('giftBoxes', { n: gifts.boxes })} · {t('giftTap')}</Text>
            : <>
              <Bar pct={pct} height={8} />
              <Mute style={{ fontSize: 12.5 }}>{t('giftNext', { x: step - (xp % step) })}</Mute>
            </>}
        </View>
        <Icon name="next" color={C.lime} />
      </Card>
    </Tap>
  );
}

/** Меню «Главное» для студента и родителя: 5 нужных разделов в одну строку, с отметками (долг, задания, урок сегодня). */
export function MainMenu({ sid }: { sid: number }) {
  const { db, t } = useApp();
  const today = todayTJ();
  const next = nextLessons(db, sid, 1)[0];
  const gids = new Set(activeEnr(db, sid).map((e) => e.groupId));
  const hwLeft = db.hw.filter((h) => gids.has(h.groupId) && !db.subs.some((x) => x.hwId === h.id && x.studentId === sid)).length;
  const debt = db.enr.filter((e) => e.studentId === sid).some((e) => payInfo(db, e)?.state === 'over');
  const certs = db.certs.filter((c) => String(c.studentId) === String(sid)).length;
  const my = (tab: string) => router.push({ pathname: '/my', params: { tab } });
  const items: { icon: IconName; label: string; go: () => void; badge?: string | number; warn?: boolean }[] = [
    { icon: 'calendar', label: t('mSched'), go: () => my('sched'), badge: next?.d === today ? '•' : undefined },
    { icon: 'chart', label: t('mGrades'), go: () => my('grades') },
    { icon: 'tasks', label: t('mHw'), go: () => my('hw'), badge: hwLeft || undefined },
    // Квесты по урокам — отдельная страница /hw/ (интерактивные задания с автопроверкой)
    { icon: 'games', label: t('mHw') === 'Домашка' ? 'Квесты' : 'Квестҳо', go: () => { if (typeof location !== 'undefined') location.href = '/hw/'; }, badge: '★' },
    { icon: 'card', label: t('mPay'), go: () => my('pay'), badge: debt ? '!' : undefined, warn: debt },
    { icon: 'cert', label: t('mnCerts'), go: () => router.push('/certs'), badge: certs || undefined },
  ];
  return (
    <View style={{ flexDirection: 'row', gap: 2, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 26, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line }}>
      {items.map((x, i) => (
        <Rise key={x.label} delay={i * 50} style={{ flex: 1 }}>
          <Tap onPress={x.go} label={x.label} style={{ alignItems: 'center', gap: 6, paddingVertical: 8, borderRadius: 18 }}>
            <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: x.warn ? C.coral : C.bg3, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={x.icon} size={21} color={x.warn ? '#fff' : C.lime} width={2.2} />
              {x.badge != null ? (
                <View style={{ position: 'absolute', top: -4, right: -6, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: x.warn ? C.ink : C.lime, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bg2 }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 10, color: x.warn ? C.coral : C.limeInk }}>{x.badge}</Text>
                </View>
              ) : null}
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontFamily: F.semi, fontSize: 10.5, color: C.soft }}>{x.label}</Text>
          </Tap>
        </Rise>
      ))}
    </View>
  );
}

/** Карточка-действие в стиле «билета»: тёмная карточка с цветной рамкой, пульсирующий значок, стрелка.
 *  Используется для пробного урока, записи на курс и дня открытия. */
export function ActionCard({ emoji, label, title, accent, sub, color = C.lime, onPress, delay = 0 }: {
  emoji: string; label: string; title: string; accent?: string; sub?: string; color?: string; onPress: () => void; delay?: number;
}) {
  const v = usePulse(2200 + delay * 3);
  return (
    <Rise delay={delay}>
      <Tap onPress={onPress} label={title + (accent ? ' ' + accent : '')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, paddingRight: 12, borderRadius: 24, backgroundColor: C.bg3,
          borderWidth: 1, borderColor: color, overflow: 'hidden' }}>
          <Glow color={color} size={200} style={{ left: -80, top: -90 }} opacity={0.25} />
          <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={{ position: 'absolute', width: 52, height: 52, borderRadius: 26, backgroundColor: color, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.4] }),
              transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.12] }) }] }} />
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 19 }}>{emoji}</Text></View>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.monoM, fontSize: 10.5, letterSpacing: 1.2, color }}>{label.toUpperCase()}</Text>
            <Text style={{ fontFamily: F.head, fontSize: 17, lineHeight: 22, color: C.ink, marginTop: 3 }}>
              {title}{accent ? <Text style={{ fontFamily: F.serif, color, fontSize: 19 }}>{accent}</Text> : null}
            </Text>
            {sub ? <Text numberOfLines={2} style={{ fontFamily: F.med, fontSize: 12.5, color: C.mute, marginTop: 3 }}>{sub}</Text> : null}
          </View>
          <Animated.View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color, alignItems: 'center', justifyContent: 'center',
            transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 3] }) }] }}>
            <Icon name="next" size={20} color={C.limeInk} width={2.6} />
          </Animated.View>
        </View>
      </Tap>
    </Rise>
  );
}

/** Пробный урок — компактный «билет». */
export function TrialPill() {
  const { t } = useApp();
  return <ActionCard emoji="🎓" label={t('trialL')} title={t('sl4A')} accent={t('sl4B')} onPress={() => router.push('/trial')} />;
}
