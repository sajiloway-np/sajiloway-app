// The website's category tiles (home page "Explore SajiloWay"), same colours and order:
// two large tiles (soft yellow, grey), then black, grey, grey and the yellow "All Categories".
// Which categories: the ones ticked "Show on home page" on the website (first 5); until the website sends that
// mark, the first 5 main categories in the website's order.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Pressable from './Pressable';
import { C, getScheme, shadow } from '../theme';
import { getLang, t } from '../i18n';
import { GoArrow, Icon, T } from './index';

function look(k) {
  const dark = getScheme() === 'dark';
  switch (k) {
    case 'a1': return { bg: dark ? '#2d2810' : '#fff5b3', ink: C.k, box: dark ? '#3d3615' : '#ffffff', ic: C.k, go: 'rgba(0,0,0,.07)', rings: dark ? 'rgba(255,221,0,.06)' : 'rgba(0,0,0,.035)' };
    case 'a2': return { bg: C.card, ink: C.k, box: dark ? '#2a2a27' : '#fff5b3', ic: C.k, go: dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.06)', rings: dark ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.03)', border: C.line };
    case 'a3': return { bg: '#0a0a0a', ink: '#ffffff', box: '#ffdd00', ic: '#141414', go: 'rgba(255,255,255,.14)', border: dark ? '#2a2a27' : null };
    case 'a5': return { bg: '#ffdd00', ink: '#141414', box: '#0a0a0a', ic: '#ffdd00', go: 'rgba(0,0,0,.08)' };
    default: return { bg: C.card, ink: C.k, box: dark ? '#2a2a27' : '#fff5b3', ic: C.k, go: dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.06)', border: C.line };
  }
}

export function Tile({ k, icon, name, desc, onPress, width, height, lg }) {
  const L = look(k);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={name} style={({ pressed }) => [s.tile, { width, height, backgroundColor: L.bg }, L.border && { borderWidth: 1, borderColor: L.border }, shadow(), pressed && { transform: [{ scale: 0.98 }] }]}>
      {({ pressed }) => (
        <>
      {lg ? <View style={[s.rings, { borderColor: L.rings }]} /> : null}
      <View style={[s.box, { backgroundColor: L.box }]}>
        <Icon name={icon || 'grid'} size={22} color={L.ic} width={1.7} />
      </View>
      <View style={[s.go, { backgroundColor: L.go }]}>
        <GoArrow pressed={pressed} size={15} color={L.ink} />
      </View>
      <View style={{ marginTop: 'auto' }}>
        <T w="b" size={lg ? 17 : 15} color={L.ink} lines={2} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.3 }}>
          {name}
        </T>
        {desc ? (
          <T size={12} color={L.ink} lines={2} style={{ opacity: 0.68, marginTop: 3 }}>
            {desc}
          </T>
        ) : null}
      </View>
        </>
      )}
    </Pressable>
  );
}

/** cats: the 5 home categories; onCat(id); onAll() */
export default function CategoryTiles({ cats, width, onCat, onAll }) {
  const gap = 10;
  const half = (width - gap) / 2;
  const cls = ['a1', 'a2', 'a3', 'a4', 'a4'];
  const tiles = cats.slice(0, 5).map((c, i) => ({ k: cls[i], lg: i < 2, icon: c.icon, name: c.name, desc: c.desc || (c.count ? t('%s ads', c.count) : ''), go: () => onCat(c) }));
  tiles.push({ k: 'a5', icon: 'grid', name: t('All Categories'), desc: t('Browse every marketplace category'), go: onAll });
  const rows = [];
  for (let i = 0; i < tiles.length; i += 2) rows.push(tiles.slice(i, i + 2));
  return (
    <View style={{ gap }}>
      {rows.map((r, ri) => (
        <View key={ri} style={{ flexDirection: 'row', gap }}>
          {r.map((x, xi) => (
            <Tile key={xi} k={x.k} lg={x.lg} icon={x.icon} name={x.name} desc={x.desc} onPress={x.go} width={r.length === 1 ? width : half} height={x.lg ? 188 : 158} />
          ))}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  tile: { borderRadius: 24, padding: 16, overflow: 'hidden' },
  rings: { position: 'absolute', right: -70, top: -70, width: 190, height: 190, borderRadius: 95, borderWidth: 30 },
  box: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  go: { position: 'absolute', top: 16, right: 16, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
