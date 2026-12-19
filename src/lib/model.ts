// Данные центра в том виде, в каком их хранит система управления (sys_rows), и расчёты,
// повторяющие логику системы: оплаты и долги, даты уроков, посещаемость.
export type Course = { id: number; name: string; cat?: string; col?: string; price?: number; firstPrice?: number; months: number; site?: any };
export type Group = { id: number; name: string; courseId: number; teacherId?: number; days: number[]; time: string; start: string; room?: string; branchId?: number };
export type Student = { id: number; first: string; last: string; phone?: string; parentPhone?: string; code?: string; userId?: number; parentUserId?: number; branchId?: number; created?: string; birth?: string; city?: string; school?: string; about?: string; av?: string; source?: string };
export type Cert = { id: number; no: string; studentId: number; enrId?: number; groupId?: number; courseId?: number; date: string; score?: number | null; start?: string };
export type Enr = { id: number; studentId: number; groupId: number; date: string; status: string; p0?: number; p?: number; endDate?: string };
export type Pay = { id: number; studentId: number; groupId: number; amount: number; date: string; method?: string; note?: string };
export type Hw = { id: number; groupId: number; title: string; desc?: string; created: string; due: string };
export type Sub = { id: number; hwId: number; studentId: number; date: string; text?: string; files?: any[]; grade?: number | null };
export type Grade = { id: number; studentId: number; groupId: number; date: string; hw?: number; act?: number; value: number };
export type SysUser = { id: number; name: string; role: string; studentId?: number; login?: string; pass?: string; av?: string; phone?: string; branchId?: number | null };
/** Заявка (как в системе): с сайта, из бота, приложения или добавлена вручную. */
export type Lead = { id: number; remoteId?: number; name: string; phone?: string; courseId?: number | null; branchId?: number; source?: string; status: string;
  date: string; note?: string; event?: string | null; ticket?: string | null };
export type Branch = { id: number; name: string };
export type DB = {
  courses: Course[]; groups: Group[]; students: Student[]; enr: Enr[]; pays: Pay[]; hw: Hw[];
  subs: Sub[]; grades: Grade[]; users: SysUser[]; certs: Cert[]; att: Record<string, string>;
  leads: Lead[]; orders: any[]; apps: any[]; branches: Branch[];
};

export const emptyDB = (): DB => ({ courses: [], groups: [], students: [], enr: [], pays: [], hw: [], subs: [], grades: [], users: [], certs: [], att: {},
  leads: [], orders: [], apps: [], branches: [] });

/** Строки из sys_pull → объект с коллекциями (удалённые записи пропускаются). */
export function buildDB(rows: { coll: string; id: string; data: any; deleted: boolean }[]): DB {
  const db: any = emptyDB();
  for (const r of rows) {
    if (r.deleted || r.data == null) continue;
    if (r.coll === 'att') db.att[r.id] = r.data;
    else if (Array.isArray(db[r.coll])) db[r.coll].push(r.data);
  }
  return db as DB;
}

// ---------- даты (время Таджикистана, UTC+5) ----------
const TZ = 5 * 3600 * 1000;
export const todayTJ = () => new Date(Date.now() + TZ).toISOString().slice(0, 10);
export const nowMinTJ = () => { const d = new Date(Date.now() + TZ); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
const pd = (s: string) => new Date(s + 'T00:00:00Z');
export const addD = (s: string, n: number) => { const d = pd(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const diffD = (a: string, b: string) => Math.round((pd(b).getTime() - pd(a).getTime()) / 864e5);
export const wday = (s: string) => pd(s).getUTCDay();
/** Новый id записи — так же, как в системе (время в микросекундах). */
export const nid = () => Date.now() * 1000 + Math.floor(Math.random() * 1000);

export const byId = <X extends { id: number }>(a: X[], id: number | string | undefined) => a.find((x) => String(x.id) === String(id));
export const stuName = (s?: Student) => (s ? `${s.first || ''} ${s.last || ''}`.trim() : '—');
export const courseOf = (db: DB, g?: Group) => (g ? byId(db.courses, g.courseId) : undefined);

export function lessonDates(db: DB, g: Group, from: string, count: number) {
  const c = courseOf(db, g), end = addD(g.start, (c?.months || 1) * 30), out: string[] = [];
  for (let d = from < g.start ? g.start : from; d < end && out.length < count; d = addD(d, 1)) if ((g.days || []).includes(wday(d))) out.push(d);
  return out;
}
/** Прошедшие уроки группы (до сегодня включительно), от новых к старым. */
export function pastLessons(db: DB, g: Group, count: number) {
  const today = todayTJ(), out: string[] = [];
  for (let d = today; d >= g.start && out.length < count; d = addD(d, -1)) if ((g.days || []).includes(wday(d))) out.push(d);
  return out;
}

// ---------- оплаты (как payInfo в системе) ----------
const monthPrice = (db: DB, e: Enr, i: number) => {
  const c = courseOf(db, byId(db.groups, e.groupId))!;
  return i === 0 ? (e.p0 ?? (c.firstPrice || c.price || 0)) : (e.p ?? (c.price || 0));
};
export type PayInfo = { state: 'over' | 'soon' | 'ok' | 'done' | 'closed'; amount: number; date?: string; paid: number };
export function payInfo(db: DB, e: Enr, today = todayTJ()): PayInfo | null {
  const g = byId(db.groups, e.groupId), c = courseOf(db, g);
  if (!g || !c) return null;
  const paid = db.pays.filter((p) => p.studentId === e.studentId && p.groupId === e.groupId).reduce((a, p) => a + (+p.amount || 0), 0);
  const stop = e.endDate && e.endDate < today ? e.endDate : today;
  let due = 0;
  for (let i = 0; i < c.months; i++) if (addD(g.start, i * 30) <= stop) due += monthPrice(db, e, i);
  let mp = 0, acc = 0;
  while (mp < c.months && acc + monthPrice(db, e, mp) <= paid) { acc += monthPrice(db, e, mp); mp++; }
  if (due - paid > 0) return { state: 'over', amount: due - paid, date: addD(g.start, Math.min(mp, c.months - 1) * 30), paid };
  if (e.status !== 'active') return { state: 'closed', amount: 0, paid };
  if (mp >= c.months) return { state: 'done', amount: 0, paid };
  const next = addD(g.start, mp * 30);
  return { state: diffD(today, next) <= 5 ? 'soon' : 'ok', amount: monthPrice(db, e, mp), date: next, paid };
}

export const activeEnr = (db: DB, sid: number) => db.enr.filter((e) => e.studentId === sid && e.status === 'active');

export function attStats(db: DB, sid: number) {
  let ok = 0, n = 0;
  for (const k in db.att) {
    if (+k.split('|')[2] !== sid) continue;
    n++;
    if (db.att[k] === 'p' || db.att[k] === 'l') ok++;
  }
  return n ? Math.round((ok / n) * 100) : null;
}
export function avgGrade(db: DB, sid: number) {
  const gs = db.grades.filter((g) => g.studentId === sid);
  return gs.length ? Math.round(gs.reduce((a, g) => a + (+g.value || 0), 0) / gs.length) : null;
}

/** Ближайшие уроки студента по всем активным группам. */
export function nextLessons(db: DB, sid: number, count = 4) {
  const today = todayTJ(), now = nowMinTJ(), out: { d: string; g: Group }[] = [];
  for (const e of activeEnr(db, sid)) {
    const g = byId(db.groups, e.groupId); if (!g) continue;
    for (const d of lessonDates(db, g, today, count + 1)) {
      const [h, m] = String(g.time || '0:0').split(':').map(Number);
      if (d === today && h * 60 + (m || 0) + 90 < now) continue; // урок уже прошёл
      out.push({ d, g });
    }
  }
  return out.sort((a, b) => (a.d + a.g.time).localeCompare(b.d + b.g.time)).slice(0, count);
}

// ---------- учитель ----------
/** Группы учителя (руководитель и администратор видят все группы). */
export function staffGroups(db: DB, userId: number, role: string) {
  return db.groups.filter((g) => (role === 'teacher' ? String(g.teacherId) === String(userId) : true));
}
export const groupStudents = (db: DB, gid: number, date = todayTJ()) =>
  db.enr.filter((e) => e.groupId === gid && (e.status === 'active' || (e.endDate && e.endDate >= date)) && (!e.date || e.date <= date))
    .map((e) => byId(db.students, e.studentId)).filter(Boolean) as Student[];
export const hasLessonOn = (db: DB, g: Group, d: string) => lessonDates(db, g, d, 1)[0] === d;
