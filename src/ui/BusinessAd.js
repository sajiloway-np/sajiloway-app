// All mobile business placements share WordPress's filtered creatives and links.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { TapFeedback } from '../haptics';
import { rotationMs } from '../businessAds';
import { follow } from '../links';
import { useNavigation } from '../navigator';
import { C, shadow } from '../theme';
import { BannerCard } from './index';
import Pressable from './Pressable';

export function openBusinessAd(navigation, item) {
  const link = item?.link;
  // Paid destinations already use WordPress's click-counting redirect. Never
  // prefetch that URL or count it again. Advertiser sites can refuse framing.
  const tracked = item?.type === 'banner' && /\/banners\/\d+\/click(?:[/?&#]|$)/i.test(String(link).replace(/%2f/gi, '/'));
  if (/^https?:\/\//i.test(link) && (item.newTab || tracked)) {
    const external = () => Linking.openURL(link).catch(() => follow(navigation, link, item.app));
    if (item.newTab || Platform.OS === 'web') return external();
    // Plain WordPress permalinks use /?rest_route=... which the page router
    // otherwise interprets as Home. Hand the original URL to the system sheet.
    return WebBrowser.openBrowserAsync(link, { toolbarColor: C.bg, controlsColor: C.k, dismissButtonStyle: 'close' }).catch(external);
  }
  if (link !== '#') return follow(navigation, link, item?.app);
}

/** @satisfies {Pick<React.CSSProperties, 'scrollSnapType' | 'overscrollBehaviorX'>} */
const webSlides = { scrollSnapType: 'x mandatory', overscrollBehaviorX: 'contain' };
/** @satisfies {Pick<React.CSSProperties, 'scrollSnapAlign' | 'scrollSnapStop'>} */
const webSlide = { scrollSnapAlign: 'start', scrollSnapStop: 'always' };

function Carousel({ placement, width, ratio, active, onOpen, home }) {
  const feedback = React.useContext(TapFeedback);
  const manual = useRef(false);
  const { items, fx } = placement;
  const count = items.length;
  const ms = rotationMs(placement);
  const ref = useRef(null);
  const index = useRef(0);
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);
  const [reduce, setReduce] = useState(true);
  const [opacity] = useState(() => new Animated.Value(1));
  const step = width + 8;
  useEffect(() => {
    let live = true;
    const update = value => { if (live) setReduce(value); };
    AccessibilityInfo.isReduceMotionEnabled().then(update).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    return () => { live = false; subscription?.remove(); };
  }, []);
  const move = useCallback((k, animate = true) => {
    const next = Math.min(count - 1, Math.max(0, k));
    manual.current = false;
    index.current = next;
    setI(next);
    const fade = animate && !reduce && fx === 'fade';
    ref.current?.scrollTo({ x: next * step, animated: animate && !reduce && !fade });
    if (fade) {
      opacity.setValue(0);
      Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: Platform.OS !== 'web', isInteraction: false }).start();
    }
  }, [count, fx, opacity, reduce, step]);
  useEffect(() => { move(index.current, false); }, [move]);
  useEffect(() => {
    if (!active || !ms || held || reduce) return;
    const timer = setInterval(() => {
      if (AppState.currentState === 'background' || (typeof document !== 'undefined' && document.hidden)) return;
      move((index.current + 1) % count);
    }, ms);
    return () => clearInterval(timer);
  }, [active, count, held, i, move, ms, reduce]);
  const sync = e => {
    const next = Math.max(0, Math.min(count - 1, Math.round(e.nativeEvent.contentOffset.x / step)));
    if (next !== index.current) {
      if (manual.current) feedback?.();
      index.current = next;
      setI(next);
    }
  };
  const hold = () => { manual.current = true; setHeld(true); };
  const release = () => setHeld(false);
  return (
    <>
      <Animated.View style={{ opacity }}>
        <ScrollView
          ref={ref}
          horizontal
          directionalLockEnabled
          decelerationRate="fast"
          snapToInterval={step}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          onTouchStart={hold} onTouchEnd={release} onTouchCancel={release}
          onScrollBeginDrag={hold} onScrollEndDrag={release}
          onMomentumScrollEnd={sync} onScroll={sync} scrollEventThrottle={32}
          style={{ borderRadius: 20, ...(Platform.OS === 'web' && webSlides) }}
        >
          {items.map((it, k) => (
            <BannerCard key={k} item={it} ratio={ratio} home={home} contentWidth={home ? width : undefined} onPress={() => onOpen(it)}
              style={{ width, flexShrink: 0, ...(Platform.OS === 'web' && webSlide) }} />
          ))}
        </ScrollView>
      </Animated.View>
      <View style={s.dots}>
        {items.map((_, k) => (
          <Pressable key={k} accessibilityRole="button" accessibilityLabel={String(k + 1) + ' / ' + count}
            accessibilityState={{ selected: k === i }} hitSlop={4} onPress={() => { if (i !== k) feedback?.(); move(k); }}
            style={[s.dot, { backgroundColor: k === i ? C.k : C.line2 }, k === i && { width: 36 }]} />
        ))}
      </View>
    </>
  );
}

export default function BusinessAd({ name, placement, active, width, onOpen = undefined }) {
  const nav = useNavigation();
  if (!placement?.items?.length) return null;
  const home = name === 'home_slides';
  const square = name.endsWith('_square');
  const ratio = home ? 16 / 9 : square ? 1 : 16 / 10;
  const open = onOpen || (item => openBusinessAd(nav, item));
  const item = placement.items[0];
  return (
    <View testID={'business-' + name} style={home ? [s.home, { backgroundColor: C.card }, shadow()]
      : name === 'listings_banner' ? s.list : s.inline}>
      {placement.items.length > 1
        ? <Carousel placement={placement} width={width} ratio={ratio} active={active} onOpen={open} home={home} />
        : <BannerCard item={item} ratio={ratio} contentWidth={width} home={home} onPress={() => open(item)} />}
    </View>
  );
}

const s = StyleSheet.create({
  home: { marginTop: 24, marginHorizontal: 18, padding: 8, paddingBottom: 12, borderRadius: 28 },
  list: { marginHorizontal: 18, marginBottom: 12 },
  inline: { marginTop: 18 },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 12 },
  dot: { width: 24, height: 4, maxWidth: '8%', borderRadius: 4 },
});
