// Live listings: a big card in the middle; the cards before and after peek out on both sides,
// slightly turned (3D). Swipe them; they also move on by themselves.
// Card look: the photo fills the card, a heart at the top right, the place and the title at the bottom,
// the price, and a glass "View" bar with a white round arrow. Used on the home page and the login screen.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { C, shadow } from '../theme';
import { getLang, t } from '../i18n';
import { useApp } from '../state';
import { AdPhoto, Glass, GoArrow, Icon, LOGO, Skel, T } from './index';

const ND = Platform.OS !== 'web';

/** ads, loading, width (space available), onOpen(ad), onSave(id); compact: smaller (login screen), no heart. */
export default function LiveStack({ ads, loading, width, onOpen, onSave, compact }) {
  const app = useApp();
  const n = ads.length;
  const cw = compact ? Math.min(width * 0.52, 220) : Math.min(width * 0.80, 360);
  const ch = cw * (compact ? 1.18 : 1.43);
  const pos = useRef(new Animated.Value(0)).current;
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);
  const dragging = useRef(false);
  const goTo = useCallback(
    (v) => {
      idxRef.current = v;
      setIdx(v);
      Animated.spring(pos, { toValue: v, useNativeDriver: ND, speed: 13, bounciness: 3 }).start();
    },
    [pos]
  );
  const idsKey = ads.map((a) => a.id).join(',');
  useEffect(() => {
    idxRef.current = 0;
    setIdx(0);
    pos.setValue(0);
  }, [idsKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (n < 2) return;
    const id = setInterval(() => !dragging.current && goTo(idxRef.current + 1), 5000);
    return () => clearInterval(id);
  }, [n, goTo]);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (e, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => (dragging.current = true),
        onPanResponderMove: (e, g) => pos.setValue(idxRef.current - g.dx / cw),
        onPanResponderRelease: (e, g) => {
          dragging.current = false;
          goTo(idxRef.current + (g.dx < -40 || g.vx < -0.4 ? 1 : g.dx > 40 || g.vx > 0.4 ? -1 : 0));
        },
        onPanResponderTerminate: () => {
          dragging.current = false;
          goTo(idxRef.current);
        },
      }),
    [goTo, cw, pos]
  );
  if (!n && loading) return <View style={{ height: ch + 20, alignItems: 'center' }}><Skel w={cw} h={ch} r={30} /></View>;
  if (!n) {
    if (compact) return <View style={{ height: 12 }} />;
    return <View style={[s.empty, { borderColor: C.line, backgroundColor: C.card }]}><T size={14} color={C.g} center>{t('No ads found')}</T></View>;
  }
  const peek = (width - cw) / 2 - (compact ? 4 : 8); // how far the side cards stick out
  const vs = n === 1 ? [idx] : [idx - 1, idx, idx + 1, idx + 2, idx - 2];
  const big = !compact;
  return (
    <View style={{ height: ch + 20, alignItems: 'center', justifyContent: 'center', ...(Platform.OS === 'web' ? {touchAction:'pan-y'} : {}) }} {...pan.panHandlers}>
      {vs
        .slice()
        .sort((a, b) => Math.abs(b - idx) - Math.abs(a - idx))
        .map((v) => {
          const ad = ads[((v % n) + n) % n];
          const r = [v - 2, v - 1, v, v + 1, v + 2];
          const side = compact ? peek + 18 : (width - cw * 0.86) / 2 - 17;
          const tx = pos.interpolate({ inputRange: r, outputRange: [peek * 2, side, 0, -side, -peek * 2], extrapolate: 'clamp' });
          const sc = pos.interpolate({ inputRange: r, outputRange: big ? [0.78,0.86,1,0.86,0.78] : [0.82, 0.9, 1, 0.9, 0.82], extrapolate: 'clamp' });
          const ry = pos.interpolate({ inputRange: r, outputRange: big ? ['6deg','3deg','0deg','-3deg','-6deg'] : ['-30deg', '-20deg', '0deg', '20deg', '30deg'], extrapolate: 'clamp' });
          const op = pos.interpolate({ inputRange: r, outputRange: [0, 0.95, 1, 0.95, 0], extrapolate: 'clamp' });
          const front = v === idx;
          const saved = big && app.isSaved ? app.isSaved(ad.id) : false;
          const meta = [ad.pu ? ad.pu.replace(/^\/\s*/, '') : '', ad.cn, ad.w].filter(Boolean).join(' · ');
          return (
            <Animated.View key={v} pointerEvents={front ? "auto" : "none"} style={[s.card, { width: cw, height: ch, borderRadius: big ? 26 : 28, opacity: op, transform: [{ perspective: 900 }, { translateX: tx }, big ? { rotate: ry } : { rotateY: ry }, { scale: sc }] }, shadow()]}>
              <Pressable disabled={!front} onPress={() => onOpen && onOpen(ad)} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={ad.t}>
                {ad.img ? (
                  <AdPhoto uri={ad.img} rk={'live' + ad.id} style={StyleSheet.absoluteFill} />
                ) : (
                  // No photo: the logo sits in the upper part, so it never runs into the title.
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: '#fff3b0', alignItems: 'center', paddingTop: ch * 0.14 }]}>
                    <Image source={LOGO} style={{ width: cw * 0.34, height: cw * 0.34 }} contentFit="contain" />
                  </View>
                )}
                {big && onSave ? (
                  <Pressable onPress={() => onSave(ad.id)} disabled={!front} hitSlop={8} style={({ pressed }) => [s.heart, shadow(), pressed && { transform: [{ scale: 0.9 }] }]} accessibilityRole="button" accessibilityLabel={t('Save')}>
                    <Icon name="heart" size={20} color={saved ? C.red : '#141414'} fill={saved} width={2} />
                  </Pressable>
                ) : null}
                <View style={[s.foot, compact && { left: 8, right: 8, bottom: 8 }]}>
                  {/* the details in a rounded glass box (a light dark shade, no shade over the photo) */}
                  <Glass intensity={30} tint="dark" style={[s.box, compact && { padding: 8, borderRadius: 16 }]}>
                    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(20,20,20,.36)' }]} />
                    <View style={[s.where, compact && { height: 17, paddingHorizontal: 6, gap: 3 }]}>
                      <Icon name="pin" size={big ? 11 : 9} color="#141414" width={2} />
                      <T w="s" size={big ? 11 : 9} color="#141414" lines={1} style={{ flexShrink: 1 }}>{ad.l || 'Nepal'}</T>
                    </View>
                    <T w="b" size={big ? 16 : 11.5} color="#fff" lines={1} style={[s.title, compact && { marginTop: 4 }, { letterSpacing: getLang() === 'ne' ? 0 : big ? -0.3 : -0.1 }]}>{ad.t}</T>
                    <View style={[s.row, compact && { marginTop: 1 }]}>
                      <T w="b" size={big ? 13 : 10.5} color="#fff" lines={1}>{ad.pf || ad.p}</T>
                      {big && meta ? <T size={11} color="rgba(255,255,255,.8)" lines={1} style={{ flex: 1 }}>{meta}</T> : null}
                    </View>
                  </Glass>
                  {big ? (
                    <Pressable onPress={() => onOpen && onOpen(ad)} disabled={!front} style={({ pressed }) => [s.view, pressed && { transform: [{ scale: 0.96 }] }]} accessibilityRole="button" accessibilityLabel={t('View')}>
                      {({ pressed }) => (
                        <>
                          <View style={s.go}>
                            <GoArrow pressed={pressed} size={15} color="#ffffff" />
                          </View>
                          <T w="s" size={12.5} color="#141414" style={{ marginTop: 5 }}>{t('View')}</T>
                        </>
                      )}
                    </Pressable>
                  ) : null}
                </View>
              </Pressable>
            </Animated.View>
          );
        })}
    </View>
  );
}

const s = StyleSheet.create({
  card: { position: 'absolute', overflow: 'hidden', backgroundColor: '#222' },
  empty: { marginHorizontal: 18, padding: 22, borderRadius: 22, borderWidth: 1 },
  heart: { position: 'absolute', top: 14, right: 14, width: 44, height: 44, borderRadius: 22, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
  foot: { position: 'absolute', left: 10, right: 10, bottom: 10, flexDirection: 'row', alignItems: 'stretch', gap: 8 },
  box: { flex: 1, borderRadius: 22, padding: 11, overflow: 'hidden', backgroundColor: 'rgba(20,20,20,.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)' },
  where: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, height: 21, paddingHorizontal: 8, borderRadius: 11, backgroundColor: '#ffdd00', maxWidth: '100%' },
  title: { marginTop: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  view: { width: 72, borderRadius: 22, backgroundColor: '#ffdd00', alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  go: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#141414', alignItems: 'center', justifyContent: 'center' },
});
