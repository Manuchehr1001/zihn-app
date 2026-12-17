// Игры по курсам. Промпт-баттл уже работает, остальные — следующие.
import { router } from 'expo-router';
import { View } from 'react-native';

import { useApp } from '@/lib/app';
import type { Key } from '@/lib/i18n';
import { Header } from '@/ui/Header';
import { Bar, Card, Chip, Mute, Page, Tap, H2 } from '@/ui/kit';
import { LevelCard } from '@/screens/StudentHome';
import { C } from '@/ui/theme';

const GAMES: { id: string; name: Key; desc: Key; course: string; ready: boolean }[] = [
  { id: 'prompt', name: 'gPrompt', desc: 'gPromptP', course: 'Основы ИИ', ready: true },
  { id: 'aihuman', name: 'gAiHuman', desc: 'gAiHumanP', course: 'Основы ИИ', ready: false },
  { id: 'code', name: 'gCode', desc: 'gCodeP', course: 'Программирование с 0', ready: false },
  { id: 'bug', name: 'gBug', desc: 'gBugP', course: 'Front-end Level 1', ready: false },
];

export default function Games() {
  const { t, role } = useApp();
  return (
    <Page header={<Header title={t('tab_games')} />}>
      {role === 'student' ? <LevelCard /> : <Mute>{t('guestGame')}</Mute>}
      <Mute style={{ fontSize: 14 }}>{t('gamesP')}</Mute>
      {GAMES.map((g) => {
        const body = (
          <Card style={{ opacity: g.ready ? 1 : 0.6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <H2 style={{ fontSize: 16, flex: 1 }}>{t(g.name)}</H2>
              <Chip title={g.ready ? t('play') : t('soon')} on={g.ready} />
            </View>
            <Mute style={{ fontSize: 13, marginTop: 4 }}>{t(g.desc)}</Mute>
            <View style={{ marginTop: 12 }}><Bar pct={g.ready ? 100 : 0} height={6} color={g.ready ? C.lime : C.line} /></View>
            <Mute style={{ fontSize: 12, marginTop: 6 }}>{t('forCourse', { c: g.course })}</Mute>
          </Card>
        );
        return g.ready ? <Tap key={g.id} label={t(g.name)} onPress={() => router.push('/game/prompt')}>{body}</Tap> : <View key={g.id}>{body}</View>;
      })}
    </Page>
  );
}
