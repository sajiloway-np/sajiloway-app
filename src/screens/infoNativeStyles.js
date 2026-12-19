// Phone breakpoints of infoStyles.js. Only known presentation tokens from the
// page builder are mapped here. No styles or scripts from a response run.
export const ink = '#141414', gray = '#6f6e68', light = '#f6f5f1', yellow = '#ffdd00';
const line = '#ecebe6', pale = '#fff3c4', mint = '#e9f4ec', white = '#fff';
const bordered = { borderWidth: 1, borderColor: line };
const edge = { borderBottomWidth: 1, borderBottomColor: line };
/** @typedef {import('react-native').ViewStyle} ViewStyle */
/** @type {ViewStyle} */
const row = { flexDirection: 'row', alignItems: 'center' };
/** @type {ViewStyle} */
const center = { alignItems: 'center', justifyContent: 'center' };
const wrap = { paddingHorizontal: 16 };
/** @type {ViewStyle} */
const buttons = { ...row, flexWrap: 'wrap', gap: 8 };
const inset = { borderLeftWidth: 4, borderLeftColor: yellow, borderRadius: 16, backgroundColor: '#fffaf0', padding: 18 };
const hero = { gap: 24, paddingVertical: 40 };
export const heroSurface = { padding: 24, backgroundColor: ink, borderRadius: 24,
  boxShadow: '0 30px 60px -30px rgba(20,20,10,.6)' };
const heroCard = { ...heroSurface, gap: 8 };
const feature = { ...edge, ...row, paddingVertical: 18, gap: 14 };
const icon = { ...center, width: 46, height: 46, borderRadius: 14, backgroundColor: light };
export const footer = { paddingTop: 40, paddingBottom: 56, paddingHorizontal: 16 };
export const footerIn = { gap: 20, paddingHorizontal: 20, paddingVertical: 24, backgroundColor: yellow, borderRadius: 20 };
export const field = { borderRadius: 14, borderColor: '#deddd6', borderWidth: 1, backgroundColor: white,
  minHeight: 50, paddingHorizontal: 16, paddingVertical: 12 };
/** @type {Record<string, ViewStyle>} */
export const blocks = {
  'ip-w': wrap, 'hp-w': wrap,
  'ip-hero-in': hero, 'hp-hero-in': hero, 'ip-hcard': heroCard,
  'ip-si': feature, 'ip-ic': icon, 'hp-card': { ...feature, paddingVertical: 16 }, 'hp-ci': icon,
  'hp-ci-b': { backgroundColor: pale }, 'hp-ci-c': { backgroundColor: mint }, 'hp-ci-d': { backgroundColor: ink },
  'ip-legal': { paddingTop: 32, paddingBottom: 56, gap: 24 },
  'ip-s': { ...edge, paddingVertical: 36, gap: 14 },
  'ip-toc': { gap: 12 },
  'ip-toc-h': { ...edge, paddingVertical: 16, paddingHorizontal: 18, backgroundColor: light },
  'ip-ask': { paddingVertical: 16, paddingHorizontal: 18, borderRadius: 18, backgroundColor: mint },
  'ip-checks': { gap: 8 }, 'ip-end': { gap: 20, marginTop: 40, padding: 30, borderRadius: 24, backgroundColor: ink },
  'ip-end-b': { ...buttons, gap: 10 }, 'ip-callout': { ...inset, paddingHorizontal: 22 },
  'ip-sec': { paddingVertical: 56 }, alt: { backgroundColor: light },
  'ip-split': { gap: 28 }, 'ip-head': { gap: 28, marginBottom: 32 },
  'ip-include': { gap: 14 }, 'ip-card': { ...bordered, padding: 24, borderRadius: 20, backgroundColor: white },
  'ip-tips': { marginTop: 22, gap: 10 }, 'ip-tip': { ...feature, ...bordered, borderRadius: 16, padding: 16, paddingVertical: 16 },
  'ip-note': { ...inset, marginTop: 16 }, 'ip-biz': { ...bordered, padding: 20, borderRadius: 18, marginTop: 16, backgroundColor: light },
  'ip-form': { ...bordered, backgroundColor: light, borderRadius: 26, overflow: 'hidden' },
  'ip-form-h': { paddingVertical: 22, paddingHorizontal: 18, backgroundColor: ink, gap: 6 },
  'ip-f': { gap: 7 }, 'ip-final': footer, 'ip-final-in': footerIn, 'ip-cta-b': { gap: 10 },
  'hp-find': { ...heroCard, gap: 12 },
  'hp-find-f': { ...row, paddingLeft: 16, borderRadius: 14, overflow: 'hidden', backgroundColor: white },
  'hp-main': { paddingTop: 40, paddingBottom: 56, gap: 32 },
  'hp-side': { gap: 16 }, 'hp-quick': { ...bordered, padding: 22, borderRadius: 22, backgroundColor: light, gap: 8 },
  'hp-still': { padding: 22, borderRadius: 22, backgroundColor: pale, gap: 8 },
  'hp-faq-h': { gap: 10, marginBottom: 24 }, 'hp-list': { gap: 12 },
  'hp-q': { ...bordered, borderRadius: 20, overflow: 'hidden' }, 'hp-a': { paddingHorizontal: 18, paddingBottom: 18, gap: 10 },
  'hp-none': { ...center, padding: 28, gap: 8, borderRadius: 20, backgroundColor: light },
  'hp-safe': { backgroundColor: ink }, 'hp-safe-in': { gap: 28, paddingVertical: 48 },
  'hp-cta': footer, 'hp-cta-in': footerIn, 'hp-cta-b': { gap: 10 },
  sadv: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 60, gap: 48 },
  hero: { padding: 28, borderRadius: 24, backgroundColor: yellow, gap: 32, overflow: 'hidden' },
  art: { minHeight: 300, marginTop: 20, marginBottom: 30, justifyContent: 'center' },
  'art-main': { backgroundColor: white, padding: 14, borderRadius: 24, transform: [{ rotate: '2deg' }] },
  fc: { position: 'absolute', width: 118, borderRadius: 16, padding: 8, gap: 2, backgroundColor: white, elevation: 5,
    shadowColor: '#000', shadowOpacity: 0.16, shadowOffset: { width: 0, height: 12 }, shadowRadius: 16 },
  fc0: { left: -6, bottom: -18, transform: [{ rotate: '-6deg' }] },
  fc1: { right: -4, top: -26, transform: [{ rotate: '5deg' }] },
  fc2: { right: 22, bottom: -34, transform: [{ rotate: '-2deg' }] },
  bts: { gap: 10 }, hd: { gap: 14, marginBottom: 24 }, grid: { gap: 18 },
  pc: { ...bordered, borderColor: '#e7e7e4', borderRadius: 24, padding: 16 },
  ex: { backgroundColor: '#f4f4f1', borderRadius: 16, padding: 12, marginBottom: 16 },
  pr: { ...row, justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#e7e7e4', paddingTop: 14 },
  acts: { ...buttons, marginTop: 14 }, steps: { gap: 18 }, st: { padding: 26, backgroundColor: '#f4f4f1', borderRadius: 24, gap: 6 },
  cta: { padding: 28, borderRadius: 32, backgroundColor: '#0a0a0a', gap: 24 },
  pvw: { padding: 14, borderRadius: 20, backgroundColor: '#eceae4' },
  bar: { ...row, gap: 6, marginBottom: 10 }, two: { gap: 12 },
};
const type = (fontSize, color = ink, fontWeight = '400', extra = {}) => ({ fontSize, color, fontWeight, ...extra });
const label = (color = gray) => type(11, color, '700', { letterSpacing: 1.5, textTransform: 'uppercase' });
const title = (size, color = ink) => type(size, color, '700', { letterSpacing: -size * 0.035, lineHeight: Math.ceil(size * 1.1) });
const heroText = {
  h1: { ...title(44), lineHeight: 44, marginTop: 16, marginBottom: 14, letterSpacing: -2 }, p: type(15.5, gray),
};
const footerText = {
  b: title(21), p: type(14, '#2b2a22', '400', { marginTop: 4 }),
};
const strip = { em: label(), b: type(15, ink, '600'), small: type(13, gray) };
const muted = '#6a6a6a';
const typography = {
  base: { p: type(15, gray), h1: title(44), h2: title(30), h3: title(18), small: type(12.5, gray), b: type(15, ink, '600') },
  'ip-hero-in': heroText, 'hp-hero-in': heroText,
  'ip-hcard': { small: label('#a9a8a1'), b: type(20, yellow, '700'), p: type(15.5, '#cfcec7') },
  'ip-si': strip, 'hp-card': strip, 'ip-tip': strip,
  'ip-s': { h2: title(24), p: type(15, '#4f4e48', '400', { lineHeight: 26 }) },
  'ip-toc-h': { b: type(14, ink, '700'), small: type(12, gray) },
  'ip-card': { small: label('#2f8a4c'), b: type(16, ink, '600', { marginTop: 10, marginBottom: 6 }), p: type(13.5, gray) },
  'ip-note': { p: type(13.5, '#5c5a4e', '400', { marginTop: 4 }) }, 'ip-biz': { h3: type(14, ink, '700', { marginBottom: 10 }) },
  'ip-form-h': { small: label(yellow), h2: title(26, white), p: type(13, '#b9b8b1') },
  'ip-end': { small: label(yellow), b: type(24, white, '700', { marginTop: 6 }), p: type(13.5, '#b9b8b1') },
  'ip-final-in': footerText, 'hp-cta-in': footerText,
  'hp-find': { label: label('#cfcec7'), small: type(12.5, '#a9a8a1') },
  'hp-quick': { h2: title(20), p: type(13.5, gray) }, 'hp-still': { p: type(13.5, '#5c5a4e') },
  'hp-faq-h': { h2: { ...title(28), marginTop: 10 }, p: type(14, gray) },
  'hp-a': { p: type(15, '#3f3e39') },
  'hp-safe-in': { h2: { ...title(30, white), marginVertical: 14 }, p: type(15, '#b9b8b1') },
  hero: { h1: title(34, '#0a0a0a'), p: type(15, '#2a2a2a', '400', { marginTop: 18, marginBottom: 26 }) },
  fc: { b: type(12, ink, '700'), small: type(10.5, muted), i: type(13, ink, '700') },
  hd: { h2: title(26) }, pc: { h3: title(18), p: type(14, muted, '400', { marginTop: 6, marginBottom: 14 }) },
  pr: { b: type(22, ink, '700'), small: type(13, muted) }, st: { p: type(14.5, muted) },
  cta: { h2: title(26, white), p: type(15, '#bdbdbd', '400', { marginTop: 8 }) },
  box: { h3: { ...title(24), paddingRight: 42, marginBottom: 6 }, p: type(14.5, muted, '400', { marginBottom: 18 }) },
};

export function textStyle(scope, tag, ne) {
  const style = typography[scope]?.[tag] || typography.base[tag] || type(15);
  const height = Math.ceil(style.fontSize * (ne ? 1.55 : 1.5));
  return { lineHeight: height, ...style, ...(ne ? { letterSpacing: 0, lineHeight: Math.max(height, style.lineHeight || 0) } : {}) };
}
