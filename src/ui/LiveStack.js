// Home's live listings. The native scroller owns touch and momentum. Only
// the centre card and two neighbours on either side need photos or blur.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import Pressable from './Pressable';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { C, shadow } from '../theme';
import { getLang, t } from '../i18n';
import { useApp } from '../state';
import { Glass, GoArrow, Icon, LOGO, Skel, T } from './index';

const WEB = Platform.OS === 'web';
/** @type {import('react-native').ViewStyle & Pick<React.CSSProperties, 'scrollSnapType' | 'overscrollBehaviorX'>} */
const webDeck = { scrollSnapType: 'x mandatory', overscrollBehaviorX: 'contain' };
/** @type {import('react-native').ViewStyle & Pick<React.CSSProperties, 'scrollSnapAlign' | 'scrollSnapStop'>} */
const webPage = { scrollSnapAlign: 'start', scrollSnapStop: 'always' };

export default function LiveStack({ ads, loading, width, onOpen, onSave, compact = false, active = true }) {
  const cw = compact ? Math.min(width * 0.52, 220) : Math.min(width * 0.80, 360);
  const ch = cw * (compact ? 1.18 : 1.43);
  if (!ads.length && loading) return <View style={{ height: ch + 20, alignItems: 'center' }}><Skel w={cw} h={ch} r={30} /></View>;
  if (!ads.length) {
    if (compact) return <View style={{ height: 12 }} />;
    return <View style={[s.empty, { borderColor: C.line, backgroundColor: C.card }]}><T size={14} color={C.g} center>{t('No ads found')}</T></View>;
  }
  // Reset pagination on a different feed, never on a save or a background update to the same ads.
  return <Deck key={width + ':' + ads.map(a => a.id).join(',')} {...{ ads, width, cw, ch, onOpen, onSave, compact, active }} />;
}

function Deck({ ads, width, cw, ch, onOpen, onSave, compact, active }) {
  const app = useApp();
  const n = ads.length;
  // Repeated snap points let the user swipe either way from the first ad.
  // A cycle has at least five positions so the five rendered keys stay distinct.
  const cycle = n === 1 ? 0 : n * Math.ceil(5 / n);
  const pages = cycle ? cycle * 3 : 1;
  // A thumb stroke should advance an ad without crossing the entire screen.
  const step = cycle ? Math.round(Math.min(width * 0.6, 260)) : width;
  const pager = useRef(null);
  const [pos] = useState(() => new Animated.Value(cycle * step));
  const [idx, setIdx] = useState(cycle);
  const index = useRef(cycle);
  const touching = useRef(false);
  const last = useRef(0);
  const mouse = useRef(null);
  const start = useMemo(() => ({ x: cycle * step, y: 0 }), [cycle, step]);
  useLayoutEffect(() => {
    if (WEB) pager.current?.scrollTo({ ...start, animated: false });
  }, [start]);

  const select = useCallback(page => {
    if (page !== index.current) {
      index.current = page;
      setIdx(page);
    }
  }, []);
  const settle = useCallback(x => {
    const page = Math.round(x / step);
    if (!cycle || touching.current || (page > 2 && page < pages - 3)) return;
    // Move to the identical spot in the middle cycle only once paging has stopped.
    const middle = cycle + (page % cycle);
    select(middle);
    pos.setValue(middle * step);
    pager.current?.scrollTo({ x: middle * step, animated: false });
  }, [cycle, pages, pos, select, step]);

  useEffect(() => {
    const listener = pos.addListener(({ value: x }) => {
      last.current = Date.now();
      const page = Math.round(x / step);
      select(page);
      // React Native Web sends a final scroll tick instead of a momentum-end event.
      if (WEB && Math.abs(x - page * step) < 1) settle(x);
    });
    return () => pos.removeListener(listener);
  }, [pos, select, settle, step]);
  const onScroll = useMemo(() => Animated.event(
    [{ nativeEvent: { contentOffset: { x: pos } } }],
    { useNativeDriver: !WEB }
  ), [pos]);

  useEffect(() => {
    if (!active || !cycle) return;
    last.current = Date.now();
    const id = setInterval(() => {
      if (touching.current || Date.now() - last.current < 5000) return;
      last.current = Date.now();
      pager.current?.scrollTo({ x: (index.current + 1) * step, animated: true });
    }, 500);
    return () => clearInterval(id);
  }, [active, cycle, step]);

  const hold = () => { touching.current = true; };
  const release = () => { touching.current = false; last.current = Date.now(); };
  // Desktop browsers don't drag a scroll area with a mouse. Leave touch and
  // trackpad input to the browser's own horizontal scroll snapping.
  const mouseProps = WEB && cycle ? {
    onPointerDown(e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      e.preventDefault();
      hold();
      mouse.current = { x: e.clientX, left: e.currentTarget.scrollLeft };
    },
    onPointerMove(e) {
      const drag = mouse.current;
      if (!drag || !e.buttons) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      drag.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.scrollSnapType = 'none';
      e.currentTarget.scrollLeft = drag.left - dx;
    },
    onPointerUp(e) {
      const drag = mouse.current;
      mouse.current = null;
      if (!drag) return;
      release();
      if (!drag.moved) return;
      const dx = drag.x - e.clientX;
      const direction = Math.abs(dx) > 36 ? Math.sign(dx) : 0;
      e.currentTarget.style.scrollSnapType = 'x mandatory';
      pager.current?.scrollTo({ x: drag.left + direction * step, animated: true });
    },
    onPointerCancel(e) {
      if (!mouse.current) return;
      mouse.current = null;
      e.currentTarget.style.scrollSnapType = 'x mandatory';
      release();
    },
  } : {};

  const big = !compact;
  const side = compact ? (width - cw) / 2 + 14 : (width - cw * 0.86) / 2 - 17;
  const vs = cycle ? [idx - 2, idx - 1, idx, idx + 1, idx + 2] : [0];
  return (
    <Animated.ScrollView ref={pager} testID="live-deck" horizontal
      snapToInterval={step} decelerationRate="fast" disableIntervalMomentum
      contentContainerStyle={{ height: ch + 20, paddingRight: width - step }}
      directionalLockEnabled nestedScrollEnabled bounces={false} removeClippedSubviews={false}
      showsHorizontalScrollIndicator={false} scrollsToTop={false} contentOffset={start}
      style={[{ width, height: ch + 20, flexGrow: 0 }, WEB && webDeck]}
      scrollEventThrottle={16} onScroll={onScroll} onMomentumScrollEnd={e => settle(e.nativeEvent.contentOffset.x)}
      onTouchStart={hold} onTouchEnd={release} onTouchCancel={release}
      onScrollBeginDrag={hold} onScrollEndDrag={release}
      {...mouseProps}>
      {Array.from({ length: pages }, (_, p) => (
        <View key={'page' + p} style={[{ width: step }, WEB && webPage]} />
      ))}
      {vs.map(v => {
        const ad = ads[((v % n) + n) % n];
        const r = [v - 2, v - 1, v, v + 1, v + 2].map(p => p * step);
        // Counter the scroll offset at rest to stack the cards. Fan them out
        // during the drag so they pass each other as the front card changes.
        const half = step * 0.5 - cw * 0.46;
        const tx = pos.interpolate({
          inputRange: [v - 2, v - 1, v - 0.5, v, v + 0.5, v + 1, v + 2].map(p => p * step),
          outputRange: [-2 * step + side, -step + side, -half, 0, half, step - side, 2 * step - side],
          extrapolate: 'clamp',
        });
        const sc = pos.interpolate({ inputRange: r, outputRange: big ? [0.78,0.86,1,0.86,0.78] : [0.82, 0.9, 1, 0.9, 0.82], extrapolate: 'clamp' });
        const ry = pos.interpolate({ inputRange: r, outputRange: big ? ['6deg','3deg','0deg','-3deg','-6deg'] : ['-30deg', '-20deg', '0deg', '20deg', '30deg'], extrapolate: 'clamp' });
        const op = pos.interpolate({ inputRange: r, outputRange: [0, 0.95, 1, 0.95, 0], extrapolate: 'clamp' });
        const front = v === idx;
        const saved = big && app.isSaved ? app.isSaved(ad.id) : false;
        const meta = [ad.pu ? ad.pu.replace(/^\/\s*/, '') : '', ad.cn, ad.w].filter(Boolean).join(' · ');
        return (
          <Animated.View key={cycle ? ((v % cycle) + cycle) % cycle : 0}
            pointerEvents={front ? 'auto' : 'none'} accessibilityElementsHidden={!front}
            importantForAccessibility={front ? 'auto' : 'no-hide-descendants'}
            testID={front ? 'live-front' : undefined}
            style={[s.card, {
              top: 10, left: v * step + (width - cw) / 2, zIndex: 3 - Math.abs(v - idx),
              width: cw, height: ch, borderRadius: big ? 26 : 28, opacity: op,
              transform: [{ perspective: 900 }, { translateX: tx }, big ? { rotate: ry } : { rotateY: ry }, { scale: sc }],
            }, shadow()]}>
            <Pressable disabled={!front} onPress={() => onOpen && onOpen(ad)} style={{ flex: 1, borderRadius: big ? 26 : 28 }} accessibilityRole="button" accessibilityLabel={ad.t}>
              {ad.img ? (
                <Image source={{ uri: ad.img }} contentFit="cover" style={StyleSheet.absoluteFill}
                  recyclingKey={'live' + ad.id} blurRadius={!front && Platform.OS === 'android' ? 3 : 0} />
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
                <Glass solid={!front} intensity={30} tint="dark" style={[s.box, compact && { padding: 8, borderRadius: 16 }]}>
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
            {!front && Platform.OS !== 'android' ? (
              <BlurView style={StyleSheet.absoluteFill} intensity={12} pointerEvents="none" />
            ) : null}
          </Animated.View>
        );
      })}
    </Animated.ScrollView>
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
