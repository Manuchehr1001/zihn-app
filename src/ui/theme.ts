// Цвета и шрифты Zihn AI — те же, что на сайте zihnai.org: тёмно-зелёный фон, лайм, мята,
// заголовки Unbounded, текст Onest, акценты курсивом Gelasio (как в логотипе), цифры JetBrains Mono.
export const C = {
  bg: '#04130d',
  bg2: '#082419',
  bg3: '#0d3324',
  bar: '#061a12',
  line: '#1c4a37',
  line2: '#163d2d',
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
  gold: '#ffd66b',
  silver: '#d6e2dc',
  bronze: '#e0a370',
};

// В Unbounded нет таджикских букв (ҳ, ӣ, ӯ, ҷ, қ, ғ), поэтому на тоҷикӣ заголовки набираются Onest.
// setHeadFonts меняет шрифт заголовков при смене языка (приложение после этого перерисовывается целиком).
export const F = {
  head: 'Unbounded_700Bold',
  headX: 'Unbounded_800ExtraBold',
  headM: 'Unbounded_600SemiBold',
  body: 'Onest_400Regular',
  med: 'Onest_500Medium',
  semi: 'Onest_600SemiBold',
  bold: 'Onest_700Bold',
  mono: 'JetBrainsMono_700Bold',
  monoM: 'JetBrainsMono_500Medium',
  logo: 'Gelasio_700Bold_Italic',
  serif: 'Gelasio_700Bold_Italic',
};

export const R = { card: 24, btn: 999, chip: 999 };

export function setHeadFonts(lang: 'ru' | 'tj') {
  F.head = lang === 'tj' ? 'Onest_800ExtraBold' : 'Unbounded_700Bold';
  F.headX = lang === 'tj' ? 'Onest_900Black' : 'Unbounded_800ExtraBold';
  F.headM = lang === 'tj' ? 'Onest_700Bold' : 'Unbounded_600SemiBold';
}
