// Руководство и администратор в приложении: права по ролям (как в системе), номера студентов,
// пароли, долги и доход, перенос заявок из сайта и бота в систему.
import { rpc } from './api';
import { addD, byId, courseOf, payInfo, todayTJ, type DB, type Enr, type Lead } from './model';

export const STAFF_UI = ['director', 'manager', 'admin', 'accountant'];
export type Can = 'leads' | 'students' | 'pays' | 'money' | 'journal' | 'settings' | 'delete';
const RIGHTS: Record<string, Can[]> = {
  director: ['leads', 'students', 'pays', 'money', 'journal', 'settings', 'delete'],
  manager: ['leads', 'students', 'pays', 'money', 'journal', 'settings', 'delete'],
  admin: ['leads', 'students', 'pays'],
  accountant: ['pays', 'money'],
};
export const can = (role: string | undefined, what: Can) => !!role && (RIGHTS[role] || []).includes(what);

export const LSTAT = ['new', 'contacted', 'trial', 'enrolled', 'lost'] as const;
export const METH = ['cash', 'alif', 'eskhata'] as const;
export const SRC = ['insta', 'site', 'tg', 'app', 'wa', 'friend', 'event'] as const;

/** Пароль как в системе: 1 большая, 3 маленькие буквы и 4 цифры. */
export function makePass() {
  const U = 'ABCDEFGHJKLMNPQRSTUVWXYZ', L = 'abcdefghijkmnpqrstuvwxyz', D = '23456789';
  const rnd = (n: number) => { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; } catch { return Math.floor(Math.random() * n); } };
  const ch = [U[rnd(U.length)], L[rnd(L.length)], L[rnd(L.length)], L[rnd(L.length)], D[rnd(8)], D[rnd(8)], D[rnd(8)], D[rnd(8)]];
  for (let i = ch.length - 1; i > 0; i--) { const j = rnd(i + 1); [ch[i], ch[j]] = [ch[j], ch[i]]; }
  return ch.join('');
}
export const fmtCode = (n: number) => 'Z' + String(n).padStart(4, '0');
const maxCode = (db: DB) => db.students.reduce((m, x) => { const k = /^Z(\d+)$/.exec(x.code || ''); return k ? Math.max(m, +k[1]) : m; }, 0);
/** Новый ID студента (Z0001): номер выдаёт база тем же счётчиком, что и система. */
export async function nextCode(db: DB, token: string) {
  let n = 0;
  try { n = await rpc<number>('sys_next_code', { p_token: token }); } catch { /* без сети — по списку */ }
  let code = fmtCode(Math.max(n || 0, maxCode(db) + 1));
  while (db.students.some((x) => x.code === code)) code = fmtCode(+code.slice(1) + 1);
  return code;
}

/** Цены записи без скидки (как withPrices в системе). */
export function enrPrices(db: DB, groupId: number) {
  const c = courseOf(db, byId(db.groups, groupId));
  return { p0: +(c?.firstPrice || c?.price || 0), p: +(c?.price || 0) };
}

export const groupEnd = (db: DB, g: { start: string; courseId: number }) => addD(g.start, ((byId(db.courses, g.courseId)?.months) || 1) * 30);
export const openGroups = (db: DB) => db.groups.filter((g) => groupEnd(db, g) >= todayTJ()).sort((a, b) => a.time.localeCompare(b.time));

export type Debt = { e: Enr; amount: number; since?: string };
/** Должники: просроченные оплаты по всем записям. */
export function debts(db: DB): Debt[] {
  const out: Debt[] = [];
  for (const e of db.enr) {
    const pi = payInfo(db, e);
    if (pi && pi.state === 'over' && pi.amount > 0) out.push({ e, amount: pi.amount, since: pi.date });
  }
  return out.sort((a, b) => b.amount - a.amount);
}
export const studentDebt = (db: DB, sid: number) => debts(db).filter((d) => d.e.studentId === sid).reduce((a, d) => a + d.amount, 0);

export const ym = (d: string) => d.slice(0, 7);
export const sumPays = (db: DB, from: string, to = todayTJ()) => db.pays.filter((p) => p.date >= from && p.date <= to).reduce((a, p) => a + (+p.amount || 0), 0);

/** Заявки с сайта, из бота и приложения, которых ещё нет в системе: переносим их так же, как система (id = 5e15 + номер). */
export async function importLeads(db: DB, token: string, lang: string) {
  const known = new Set([...db.leads, ...db.orders, ...db.apps].map((x: any) => x.remoteId).filter(Boolean));
  const after = Math.max(0, ...[...known] as number[]);
  const rows = await rpc<any[]>('sys_leads', { p_token: token, p_after: Math.max(0, after - 200) });
  const out: { coll: string; id: string; data: any }[] = [];
  const br = db.branches[0]?.id;
  for (const x of rows || []) {
    if (known.has(x.id)) continue;
    const kind = x.kind || 'course', dd = x.data || {}, id = 5e15 + x.id, date = String(x.created_at || '').slice(0, 10) || todayTJ();
    if (kind === 'order') {
      out.push({ coll: 'orders', id: String(id), data: { id, remoteId: x.id, no: dd.no || '', name: x.name, phone: x.phone, items: dd.items || [], sum: +dd.sum || 0,
        delivery: dd.delivery || '', pay: dd.pay || '', status: 'new', date, branchId: br } });
    } else if (kind === 'job') {
      out.push({ coll: 'apps', id: String(id), data: { id, remoteId: x.id, jobId: dd.jobId || null, jobTitle: dd.job || '', name: x.name, phone: x.phone, email: dd.email || '',
        about: dd.about || '', link: dd.link || '', file: dd.file || '', fileUrl: x.file_url || '', status: 'new', date } });
    } else {
      const c = db.courses.find((c) => c.name === x.course);
      const kidW = lang === 'tj' ? 'барои фарзанд' : 'для ребёнка';
      const lead: Lead = { id, remoteId: x.id, name: x.name, phone: x.phone, courseId: c ? c.id : null, branchId: br,
        source: dd.source === 'telegram' ? 'tg' : dd.source === 'app' ? 'app' : 'site', status: 'new', date,
        note: [x.format, x.who === 'Ребёнок' ? kidW : '', x.note].filter(Boolean).join(' · '), event: dd.event || null, ticket: dd.ticket || null };
      out.push({ coll: 'leads', id: String(id), data: lead });
    }
  }
  return out;
}

/** Телефон для ссылок tel: и wa.me */
export const digits = (p?: string) => String(p || '').replace(/[^\d+]/g, '');
export const waLink = (p?: string, text?: string) => {
  let d = digits(p).replace(/^\+/, '');
  if (d.length === 9) d = '992' + d;
  return `https://wa.me/${d}${text ? '?text=' + encodeURIComponent(text) : ''}`;
};
