#!/usr/bin/env bash
# Сборка веб-версии для zihnai.org/app: экспорт Expo + иконка «На главный экран» и цвет темы.
# Использование: scripts/build-web.sh /путь/к/zihn-ai-website
set -euo pipefail
SITE="${1:?укажите папку репозитория сайта}"
cd "$(dirname "$0")/.."
rm -rf dist
EXPO_OFFLINE=1 npx expo export --platform web
python3 - <<'PY'
from PIL import Image
Image.open('assets/images/icon.png').convert('RGB').resize((180, 180), Image.LANCZOS).save('dist/apple-touch-icon.png')
p = 'dist/index.html'; s = open(p, encoding='utf-8').read()
tags = ('<link rel="apple-touch-icon" href="/app/apple-touch-icon.png">'
        '<meta name="theme-color" content="#04130d">'
        '<meta name="apple-mobile-web-app-capable" content="yes">'
        '<meta name="apple-mobile-web-app-title" content="Zihn AI">')
if 'apple-touch-icon' not in s:
    s = s.replace('</head>', tags + '</head>', 1)
open(p, 'w', encoding='utf-8').write(s)
PY
# в сайт кладём только нужные веса шрифтов
find dist -name '*.ttf' | grep -vE 'Gelasio_700Bold_Italic|JetBrainsMono_700Bold|Onest_(400Regular|500Medium|600SemiBold|700Bold|800ExtraBold|900Black)|Unbounded_(700Bold|800ExtraBold)' | xargs rm -f
rm -rf "$SITE/app" && cp -r dist "$SITE/app"
echo "Готово: $SITE/app"
