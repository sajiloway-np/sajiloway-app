// WordPress App → Home banner. A missing or disabled placement takes no space.
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Platform, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { TapFeedback, useTapAction } from '../haptics';
import { follow } from '../links';
import { t } from '../i18n';
import { C } from '../theme';
import { T } from './index';
import Pressable from './Pressable';

const native = Platform.OS !== 'web';
const clamp = (n, max) => Math.max(0, Math.min(n, max));
export function heroSlides(hero) {
  const items = Array.isArray(hero?.slides) ? hero.slides : [hero];
  return items.filter(item => /^https?:\/\//i.test(item?.image)).slice(0, 5);
}

function Slide({ item, index, width, top, offset, current, reduced, diagonal, navigation, onError }) {
  const light = item.text_color !== 'dark';
  const ink = light ? '#ffffff' : C.yInk;
  const next = /^https:\/\//i.test(item.link);
  const press = useTapAction(next ? () => follow(navigation, item.link, undefined) : undefined);
  const [phase] = useState(() => new Animated.Value(1));
  const motion = !reduced && item.animation !== 'none';
  useEffect(() => {
    if (!motion || !current) {
      phase.setValue(1);
      return;
    }
    phase.setValue(0);
    const intro = Animated.timing(phase, {
      toValue: 1, duration: 630, easing: Easing.out(Easing.cubic), isInteraction: false, useNativeDriver: native,
    });
    intro.start();
    return () => intro.stop();
  }, [current, motion, item.animation, phase]);

  // The sloped edge moves with the native pager. Counter-rotate the photo
  // inside that clipping frame so the artwork stays level during the wipe.
  const bleed = Math.max(35, width * 0.075);
  const shift = React.useMemo(() => offset.interpolate({
    inputRange: [(index - 1) * width, index * width, (index + 1) * width],
    outputRange: [2 * bleed - 1, 0, 1 - 2 * bleed], extrapolate: 'clamp',
  }), [offset, width, index, bleed]);
  const parallax = React.useMemo(() => Animated.multiply(shift, -0.46), [shift]);
  const intro = (start, end, delay = 0) => phase.interpolate({
    inputRange: [delay, 1], outputRange: [start, end], extrapolate: 'clamp',
  });
  const copy = delay => ({
    opacity: intro(0.55, 1, delay),
    transform: item.animation === 'slide' ? [{ translateX: intro(-25, 0, delay) }]
      : item.animation === 'zoom' ? [{ scale: intro(0.91, 1, delay) }]
        : [{ translateY: intro(21, 0, delay) }],
  });
  const titleSize = Math.min(42, Math.max(23, width * (item.title?.length > 25 ? 0.068 : 0.083)));
  const label = [item.title, item.subtitle, next && item.button].filter(Boolean).join(', ');
  const slant = !reduced && diagonal;
  const hasCopy = item.title || item.subtitle;
  return <View style={{ width }} accessibilityElementsHidden={!current}
    importantForAccessibility={current ? 'auto' : 'no-hide-descendants'}>
    <Animated.View pointerEvents="none" style={[styles.art, {
      left: -bleed, right: -bleed, top: -bleed, bottom: -bleed,
      transform: [{ translateX: shift }, { rotate: slant ? '5deg' : '0deg' }],
    }]}>
      <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: slant ? '-5deg' : '0deg' }] }]}>
        <Animated.View style={{ position: 'absolute', left: -bleed, right: -bleed, top: bleed, bottom: bleed,
          transform: [{ translateX: parallax },
            { scale: item.animation === 'zoom' ? intro(1.13, 1) : 1 }] }}>
          <Image source={{ uri: item.image }} contentFit="cover" style={StyleSheet.absoluteFill}
            onError={() => onError(item.image)} accessible={false} />
          {!!hasCopy && <LinearGradient
            colors={light ? ['#080808a6', '#08080878', '#08080800'] : ['#ffffffd6', '#ffffffa6', '#ffffff00']}
            locations={[0, 0.39, 0.81]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill} />}
        </Animated.View>
      </View>
    </Animated.View>
    <Pressable onPress={press} accessibilityRole={next ? 'link' : 'image'}
      accessibilityLabel={label || t('SajiloWay')} style={[styles.face, { paddingTop: top + 8,
        minHeight: Math.max(top + 224, Math.min(500, width * 0.89)), paddingHorizontal: Math.max(18, width * 0.055) }]}>
      <View style={{ width: '59%', alignItems: 'flex-start' }}>
        {!!item.title && <Animated.View style={copy(0)}>
          <T w="b" size={titleSize} color={ink} style={[light && styles.lift,
            !/[ऀ-ॿ]/.test(item.title) && { lineHeight: Math.round(titleSize * 1.05), letterSpacing: -0.9 }]}>{item.title}</T>
        </Animated.View>}
        {!!item.subtitle && <Animated.View style={[copy(0.12), { marginTop: 7 }]}>
          <T w="m" size={width < 350 ? 13 : 14} color={ink} style={light && styles.lift}>{item.subtitle}</T>
        </Animated.View>}
        {next && !!item.button && <Animated.View style={[copy(0.25), styles.cta, { backgroundColor: light ? '#ffffff' : C.yInk }]}>
          <T w="b" center size={14} color={light ? C.yInk : '#ffffff'}>{item.button}</T>
        </Animated.View>}
      </View>
    </Pressable>
  </View>;
}

export default function HomeHero({ slides, width, top, active, navigation, onError }) {
  const [reduced, setReduced] = useState(true);
  const [held, setHeld] = useState(false);
  const [selected, setSelected] = useState(0);
  const [offset] = useState(() => new Animated.Value(0));
  const ref = useRef(null);
  const [manual, setManual] = useState(false);
  const direction = useRef(1);
  const feedback = React.useContext(TapFeedback);
  const last = slides.length - 1;
  const diagonal = slides.some(item => item.animation === 'slide');
  const index = Math.min(selected, last);
  useEffect(() => {
    let live = true;
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      live = false;
      setReduced(value);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(v => { if (live) setReduced(v); }).catch(() => {});
    return () => { live = false; sub?.remove(); };
  }, []);
  useEffect(() => {
    if (!active || held || reduced || !last || slides.every(s => s.animation === 'none')) return;
    const timer = setInterval(() => {
      if (AppState.currentState === 'background' || (typeof document !== 'undefined' && document.hidden)) return;
      if (index === last) direction.current = -1;
      if (!index) direction.current = 1;
      setManual(false);
      ref.current?.scrollTo({ x: (index + direction.current) * width, animated: true });
    }, 6000);
    return () => clearInterval(timer);
  }, [active, held, reduced, index, last, width, slides]);

  const update = e => {
    const next = clamp(Math.round(e.nativeEvent.contentOffset.x / width), last);
    if (next === index) return;
    if (manual) { feedback?.(); setManual(false); }
    setSelected(next);
  };
  const hold = () => { setManual(true); setHeld(true); };
  const release = () => setHeld(false);
  return <View testID="home-hero" style={{ width, overflow: 'hidden', backgroundColor: C.soft }}>
    <Animated.ScrollView ref={ref} horizontal pagingEnabled directionalLockEnabled
      bounces={false} scrollEnabled={last > 0} removeClippedSubviews={false}
      onTouchStart={hold} onTouchEnd={release} onTouchCancel={release}
      onScrollBeginDrag={hold} onScrollEndDrag={release}
      showsHorizontalScrollIndicator={false} scrollEventThrottle={16}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: offset } } }],
        { useNativeDriver: native, listener: update })}>
      {slides.map((item, i) => <Slide key={item.image + i} item={item} index={i} width={width} top={top}
        offset={offset} diagonal={diagonal} current={index === i} reduced={reduced} navigation={navigation} onError={onError} />)}
    </Animated.ScrollView>
    {/* Keep the OS icons legible over both light and dark photographs. */}
    {top > 72 && <LinearGradient pointerEvents="none" colors={[C.bg + 'ad', C.bg + '00']}
      style={[styles.status, { height: top - 42 }]} />}
    {last > 0 && <View style={styles.dots}>
      {slides.map((_, i) => <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: i === index }} aria-selected={i === index}
        accessibilityLabel={(i + 1) + ' / ' + slides.length} style={styles.dotHit}
        onPress={() => {
          if (i === index) return;
          setManual(false);
          feedback?.();
          ref.current?.scrollTo({ x: i * width, animated: !reduced });
        }}>
        <View style={[styles.dot, { backgroundColor: i === index ? C.y : '#ffffffb8', width: i === index ? 20 : 6 }]} />
      </Pressable>)}
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  art: { position: 'absolute', overflow: 'hidden', backgroundColor: '#262622' },
  face: { justifyContent: 'center', paddingBottom: 54, flex: 1 },
  status: { position: 'absolute', top: 0, left: 0, right: 0 },
  lift: { textShadowColor: '#0000006e', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  cta: { borderRadius: 24, maxWidth: '100%', minHeight: 42, paddingVertical: 9, paddingHorizontal: 17, marginTop: 16, justifyContent: 'center' },
  dots: { position: 'absolute', bottom: 35, right: 17, flexDirection: 'row', alignItems: 'center', borderRadius: 20, paddingHorizontal: 3, backgroundColor: '#14141459' },
  dotHit: { minWidth: 24, height: 26, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dot: { height: 6, borderRadius: 3 },
});
