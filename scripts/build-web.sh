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
import json, shutil
ic = Image.open('assets/images/icon.png').convert('RGB')
for n, sz in (('apple-touch-icon', 180), ('icon-192', 192), ('icon-512', 512)):
    ic.resize((sz, sz), Image.LANCZOS).save(f'dist/{n}.png')
json.dump({
    'id': '/app/', 'name': 'Zihn AI', 'short_name': 'Zihn AI', 'lang': 'ru',
    'description': 'Приложение ИИ-центра Zihn AI: курсы, расписание, баллы, игры и клуб.',
    'start_url': '/app/', 'scope': '/app/', 'display': 'standalone', 'orientation': 'portrait',
    'background_color': '#04130d', 'theme_color': '#04130d',
    'icons': [{'src': '/app/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
              {'src': '/app/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
              {'src': '/app/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}],
}, open('dist/manifest.webmanifest', 'w'), ensure_ascii=False)
shutil.copy('scripts/web/sw.js', 'dist/sw.js')
shutil.copy('scripts/web/install.js', 'dist/install.js')
p = 'dist/index.html'; s = open(p, encoding='utf-8').read()
tags = ('<link rel="apple-touch-icon" href="/app/apple-touch-icon.png">'
        '<meta name="theme-color" content="#04130d">'
        '<meta name="apple-mobile-web-app-capable" content="yes">'
        '<meta name="apple-mobile-web-app-title" content="Zihn AI">'
        '<meta name="mobile-web-app-capable" content="yes">'
        '<link rel="manifest" href="/app/manifest.webmanifest">'
        '<script src="/app/install.js" defer></script>')
s = s.replace('<html lang="en">', '<html lang="ru">', 1)
if 'apple-touch-icon' not in s:
    s = s.replace('</head>', tags + '</head>', 1)
open(p, 'w', encoding='utf-8').write(s)
PY
# в сайт кладём только нужные веса шрифтов
find dist -name '*.ttf' | grep -vE '(Gelasio_700Bold_Italic|JetBrainsMono_(500Medium|700Bold)|Onest_(400Regular|500Medium|600SemiBold|700Bold|800ExtraBold|900Black)|Unbounded_(600SemiBold|700Bold|800ExtraBold))\.[0-9a-f]*\.?ttf$' | xargs rm -f
rm -rf "$SITE/app" && cp -r dist "$SITE/app"
echo "Готово: $SITE/app"
