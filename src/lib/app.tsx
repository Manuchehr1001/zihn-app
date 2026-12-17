// Состояние приложения: язык, входы (несколько — например, родитель двух детей), данные центра,
// XP и монеты, каталог для гостей. Хранится в памяти телефона (AsyncStorage).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { ApiError, rpc } from './api';
import { DICT, fill, type Key, type Lang } from './i18n';
import { buildDB, emptyDB, type DB } from './model';

export type UiRole = 'student' | 'parent' | 'teacher' | 'guest';
export type Session = { token: string; userId: number; role: string; ui: UiRole; name: string; studentId?: number; kidName?: string };
export type Me = { student: boolean; xp?: number; coins?: number; monthXp?: number; place?: number; of?: number; lvl?: { level: number; from: number; to: number; max: boolean } };
export type Opening = { date?: string | null; time?: string | null; place?: any; prizes?: any[]; open?: boolean; count?: number };
export type Catalog = { courses: any[]; news: any[]; address?: string | null; opening?: Opening };

const STAFF = ['teacher', 'director', 'manager', 'admin', 'accountant'];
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
  const loadId = useRef(0);
  const sessionsRef = useRef<Session[]>([]);
  useEffect(() => { sessionsRef.current = sessions; }, [sessions]);

  // загрузка сохранённого
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      try {
        const s = raw ? JSON.parse(raw) : null;
        if (s) { setLangS(s.lang === 'tj' ? 'tj' : 'ru'); setSessions(s.sessions || []); setActive(s.active || 0); setGuest(!!s.guest); }
      } catch { /* повреждённые данные — начинаем заново */ }
      setReady(true);
    });
  }, []);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify({ lang, sessions, active, guest }));
  }, [ready, lang, sessions, active, guest]);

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
    if (!session || session.ui === 'teacher') { setMe(null); return; }
    try { setMe(await rpc<Me>('app_me', { p_token: session.token })); } catch { /* покажем без XP */ }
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
      setDb(buildDB(res.rows || []));
      setError(null);
      await refreshMe();
    } catch (e) {
      if (id !== loadId.current) return;
      if (e instanceof ApiError && e.auth) { setError(DICT[lang].sessionEnded); dropSession(session.token); }
      else setError(DICT[lang].errorRetry);
    } finally {
      if (id === loadId.current) setLoading(false);
    }
  }, [session, loadCatalog, refreshMe, lang, dropSession]);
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
      const fits = ui === 'teacher' ? STAFF.includes(real) : real === ui;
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

  const value = useMemo<Ctx>(() => ({
    ready, lang, setLang: setLangS, t, L, role, sessions, active, session, db, me, catalog, loading, error,
    enterGuest: () => { setGuest(true); setActive(sessions.length); },
    leaveRole: () => { setGuest(false); setActive(sessions.length); },
    login, switchTo: (i: number) => { setGuest(false); setActive(i); setLoading(true); }, logout, logoutAll, refresh: reload, refreshMe, push,
  }), [ready, lang, t, L, role, sessions, active, session, db, me, catalog, loading, error, login, logout, logoutAll, reload, refreshMe, push]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
