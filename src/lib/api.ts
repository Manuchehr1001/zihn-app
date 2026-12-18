// Связь с онлайн-базой центра (Supabase). Ключ публичный (тот же, что у сайта): доступ к данным
// проверяют функции базы по токену входа, а не ключ.
export const SB_URL = 'https://aahjtzbuymprgugrpwnt.supabase.co';
export const SB_KEY = 'sb_publishable_gtJ35w6uMzqdWRhyEkvbfw_LkZmWcJe';
export const SITE = 'https://zihnai.org';
export const PHONE = '+992 90 748 76 78';
export const WA = 'https://wa.me/992907487678';
export const TG_BOT = 'https://t.me/zihnai_bot';

const headers = () => ({ apikey: SB_KEY, 'Content-Type': 'application/json' });

export class ApiError extends Error {
  auth: boolean;
  constructor(msg: string) { super(msg); this.auth = /auth/i.test(msg); }
}

export async function rpc<X = any>(fn: string, args: Record<string, unknown> = {}): Promise<X> {
  let r: Response;
  try {
    r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: headers(), body: JSON.stringify(args) });
  } catch {
    throw new ApiError('offline');
  }
  const txt = await r.text();
  if (!r.ok) {
    let m = 'HTTP ' + r.status;
    try { m = JSON.parse(txt).message || m; } catch { /* текст ошибки не JSON */ }
    throw new ApiError(m);
  }
  return (txt ? JSON.parse(txt) : null) as X;
}

/** Файл домашнего задания в хранилище (как в системе: zihn/hw/...). Возвращает публичную ссылку. */
export async function uploadFile(path: string, uri: string, type: string) {
  const blob = await (await fetch(uri)).blob();
  const r = await fetch(`${SB_URL}/storage/v1/object/zihn/${path}`, {
    method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': type || 'application/octet-stream' }, body: blob,
  });
  if (!r.ok) throw new ApiError('upload ' + r.status);
  return `${SB_URL}/storage/v1/object/public/zihn/${path}`;
}

/** Запись в таблицу заявок (как сайт: заказы магазина kind = 'order'). */
export async function insertLead(row: Record<string, unknown>) {
  let r: Response;
  try {
    r = await fetch(`${SB_URL}/rest/v1/leads`, { method: 'POST', headers: { ...headers(), Prefer: 'return=minimal' }, body: JSON.stringify(row) });
  } catch { throw new ApiError('offline'); }
  if (!r.ok) throw new ApiError('HTTP ' + r.status);
}

/** Картинка товара: путь из системы (assets/...) — на сайте zihnai.org; у мерча без фото — готовая картинка по иконке. */
export const productImg = (p: { img?: string; icon?: string }) =>
  p.img ? (/^https?:/.test(p.img) ? p.img : `${SITE}/${p.img.replace(/^\//, '')}`) : `${SITE}/assets/merch-${p.icon || 'books'}.webp`;

/** Контакты центра: из системы («Сайт» → «Приложение и бот»), а если не заданы — стандартные. */
export function contactsOf(c?: { phone?: string; wa?: string; tg?: string; ig?: string; site?: string; address?: any } | null) {
  const phone = c?.phone || PHONE, wa = c?.wa || '992907487678', tg = c?.tg || 'zihnai_bot', ig = c?.ig || 'zihn_ai', site = c?.site || SITE;
  return {
    phone, tel: 'tel:' + phone.replace(/[^\d+]/g, ''), wa: 'https://wa.me/' + wa, tg, tgUrl: 'https://t.me/' + tg, ig, igUrl: 'https://instagram.com/' + ig,
    site, siteName: site.replace(/^https?:\/\//, '').replace(/\/$/, ''), address: c?.address || null,
  };
}
