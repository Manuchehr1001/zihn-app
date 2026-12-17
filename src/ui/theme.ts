// Цвета и шрифты Zihn AI — те же, что на сайте zihnai.org и в прототипе.
export const C = {
  bg: '#04130d',
  bg2: '#082419',
  bg3: '#0d3324',
  bar: '#061a12',
  line: '#1c4a37',
  ink: '#eaf7ef',
  mute: '#9cc2ae',
  soft: '#cfe9da',
  dim: '#7fa592',
  lime: '#c8f53b',
  limeInk: '#06210f',
  mint: '#5ef0b4',
  amber: '#ffb85c',
  coral: '#ff7a6b',
  blue: '#7cc4ff',
};

// В Unbounded нет таджикских букв (ҳ, ӣ, ӯ, ҷ, қ, ғ), поэтому на тоҷикӣ заголовки набираются Onest.
// setHeadFonts меняет шрифт заголовков при смене языка (приложение после этого перерисовывается целиком).
export const F = {
  head: 'Unbounded_700Bold',
  headX: 'Unbounded_800ExtraBold',
  body: 'Onest_400Regular',
  med: 'Onest_500Medium',
  semi: 'Onest_600SemiBold',
  bold: 'Onest_700Bold',
  mono: 'JetBrainsMono_700Bold',
  logo: 'Gelasio_700Bold_Italic',
};

export const R = { card: 22, btn: 16, chip: 999 };

export function setHeadFonts(lang: 'ru' | 'tj') {
  F.head = lang === 'tj' ? 'Onest_800ExtraBold' : 'Unbounded_700Bold';
  F.headX = lang === 'tj' ? 'Onest_900Black' : 'Unbounded_800ExtraBold';
}
