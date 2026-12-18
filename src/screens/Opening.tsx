// Баннер «День открытия»: дата, место и число регистраций берутся из базы (app_settings → app_catalog).
import { Text, View } from 'react-native';

import { useApp } from '@/lib/app';
import { fdate, loc } from '@/lib/fmt';
import { Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';

export function OpeningBanner({ compact, onPress, dark }: { compact?: boolean; onPress?: () => void; dark?: boolean }) {
  const { t, lang, catalog } = useApp();
  const op = catalog?.opening;
  const when = op?.date ? `${fdate(lang, op.date)}${op.time ? ', ' + op.time : ''}` : null;
  if (dark) {
    const d = (
      <View style={{ borderRadius: 26, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, padding: 20, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Text style={{ fontSize: 38 }}>🎉</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.monoM, fontSize: 11, letterSpacing: 1.2, color: C.mint }}>{t('opLabel').toUpperCase()}</Text>
          <Text style={{ fontFamily: F.headM, fontSize: 16, lineHeight: 21, color: C.ink, marginTop: 4 }}>{t('opH')}</Text>
          <Text style={{ fontFamily: F.med, fontSize: 13, color: C.mute, marginTop: 4 }}>{when ? `${t('opWhen')}: ${when}` : t('opSoon')}</Text>
        </View>
        <Text style={{ fontFamily: F.semi, color: C.lime, fontSize: 20 }}>→</Text>
      </View>
    );
    return onPress ? <Tap onPress={onPress} label={t('opBtn')}>{d}</Tap> : d;
  }
  const body = (
    <View style={{ borderRadius: 24, backgroundColor: C.lime, padding: 20, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', right: -40, top: -40, width: 170, height: 170, borderRadius: 99, borderWidth: 18, borderColor: 'rgba(6,33,15,0.08)' }} />
      <Text style={{ fontFamily: F.headX, fontSize: 12, letterSpacing: 1, color: C.limeInk, opacity: 0.7 }}>{t('opLabel').toUpperCase()}</Text>
      <Text style={{ fontFamily: F.headX, fontSize: compact ? 21 : 25, lineHeight: compact ? 27 : 31, color: C.limeInk, marginTop: 6 }}>{t('opH')}</Text>
      {!compact ? <Text style={{ fontFamily: F.med, fontSize: 15, lineHeight: 21, color: C.limeInk, marginTop: 8 }}>{t('opP')}</Text> : null}
      <View style={{ marginTop: 12, gap: 6 }}>
        <Text style={{ fontFamily: F.semi, fontSize: 14, color: C.limeInk }}>{when ? `${t('opWhen')}: ${when}` : t('opSoon')}</Text>
        {op?.place ? <Text style={{ fontFamily: F.semi, fontSize: 14, color: C.limeInk }}>{t('opWhere')}: {loc(lang, op.place)}</Text> : null}
        {op?.count ? <Text style={{ fontFamily: F.mono, fontSize: 13, color: C.limeInk }}>{t('opCount', { n: op.count })}</Text> : null}
      </View>
      {compact ? <View style={{ marginTop: 14, backgroundColor: C.limeInk, borderRadius: 16, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.semi, color: C.lime, fontSize: 15 }}>{t('opBtn')}</Text></View> : null}
    </View>
  );
  return onPress ? <Tap onPress={onPress} label={t('opBtn')}>{body}</Tap> : body;
}

