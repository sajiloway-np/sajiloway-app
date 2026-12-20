// SajiloWay style – the website's colours, in light and dark.
// C always holds the colours of the current look (light or dark); screens read it while drawing.
import { StyleSheet } from 'react-native';

const LIGHT = {
  scheme: 'light',
  y: '#ffdd00', // SajiloWay yellow (same in both looks)
  yInk: '#141414', // text on yellow
  ySoft: '#fff5b3', // website --yl
  ySoft2: '#fff8cc',
  bg: '#ffffff', // page
  card: '#ffffff',
  soft: '#f2f1ec', // grey fills
  tile: '#f0f0ed', // website --gr
  tile2: '#f4f4f1', // website a4 tiles
  line: '#ecebe6',
  line2: '#deddd6',
  k: '#141414', // main text
  g: '#6a6a6a', // muted text
  g2: '#74736d',
  g3: '#b5b4ad',
  dk: '#141414', // dark surfaces (menu pills, dark buttons, X)
  onDk: '#ffffff',
  dkSoft: 'rgba(255,255,255,.55)', // inactive icons on dark pills
  black: '#0a0a0a', // website --k tile
  glass: 'rgba(255,255,255,0.38)', // see-through glass (light)
  glassSolid: 'rgba(255,255,255,0.9)',
  shade: 'rgba(20,20,20,.45)',
  red: '#e5484d',
  green: '#2e9e5b',
  blue: '#0a84ff',
  wa: '#25d366',
  shadowOp: 0.08,
};

const DARK = {
  scheme: 'dark',
  y: '#ffdd00',
  yInk: '#141414',
  ySoft: '#2d2810',
  ySoft2: '#3a3314',
  bg: '#0e0e0d',
  card: '#181817',
  soft: '#222220',
  tile: '#1d1d1b',
  tile2: '#1a1a18',
  line: '#2a2a27',
  line2: '#383834',
  k: '#f4f3ee',
  g: '#a8a79f',
  g2: '#8b8a82',
  g3: '#5f5e58',
  dk: '#34342f',
  onDk: '#ffffff',
  dkSoft: 'rgba(255,255,255,.55)',
  black: '#000000',
  glass: 'rgba(14,14,13,0.38)', // see-through glass (dark)
  glassSolid: 'rgba(14,14,13,0.9)',
  shade: 'rgba(0,0,0,.6)',
  red: '#ff6369',
  green: '#3dd68c',
  blue: '#3b9eff',
  wa: '#25d366',
  shadowOp: 0.35,
};

export const C = { ...LIGHT };
/** @type {'light' | 'dark'} */
let SCHEME = 'light';
export function applyScheme(s) {
  SCHEME = s === 'dark' ? 'dark' : 'light';
  Object.assign(C, SCHEME === 'dark' ? DARK : LIGHT);
}
export const getScheme = () => SCHEME;

/** Styles that use colours: made once per look. const st = themed((C) => ({ … })); … const s = st(); */
export function themed(fn) {
  const cache = {};
  return () => cache[SCHEME] || (cache[SCHEME] = StyleSheet.create(fn(C)));
}

export const R = { card: 22, tile: 16, pill: 999, input: 14, sheet: 30 };

// Geom (Latin) – see fonts.js. Nepali letters use the phone's own Devanagari font automatically.
export { FONT_NAMES as F } from './fonts';

export const shadow = () => ({
  shadowColor: '#000',
  shadowOpacity: C.shadowOp,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 4,
});
