// Игры по уровням: квизы по ИИ, JavaScript, HTML/CSS, эмодзи-загадки, «Собери код» и промпт-баттл.
import { router } from 'expo-router';
import { RefreshControl, Text, View } from 'react-native';

import { useApp } from '@/lib/app';
import { GAMES } from '@/lib/games';
import { Header } from '@/ui/Header';
import { Bar, Card, Glow, H2, Icon, Mute, Page, Rise, Tap } from '@/ui/kit';
import { C, F } from '@/ui/theme';
import { LevelCard } from '@/screens/StudentHome';

export default function Games() {
  const { t, role, levels, refreshLevels } = useApp();
  return (
    <Page header={<Header title={t('gamesH')} />} refresh={<RefreshControl refreshing={false} onRefresh={refreshLevels} tintColor={C.lime} />}>
      {role === 'student' ? <LevelCard /> : <Card accent={C.mint}><Mute style={{ color: C.mint }}>{t('guestGame')}</Mute></Card>}
      <Mute style={{ fontSize: 14 }}>{t('gamesHP')}</Mute>
      {GAMES.map((g, gi) => {
        const done = role === 'student' ? levels[g.id] || 0 : 0;
        const n = g.levels.length;
        return (
          <Rise key={g.id} delay={gi * 70}>
            <View style={{ borderRadius: 28, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, padding: 18, overflow: 'hidden', gap: 14 }}>
              <Glow color={g.color} size={260} style={{ right: -110, top: -120 }} opacity={0.28} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ width: 62, height: 62, borderRadius: 20, backgroundColor: g.color, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: gi % 2 ? '6deg' : '-6deg' }] }}>
                  <Text style={{ fontSize: 32 }}>{g.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <H2 style={{ fontSize: 18 }}>{t(g.name)}</H2>
                  <Mute style={{ fontSize: 13 }}>{t(g.desc)}</Mute>
                </View>
              </View>
              <Bar pct={(done / n) * 100} height={6} color={g.color} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {g.levels.map((_, li) => {
                  const lv = li + 1, passed = lv <= done, open = role !== 'student' || lv <= done + 1;
                  return (
                    <Tap key={lv} disabled={!open} label={t('lvl', { n: lv })} onPress={() => router.push({ pathname: '/play', params: { g: g.id, l: String(lv) } })}
                      style={{ flex: 1, minHeight: 58, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 2,
                        backgroundColor: passed ? g.color : open ? C.bg3 : C.bg, borderWidth: 1, borderColor: passed ? g.color : C.line }}>
                      {open ? <Text style={{ fontFamily: F.mono, fontSize: 18, color: passed ? C.limeInk : C.ink }}>{lv}</Text> : <Icon name="lock" size={18} color={C.dim} />}
                      <Text style={{ fontFamily: F.semi, fontSize: 10.5, color: passed ? C.limeInk : C.dim }}>{passed ? '✓ ' + t('lvlDone') : t('lvl', { n: lv })}</Text>
                    </Tap>
                  );
                })}
              </View>
            </View>
          </Rise>
        );
      })}
      <Tap onPress={() => router.push('/game/prompt')} label={t('gPrompt')}>
        <Card accent={C.lime} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 26 }}>⚔️</Text></View>
          <View style={{ flex: 1 }}><H2 style={{ fontSize: 16 }}>{t('gPrompt')}</H2><Mute style={{ fontSize: 13 }}>{t('gPromptP')}</Mute></View>
          <Icon name="next" color={C.lime} />
        </Card>
      </Tap>
    </Page>
  );
}
