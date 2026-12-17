import { MON, WD, type Lang } from './i18n';
import { addD, nowMinTJ, todayTJ } from './model';

export const fdate = (lang: Lang, s?: string) => {
  if (!s) return '—';
  const d = new Date(s + 'T00:00:00Z');
  return `${WD[lang][d.getUTCDay()]}, ${d.getUTCDate()} ${MON[lang][d.getUTCMonth()]}`;
};
export const fday = (lang: Lang, s: string) => {
  const d = new Date(s + 'T00:00:00Z');
  return `${d.getUTCDate()} ${MON[lang][d.getUTCMonth()]}`;
};
export const money = (n: number, som: string) => `${Math.round(n).toLocaleString('ru-RU')} ${som}`;
export const num = (n: number | null | undefined) => (n == null ? '—' : Math.round(n).toLocaleString('ru-RU'));

/** «Сегодня», «Завтра» или дата + время до урока. */
export function when(t: (k: any, v?: any) => string, lang: Lang, d: string, time: string) {
  const today = todayTJ();
  const day = d === today ? t('today') : d === addD(today, 1) ? t('tomorrow') : fdate(lang, d);
  let soon = '';
  if (d === today) {
    const [h, m] = String(time || '0:0').split(':').map(Number), left = h * 60 + (m || 0) - nowMinTJ();
    soon = left <= 0 ? t('now') : left < 60 ? t('inMin', { n: left }) : t('inHours', { n: Math.round(left / 60) });
  }
  return { day, soon };
}

/** Название курса на нужном языке (в системе: name + site.nameTj). */
export const cname = (lang: Lang, c?: any) => (c ? (lang === 'tj' && c.site?.nameTj ? c.site.nameTj : c.name) : '—');
export const loc = (lang: Lang, v: any) => (v && typeof v === 'object' ? (v[lang] || v.ru || '') : v || '');
