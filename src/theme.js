// SajiloWay style: yellow, near-black, warm greys, Inter, rounded cards, pill buttons.
export const C = {
  y: '#ffdd00',
  yHover: '#f5d400',
  ySoft: '#fff8cc',
  ySoft2: '#fff5b3',
  k: '#141414',
  k2: '#1c1c1c',
  g: '#6a6a6a',
  g2: '#86857e',
  g3: '#b5b4ad',
  line: '#ecebe6',
  line2: '#deddd6',
  bg: '#f6f5f1',
  card: '#ffffff',
  soft: '#f2f1ec',
  red: '#c4362c',
  green: '#2e9e5b',
  blue: '#0a84ff',
};

export const R = { card: 22, tile: 16, pill: 999, input: 14 };

// Inter (Latin). Nepali letters use the phone's own Devanagari font automatically.
export const F = {
  r: 'Inter_400Regular',
  m: 'Inter_500Medium',
  s: 'Inter_600SemiBold',
  b: 'Inter_700Bold',
};

// Nepali text never gets tightened letter spacing.
export const tight = (lang, v) => (lang === 'ne' ? 0 : v);

export const shadow = {
  shadowColor: '#141414',
  shadowOpacity: 0.07,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
};
