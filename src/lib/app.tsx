// Состояние приложения: язык, входы (несколько — например, родитель двух детей), данные центра,
// XP и монеты, каталог для гостей. Хранится в памяти телефона (AsyncStorage).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { ApiError, rpc } from './api';
import { DICT, fill, type Key, type Lang } from './i18n';
import { buildDB, emptyDB, type DB } from './model';
import { can, importLeads, STAFF_UI } from './staff';

export type UiRole = 'student' | 'parent' | 'teacher' | 'staff' | 'guest';
export type Session = { token: string; userId: number; role: string; ui: UiRole; name: string; studentId?: number; kidName?: string };
export type Me = { student: boolean; xp?: number; coins?: number; monthXp?: number; place?: number; of?: number; lvl?: { level: number; from: number; to: number; max: boolean } };
export type Opening = { date?: string | null; time?: string | null; place?: any; prizes?: any[]; open?: boolean; count?: number };
export type Product = { id: number; kind: 'book' | 'merch' | string; name: any; sub?: any; img?: string; icon?: string; price?: number; ePrice?: number; status?: string; variants?: boolean; courseId?: number };
export type LibItem = { id: number; title: string; titleTj?: string; desc?: string; descTj?: string; cat?: string; url: string; cover?: string; kind?: string; date?: string };
export type Moment = { id: number; title: string; titleTj?: string; text?: string; textTj?: string; img?: string; author?: string; course?: string; url?: string; date?: string };
export type Review = { id: number; name: string; rating: number; text: string; textTj?: string | null; short?: string | null; shortTj?: string | null; video?: string | null; ctx?: string; course?: string | null; av?: string | null; date?: string };
export type Trial = { on?: boolean; text?: { ru?: string; tj?: string } | null; courses?: number[] };
export type Contacts = { phone?: string; wa?: string; tg?: string; ig?: string; site?: string; address?: { ru?: string; tj?: string } | null };
export type Features = { shop?: boolean; library?: boolean; games?: boolean; feed?: boolean; gifts?: boolean };
export type Catalog = { courses: any[]; news: any[]; address?: string | null; opening?: Opening; shop?: Product[]; library?: LibItem[]; moments?: Moment[]; reviews?: Review[]; boxStep?: number;
  trial?: Trial; contacts?: Contacts; features?: Features };
export type Coupon = { id: number; code: string; pct: number; scratched: boolean; status: 'new' | 'used' | 'expired' | 'cancelled'; date: string; until: string };
export type Gifts = { xp?: number; step?: number; boxes: number; next?: number; coupons: Coupon[] };
export type CartRow = { pid: number; v: 'print' | 'pdf' | 'one'; q: number };

const KEY = 'zihn-app-v1';

type Ctx = {
  ready: boolean; lang: Lang; setLang: (l: Lang) => void; t: (k: Key, v?: Record<string, string | number>) => string; L: (typeof DICT)['ru'];
  role: UiRole | null; sessions: Session[]; active: number; session: Session | null;
  db: DB; me: Me | null; catalog: Catalog | null; loading: boolean; error: string | null;
  enterGuest: () => void; leaveRole: () => void;
  login: (ui: UiRole, login: string, pass: string) => Promise<'ok' | 'bad' | 'role' | 'offline'>;
  switchTo: (i: number) => void; logout: (i?: number) => void; logoutAll: () => void;
  refresh: () => Promise<void>; refreshMe: () => Promise<void>;
  push: (rows: { coll: string; id: string; data?: unknown; deleted?: boolean }[]) => Promise<void>;
  signup: (p: { first: string; last: string; phone: string; pass: string; birth?: string }) => Promise<{ ok: boolean; login?: string; exists?: boolean; busy?: boolean; offline?: boolean }>;
  gifts: Gifts | null; refreshGifts: () => Promise<void>;
  levels: Record<string, number>; refreshLevels: () => Promise<void>;
  reviewed: string[]; markReviewed: (k: string) => void;
  cart: CartRow[]; setCart: (f: (c: CartRow[]) => CartRow[]) => void;
  intro: boolean; setIntro: (v: boolean) => void;
  reloadDB: () => Promise<void>;
  changePass: (old: string, next: string) => Promise<'ok' | 'wrong' | 'weak' | 'same' | 'fail'>;
};

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => useContext(AppCtx)!;

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [lang, setLangS] = useState<Lang>('ru');
  const [guest, setGuest] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [active, setActive] = useState(0);
  const [db, setDb] = useState<DB>(emptyDB());
  const [me, setMe] = useState<Me | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [gifts, setGifts] = useState<Gifts | null>(null);
  const [levels, setLevels] = useState<Record<string, number>>({});
  const [reviewed, setReviewed] = useState<string[]>([]);
  const [cart, setCartS] = useState<CartRow[]>([]);
  const [intro, setIntro] = useState(false);
  const loadId = useRef(0);
  const sessionsRef = useRef<Session[]>([]);
  useEffect(() => { sessionsRef.current = sessions; }, [sessions]);

  // загрузка сохранённого
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      try {
        const s = raw ? JSON.parse(raw) : null;
        if (s) { setLangS(s.lang === 'tj' ? 'tj' : 'ru');
          // раньше руководство входило как «учитель» — теперь у него свой раздел
          setSessions((s.sessions || []).map((x: Session) => (x.ui === 'teacher' && STAFF_UI.includes(x.role) ? { ...x, ui: 'staff' } : x))); setActive(s.active || 0); setGuest(!!s.guest); setCartS(s.cart || []); setIntro(!!s.intro); setReviewed(s.reviewed || []); }
      } catch { /* повреждённые данные — начинаем заново */ }
      setReady(true);
    });
  }, []);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify({ lang, sessions, active, guest, cart, intro, reviewed }));
  }, [ready, lang, sessions, active, guest, cart, intro, reviewed]);

  const session = sessions[active] || null;
  const role: UiRole | null = session ? session.ui : guest ? 'guest' : null;
  const L = DICT[lang];
  const t = useCallback((k: Key, v?: Record<string, string | number>) => {
    const s = DICT[lang][k];
    return typeof s === 'string' ? fill(s, v) : String(k);
  }, [lang]);

  const dropSession = useCallback((token: string) => {
    setSessions((ss) => ss.filter((x) => x.token !== token));
    setActive(0);
  }, []);

  const loadCatalog = useCallback(async () => {
    try { setCatalog(await rpc<Catalog>('app_catalog')); } catch { /* каталог не обязателен для входа */ }
  }, []);

  const refreshMe = useCallback(async () => {
    if (!session || session.ui === 'teacher' || session.ui === 'staff') { setMe(null); return; }
    try { setMe(await rpc<Me>('app_me', { p_token: session.token })); } catch { /* покажем без XP */ }
  }, [session]);

  const refreshGifts = useCallback(async () => {
    if (!session || session.ui !== 'student') { setGifts(null); return; }
    try { setGifts(await rpc<Gifts>('app_gifts', { p_token: session.token })); } catch { /* без подарков */ }
  }, [session]);
  const refreshLevels = useCallback(async () => {
    if (!session || session.ui !== 'student') { setLevels({}); return; }
    try { setLevels((await rpc<Record<string, number>>('app_levels', { p_token: session.token })) || {}); } catch { /* без уровней */ }
  }, [session]);
  const loadReviewed = useCallback(async () => {
    if (!session) return;
    try { const r = await rpc<string[]>('app_my_reviews', { p_token: session.token }); setReviewed((cur) => [...new Set([...cur, ...(r || [])])]); } catch { /* не важно */ }
  }, [session]);

  // Загрузка данных. Все setState — после первого await: функцию вызывает эффект при смене входа.
  const refresh = useCallback(async () => {
    const id = ++loadId.current;
    await loadCatalog();
    if (id !== loadId.current) return;
    if (!session) { setDb(emptyDB()); setMe(null); setError(null); setLoading(false); return; }
    try {
      const res = await rpc<{ rows: any[] }>('sys_pull', { p_token: session.token, p_after: 0 });
      if (id !== loadId.current) return;
      const built = buildDB(res.rows || []);
      // руководство и админ: новые заявки с сайта, из бота и приложения сразу попадают в систему
      if (session.ui === 'staff' && can(session.role, 'leads')) {
        try {
          const add = await importLeads(built, session.token, lang);
          if (add.length) {
            await rpc('sys_push', { p_token: session.token, p_rows: add });
            for (const r of add) (built as any)[r.coll].push(r.data);
          }
        } catch { /* заявки подтянутся в следующий раз */ }
        if (id !== loadId.current) return;
      }
      setDb(built);
      setError(null);
      await Promise.all([refreshMe(), refreshGifts(), refreshLevels(), loadReviewed()]);
    } catch (e) {
      if (id !== loadId.current) return;
      if (e instanceof ApiError && e.auth) { setError(DICT[lang].sessionEnded); dropSession(session.token); }
      else setError(DICT[lang].errorRetry);
    } finally {
      if (id === loadId.current) setLoading(false);
    }
  }, [session, loadCatalog, refreshMe, refreshGifts, refreshLevels, loadReviewed, lang, dropSession]);
  /** Обновление жестом «потянуть вниз». */
  const reload = useCallback(() => { setLoading(true); return refresh(); }, [refresh]);

  // Загрузка данных при запуске и смене входа. Состояние меняется только после ответа сервера (после await),
  // поэтому каскадных перерисовок нет.
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { if (ready) refresh(); }, [ready, session?.token]);

  const login = useCallback(async (ui: UiRole, lg: string, pass: string) => {
    try {
      const r = await rpc<{ token: string; user_id: number } | null>('sys_login', { p_login: lg.trim(), p_pass: pass });
      if (!r || !r.token) return 'bad' as const;
      const pull = await rpc<{ rows: any[]; role: string }>('sys_pull', { p_token: r.token, p_after: 0 });
      const d = buildDB(pull.rows || []);
      const u = d.users.find((x) => String(x.id) === String(r.user_id));
      const real = pull.role || u?.role || '';
      // сотрудник попадает в свой раздел сам: учитель — в журнал, руководство и админ — в управление
      if (ui === 'teacher' || ui === 'staff') ui = real === 'teacher' ? 'teacher' : STAFF_UI.includes(real) ? 'staff' : ui;
      const fits = ui === 'teacher' ? real === 'teacher' : ui === 'staff' ? STAFF_UI.includes(real) : real === ui;
      if (!fits) { rpc('sys_logout', { p_token: r.token }).catch(() => {}); return 'role' as const; }
      const kid = u?.studentId ? d.students.find((s) => s.id === u.studentId) : undefined;
      const s: Session = {
        token: r.token, userId: r.user_id, role: real, ui, name: u?.name || lg,
        studentId: u?.studentId, kidName: kid ? `${kid.first} ${kid.last}`.trim() : undefined,
      };
      const rest = sessionsRef.current.filter((x) => x.userId !== s.userId);
      setSessions([...rest, s]);
      setActive(rest.length);
      setLoading(true);
      setGuest(false);
      return 'ok' as const;
    } catch (e) {
      return e instanceof ApiError && e.message === 'offline' ? 'offline' as const : 'bad' as const;
    }
  }, []);

  const signup = useCallback(async (p: { first: string; last: string; phone: string; pass: string; birth?: string }) => {
    try {
      const r = await rpc<{ ok: boolean; token?: string; user_id?: number; login?: string; exists?: boolean; busy?: boolean }>('app_signup', {
        p_first: p.first, p_last: p.last, p_phone: p.phone, p_pass: p.pass, p_birth: p.birth || null, p_lang: lang,
      });
      if (!r?.ok || !r.token) return { ok: false, exists: r?.exists, busy: r?.busy };
      const s: Session = { token: r.token, userId: r.user_id!, role: 'student', ui: 'student', name: `${p.first} ${p.last}`.trim() };
      const pull = await rpc<{ rows: any[] }>('sys_pull', { p_token: r.token, p_after: 0 });
      const u = buildDB(pull.rows || []).users.find((x) => String(x.id) === String(r.user_id));
      s.studentId = u?.studentId;
      const rest = sessionsRef.current.filter((x) => x.userId !== s.userId);
      setSessions([...rest, s]); setActive(rest.length); setLoading(true); setGuest(false);
      return { ok: true, login: r.login };
    } catch (e) {
      return { ok: false, offline: e instanceof ApiError && e.message === 'offline' };
    }
  }, [lang]);

  const logout = useCallback((i?: number) => {
    const idx = i ?? active, s = sessions[idx];
    if (s) rpc('sys_logout', { p_token: s.token }).catch(() => {});
    setSessions((ss) => ss.filter((_, j) => j !== idx));
    setActive(0);
  }, [active, sessions]);

  const logoutAll = useCallback(() => {
    sessions.forEach((s) => rpc('sys_logout', { p_token: s.token }).catch(() => {}));
    setSessions([]); setActive(0); setGuest(false);
  }, [sessions]);

  const push = useCallback(async (rows: { coll: string; id: string; data?: unknown; deleted?: boolean }[]) => {
    if (!session) return;
    await rpc('sys_push', { p_token: session.token, p_rows: rows });
    // сразу показываем изменения у себя, не дожидаясь полной загрузки
    setDb((cur) => {
      const next: any = { ...cur, att: { ...cur.att } };
      for (const r of rows) {
        if (r.coll === 'att') { if (r.deleted) delete next.att[r.id]; else next.att[r.id] = r.data; continue; }
        if (!Array.isArray(next[r.coll])) continue;
        const list = (next[r.coll] as any[]).filter((x) => String(x.id) !== r.id);
        next[r.coll] = r.deleted ? list : [...list, r.data];
      }
      return next;
    });
  }, [session]);

  const changePass = useCallback(async (old: string, next: string) => {
    if (!session) return 'fail' as const;
    try {
      const r = await rpc<{ ok: boolean; wrong?: boolean; weak?: boolean; same?: boolean }>('app_pass', { p_token: session.token, p_old: old, p_new: next });
      return r?.ok ? 'ok' as const : r?.wrong ? 'wrong' as const : r?.weak ? 'weak' as const : r?.same ? 'same' as const : 'fail' as const;
    } catch { return 'fail' as const; }
  }, [session]);

  const value = useMemo<Ctx>(() => ({
    ready, lang, setLang: setLangS, t, L, role, sessions, active, session, db, me, catalog, loading, error,
    enterGuest: () => { setGuest(true); setActive(sessions.length); },
    leaveRole: () => { setGuest(false); setActive(sessions.length); },
    login, switchTo: (i: number) => { setGuest(false); setActive(i); setLoading(true); }, logout, logoutAll, refresh: reload, refreshMe, push,
    signup, gifts, refreshGifts, levels, refreshLevels, reviewed, markReviewed: (k: string) => setReviewed((c) => (c.includes(k) ? c : [...c, k])),
    cart, setCart: (f: (c: CartRow[]) => CartRow[]) => setCartS(f), intro, setIntro, reloadDB: refresh, changePass,
  }), [ready, lang, t, L, role, sessions, active, session, db, me, catalog, loading, error, login, logout, logoutAll, reload, refreshMe, push,
    signup, gifts, refreshGifts, levels, refreshLevels, reviewed, cart, intro, refresh, changePass]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

/** Раздел приложения включён в системе (по умолчанию — да). */
export function useFeature() {
  const { catalog } = useApp();
  return (k: keyof Features) => catalog?.features?.[k] !== false;
}
/** Пробный урок открыт для записи (переключатель в системе). */
export function useTrialOn() {
  const { catalog } = useApp();
  return catalog?.trial?.on !== false;
}
