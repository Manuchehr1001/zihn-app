// Баннер «День открытия» с большим обратным отсчётом. Дата, время и место берутся из базы
// (app_settings → app_catalog.opening); время — Таджикистана (UTC+5).
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { useApp } from '@/lib/app';
import { fdate, loc } from '@/lib/fmt';
import { Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export function OpeningBanner({ onPress }: { compact?: boolean; onPress?: () => void; dark?: boolean }) {
  const { t, lang, catalog } = useApp();
  const op = catalog?.opening;
  const tj = lang === 'tj';
  const when = op?.date ? `${fdate(lang, op.date)}${op.time ? ', ' + op.time : ''}` : null;
  const target = op?.date ? Date.parse(`${op.date}T${op.time || '10:00'}:00+05:00`) : NaN;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!(target > 0)) return;
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, [target]);
  const ms = target > 0 ? Math.max(0, target - now) : 0;
  const live = target > 0 && ms > 0;
  const parts = [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60];
  const units = tj ? ['рӯз', 'соат', 'дақиқа', 'сония'] : ['дней', 'часов', 'минут', 'секунд'];
  if (target > 0 && ms <= 0) return null; // день открытия наступил — баннер исчезает
  const body = (
    <View style={{ borderRadius: 26, backgroundColor: C.lime, padding: 18, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', right: -40, top: -40, width: 170, height: 170, borderRadius: 99, borderWidth: 18, borderColor: 'rgba(6,33,15,0.08)' }} />
      <Text style={{ fontFamily: F.headX, fontSize: 12, letterSpacing: 1, color: C.limeInk, opacity: 0.7 }}>
        {(live ? (tj ? 'То кушодашавӣ' : 'До дня открытия') : t('opLabel')).toUpperCase()}
      </Text>
      <Text style={{ fontFamily: F.headX, fontSize: 21, lineHeight: 27, color: C.limeInk, marginTop: 6 }}>{t('opH')}</Text>
      {live ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
          {parts.map((v, i) => (
            <View key={i} style={{ flex: 1, backgroundColor: '#06210f', borderRadius: 16, paddingVertical: 10, alignItems: 'center' }}>
              <Text style={{ fontFamily: F.mono, fontSize: 30, lineHeight: 34, color: C.lime }}>{String(v).padStart(2, '0')}</Text>
              <Text style={{ fontFamily: F.semi, fontSize: 10.5, letterSpacing: 0.8, color: '#b9d8c6', marginTop: 2 }}>{units[i].toUpperCase()}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <View style={{ marginTop: 12, gap: 4 }}>
        <Text style={{ fontFamily: F.semi, fontSize: 14, color: C.limeInk }}>{when ? '📅 ' + when : t('opSoon')}</Text>
        {op?.place ? <Text style={{ fontFamily: F.semi, fontSize: 13.5, lineHeight: 19, color: C.limeInk }}>📍 {loc(lang, op.place)}</Text> : null}
      </View>
      {onPress ? (
        <View style={{ marginTop: 14, backgroundColor: C.limeInk, borderRadius: 16, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.semi, color: C.lime, fontSize: 15 }}>🎟 {tj ? 'Рақами иштирокчиро гиред' : 'Получить номер участника'}</Text>
        </View>
      ) : null}
    </View>
  );
  return onPress ? <Tap onPress={onPress} label={t('opBtn')}>{body}</Tap> : body;
}
