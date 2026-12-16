// Live listings: a big card in the middle; the cards before and after peek out on both sides,
// slightly turned (3D). Swipe them; they also move on by themselves.
// Card look: the photo fills the card, a heart at the top right, the place and the title at the bottom,
// the price, and a glass "View" bar with a white round arrow. Used on the home page and the login screen.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { C, shadow } from '../theme';
import { getLang, t } from '../i18n';
import { useApp } from '../state';
import { AdPhoto, Glass, Icon, LOGO, Skel, T } from './index';

const ND = Platform.OS !== 'web';

/** ads, loading, width (space available), onOpen(ad), onSave(id); compact: smaller (login screen), no heart. */
export default function LiveStack({ ads, loading, width, onOpen, onSave, compact }) {
  const app = useApp();
  const n = ads.length;
  const cw = compact ? Math.min(width * 0.52, 220) : Math.min(width * 0.74, 330);
  const ch = cw * (compact ? 1.18 : 1.24);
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
  useEffect(() => {
    idxRef.current = 0;
    setIdx(0);
    pos.setValue(0);
  }, [ads]); // eslint-disable-line react-hooks/exhaustive-deps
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
  const vs = [idx - 1, idx, idx + 1, idx + 2, idx - 2];
  const big = !compact;
  return (
    <View style={{ height: ch + 20, alignItems: 'center', justifyContent: 'center' }} {...pan.panHandlers}>
      {vs
        .slice()
        .sort((a, b) => Math.abs(b - idx) - Math.abs(a - idx))
        .map((v) => {
          const ad = ads[((v % n) + n) % n];
          const r = [v - 2, v - 1, v, v + 1, v + 2];
          const tx = pos.interpolate({ inputRange: r, outputRange: [peek * 2, peek + 18, 0, -(peek + 18), -peek * 2], extrapolate: 'clamp' });
          const sc = pos.interpolate({ inputRange: r, outputRange: [0.82, 0.9, 1, 0.9, 0.82], extrapolate: 'clamp' });
          const ry = pos.interpolate({ inputRange: r, outputRange: ['-30deg', '-20deg', '0deg', '20deg', '30deg'], extrapolate: 'clamp' });
          const op = pos.interpolate({ inputRange: r, outputRange: [0, 0.95, 1, 0.95, 0], extrapolate: 'clamp' });
          const front = v === idx;
          const saved = big && app.isSaved ? app.isSaved(ad.id) : false;
          const meta = [ad.pu ? ad.pu.replace(/^\/\s*/, '') : '', ad.cn, ad.w].filter(Boolean).join(' · ');
          return (
            <Animated.View key={v} style={[s.card, { width: cw, height: ch, borderRadius: big ? 34 : 28, opacity: op, transform: [{ perspective: 900 }, { translateX: tx }, { rotateY: ry }, { scale: sc }] }, shadow()]}>
              <Pressable disabled={!front} onPress={() => onOpen && onOpen(ad)} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={ad.t}>
                {ad.img ? (
                  <AdPhoto uri={ad.img} rk={'live' + ad.id} style={StyleSheet.absoluteFill} />
                ) : (
                  // No photo: the logo sits in the upper part, so it never runs into the title.
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: '#fff3b0', alignItems: 'center', paddingTop: ch * 0.14 }]}>
                    <Image source={LOGO} style={{ width: cw * 0.34, height: cw * 0.34 }} contentFit="contain" />
                  </View>
                )}
                <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,.5)', 'rgba(0,0,0,.9)']} locations={[0.26, 0.5, 0.86]} style={StyleSheet.absoluteFill} />
                {big && onSave ? (
                  <Pressable onPress={() => onSave(ad.id)} hitSlop={8} style={s.heartWrap} accessibilityRole="button" accessibilityLabel={t('Save')}>
                    <Glass style={s.heart} intensity={30}>
                      <Icon name="heart" size={19} color={saved ? C.red : '#ffffff'} fill={saved} width={1.9} />
                    </Glass>
                  </Pressable>
                ) : null}
                <View style={[s.foot, compact && { left: 12, right: 12, bottom: 12 }]}>
                  <View style={s.where}>
                    <Icon name="pin" size={big ? 13 : 11} color="rgba(255,255,255,.9)" />
                    <T w="m" size={big ? 13 : 11} color="rgba(255,255,255,.9)" lines={1} style={{ flexShrink: 1 }}>{ad.l || 'Nepal'}</T>
                  </View>
                  <T w="b" size={big ? 23 : 15} color="#fff" lines={2} style={[s.title, { letterSpacing: getLang() === 'ne' ? 0 : big ? -0.6 : -0.3 }]}>{ad.t}</T>
                  <View style={s.row}>
                    <View style={[s.price, !big && { height: 24, paddingHorizontal: 9 }]}>
                      <T w="b" size={big ? 14 : 11.5} color="#fff" lines={1}>{ad.pf || ad.p}</T>
                    </View>
                    {big && meta ? <T size={12.5} color="rgba(255,255,255,.75)" lines={1} style={{ flex: 1 }}>{meta}</T> : null}
                  </View>
                  {big ? (
                    <Glass style={s.bar} intensity={34}>
                      <View style={StyleSheet.absoluteFill} pointerEvents="none">
                        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(20,20,20,.35)' }]} />
                      </View>
                      <T w="s" size={15} color="#fff" style={{ flex: 1, textAlign: 'center', marginLeft: 46 }}>{t('View')}</T>
                      <View style={s.go}>
                        <Icon name="arrow" size={18} color="#141414" width={2.1} />
                      </View>
                    </Glass>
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
  heartWrap: { position: 'absolute', top: 14, right: 14 },
  heart: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)' },
  foot: { position: 'absolute', left: 14, right: 14, bottom: 14 },
  where: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 4 },
  title: { marginTop: 3, marginLeft: 4, textShadowColor: 'rgba(0,0,0,.35)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, marginLeft: 2 },
  price: { height: 30, paddingHorizontal: 12, borderRadius: 15, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,.55)' },
  bar: { marginTop: 12, height: 58, borderRadius: 29, flexDirection: 'row', alignItems: 'center', paddingRight: 6, overflow: 'hidden' },
  go: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
});
