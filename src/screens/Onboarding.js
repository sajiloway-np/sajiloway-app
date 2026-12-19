// First-run welcome: 1 welcome → 2 location → 3 notifications → 4 the full login screen.
// Pages slide in by themselves (no scrolling needed – works the same on every phone and browser).
// Back: the header button or a swipe right. Words come from the dashboard (App → Settings → Welcome).
import { usePullRefresh } from '../ui/usePullRefresh';
import KeyboardFrame from '../ui/KeyboardFrame';
import useSegmentSwipe from '../ui/useSegmentSwipe';
import { useGlassSelection } from '../haptics';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, BackHandler, Easing, PanResponder, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Pressable from '../ui/Pressable';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { t } from '../i18n';
import { useApp } from '../state';
import { locate, askNotifications } from '../device';
import * as store from '../storage';
import { Button, Icon, LOGO, T, toast } from '../ui';
import { TopBtn, TopPill } from '../ui/TopBar';
import { LoginBody } from './Login';
import { iosEdgeGesture } from '../swipeBack';

const ND = Platform.OS !== 'web';
const STD = {
  en: {
    w1t: 'Welcome to SajiloWay', w1p: 'Buy and sell anything across Nepal – cars, homes, phones and more. Free and easy.',
    w2t: 'Ads near you', w2p: 'Allow your location to see ads around you first. It stays on your phone.',
    w3t: 'Never miss a message', w3p: 'Get a notification when a buyer or seller messages you, when your ad goes live, and when saved ads get cheaper.',
  },
  ne: {
    w1t: 'SajiloWay मा स्वागत छ', w1p: 'नेपालभर जे पनि किन्नुहोस् र बेच्नुहोस् – गाडी, घर, फोन र अझ धेरै। निःशुल्क र सजिलो।',
    w2t: 'तपाईं नजिकका विज्ञापन', w2p: 'आफ्नो वरपरका विज्ञापन पहिले हेर्न स्थान अनुमति दिनुहोस्। यो तपाईंको फोनमै रहन्छ।',
    w3t: 'कुनै सन्देश नछुटाउनुहोस्', w3p: 'खरिदकर्ता वा बिक्रेताले सन्देश पठाउँदा, तपाईंको विज्ञापन लाइभ हुँदा र सेभ गरिएका विज्ञापन सस्तो हुँदा सूचना पाउनुहोस्।',
  },
};
const ICONS = ['home', 'pin', 'bell'];

const MODE_SIZE = 36;

// Only the highlight slides. The page palette changes immediately.
function ModeHighlight({ dark }) {
  const [x] = useState(() => new Animated.Value(dark ? MODE_SIZE : 0));
  const reduceMotion = useRef(false);
  useEffect(() => {
    if (!ND) return;
    const update = enabled => { reduceMotion.current = enabled; };
    AccessibilityInfo.isReduceMotionEnabled().then(update);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    return () => sub.remove();
  }, []);
  useEffect(() => {
    const toValue = dark ? MODE_SIZE : 0;
    const reduce = ND ? reduceMotion.current : window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      x.setValue(toValue);
      return;
    }
    const movement = Animated.timing(x, {
      toValue, duration: 200, easing: Easing.inOut(Easing.cubic),
      useNativeDriver: ND, isInteraction: false,
    });
    movement.start();
    return () => movement.stop();
  }, [dark, x]);

  return <Animated.View testID="welcome-theme-thumb" pointerEvents="none"
    style={[s.choice, s.highlight, { backgroundColor: C.y, transform: [{ translateX: x }] }]} />;
}

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const app = useApp();
  const { config, lang, changeLang, scheme, setThemeMode, savePlace, finishOnboarding } = app;
  const dark = scheme === 'dark';
  const chooseTheme = useGlassSelection(dark, next => setThemeMode(next ? 'dark' : 'light'));
  const themeSwipe = useSegmentSwipe(dark ? 1 : 0, 2, next => chooseTheme(next === 1));
  const w = Object.assign({}, STD[lang], (config && config.welcome) || {});
  const [i, setI] = useState(0);
  const pushEnabled = config?.push?.enabled !== false;
  // Settings can refresh while the notification page is already open.
  if (i === 2 && !pushEnabled) setI(3);
  const [busy, setBusy] = useState(false);
  const pull = usePullRefresh(() => app.loadConfig(true), 8, !busy);
  const [form, setForm] = useState('');
  const [slide] = useState(() => new Animated.Value(0)); // 1 = coming from the right, -1 = from the left

  const go = useCallback((n) => {
    if (n < 0 || n > 3) return;
    slide.setValue(n > i ? 1 : -1);
    setI(n === 2 && !pushEnabled ? (i === 3 ? 1 : 3) : n);
  }, [i, slide, pushEnabled]);
  // Slide the new page in once it is on screen (starting earlier can leave it stuck half-way).
  useEffect(() => {
    const a = Animated.spring(slide, { toValue: 0, useNativeDriver: ND, speed: 18, bounciness: 3 });
    a.start();
    return () => a.stop();
  }, [i, slide]);
  const back = useCallback(() => {
    if (ND && busy) return;
    if (form && i === 3) setForm('');
    else go(i - 1);
  }, [busy, form, go, i]);

  // The main navigator isn't mounted until onboarding is complete.
  useEffect(() => {
    if (Platform.OS !== 'android' || i === 0) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [back, i]);
  const pan = useMemo(() => {
    if (!i || Platform.OS === 'android') return {};
    if (Platform.OS === 'ios') return PanResponder.create(iosEdgeGesture(width, back)).panHandlers;
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dx > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderRelease: (_, g) => (g.dx > 70 || g.vx > 0.5) && back(),
    }).panHandlers;
  }, [back, i, width]);

  const allowLocation = async () => {
    setBusy(true);
    await store.set('asked_loc', Date.now());
    const r = await locate(true);
    setBusy(false);
    if (r.status === 'on') savePlace(r.place);
    else if (r.status === 'denied') toast(t('Location is turned off for this app. You can allow it later in your phone settings.'));
    else if (r.status === 'out') toast(t('You seem to be outside Nepal, so we will show ads from all over Nepal.'));
    go(2);
  };
  const allowNotifications = async () => {
    setBusy(true);
    await store.set('asked_push', Date.now());
    const r = await askNotifications();
    setBusy(false);
    if (r === 'denied') toast(t('Notifications are turned off for this app. You can allow them later in your phone settings.'));
    app.register();
    go(3);
  };
  const skip = async (n, key) => {
    await store.set(key, Date.now());
    go(n);
  };

  const pages = [
    { t: w.w1t, p: w.w1p, title: t('Get started') },
    { t: w.w2t, p: w.w2p, title: t('Allow location') },
    { t: w.w3t, p: w.w3p, title: t('Turn on notifications') },
  ];
  const move = { opacity: slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }), transform: [{ translateX: slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [-width * 0.35, 0, width * 0.35] }) }] };
  // Keep the controls outside the sliding content and share them with the login step.
  const header = (
    <View style={[s.top, { paddingTop: insets.top + 9 }]}>
      <View style={s.left}>
        {i === 0 ? (
          <Button testID="welcome-skip" title={t('Skip')} kind="link" small full={false}
            onPress={app.skipOnboarding}
            style={[s.skip, { backgroundColor: dark ? C.soft : 'rgba(255,255,255,0.44)', borderColor: 'rgba(128,128,128,0.14)' }]} />
        ) : <TopBtn name="back" label={t('Back')} onPress={back} />}
      </View>
      <View testID="welcome-progress" style={s.dots} pointerEvents="none">
        {(pushEnabled ? [0, 1, 2, 3] : [0, 1, 3]).map(k => (
          <View key={k} style={[s.dot, { backgroundColor: dark || i === 3 ? C.line2 : 'rgba(20,20,20,.25)' },
            k === i && { width: 22, backgroundColor: dark ? C.y : C.k }]} />
        ))}
      </View>
      <View style={s.actions}>
        <TopBtn text={lang === 'ne' ? 'EN' : 'ने'} label={lang === 'ne' ? 'English' : 'नेपाली'}
          onPress={() => changeLang(lang === 'ne' ? 'en' : 'ne')} />
        <View {...themeSwipe}>
          <Pressable testID="welcome-theme" role="switch" aria-checked={dark}
            accessibilityLabel={t('Dark')} onPress={() => chooseTheme(!dark)}
            style={({ pressed }) => [{ borderRadius: 23 }, pressed && { opacity: 0.8 }]}>
            <TopPill style={s.mode}>
              <ModeHighlight dark={dark} />
              <View style={s.choice}>
                <Icon name="sun" size={19} color={dark ? C.g : C.yInk} />
              </View>
              <View style={s.choice}>
                <Icon name="moon" size={18} color={dark ? C.yInk : C.g} />
              </View>
            </TopPill>
          </Pressable>
        </View>
      </View>
    </View>
  );

  // Step 4: the real login screen, full screen.
  if (i === 3) {
    return (
      <View style={{ flex: 1, overflow: 'hidden', backgroundColor: C.bg }} {...pan}>
        {header}
        <KeyboardFrame style={{ flex: 1 }}>
          <Animated.View style={[{ flex: 1 }, move]}>
            <ScrollView {...pull.props} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingTop: 6, paddingBottom: insets.bottom + 30, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
              <LoginBody mode={form} setMode={setForm} onDone={finishOnboarding} onGoHome={finishOnboarding} />
            </ScrollView>
            {pull.indicator}
          </Animated.View>
        </KeyboardFrame>
      </View>
    );
  }

  const pg = pages[i];
  const proceed = i === 0 ? () => go(1) : i === 1 ? allowLocation : allowNotifications;
  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: dark ? C.bg : C.y }} {...pan}>
      {header}
      <Animated.View style={[{ flex: 1 }, move]}>
        <ScrollView {...pull.props} showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 16, paddingBottom: insets.bottom + 20 }}>
          <View style={{ flex: 1, minHeight: 180, alignItems: 'center', justifyContent: 'center' }}>
            <View style={[s.hero, { backgroundColor: dark ? C.soft : C.card }]}>
              {i === 0 ? <Image source={LOGO} style={{ width: 92, height: 92 }} contentFit="contain" /> : <Icon name={ICONS[i]} size={60} color={dark ? C.y : C.k} width={1.4} />}
            </View>
          </View>
          <View style={[s.panel, { backgroundColor: C.card }]}>
            <T w="b" size={26} style={{ letterSpacing: lang === 'ne' ? 0 : -0.5 }}>{pg.t}</T>
            <T size={15.5} color={C.g} style={{ marginTop: 8 }}>{pg.p}</T>
            <View style={{ marginTop: 22, gap: 8 }}>
              <Button title={pg.title} kind={dark ? 'y' : 'dk'} busy={busy} onPress={proceed} />
              {i > 0 ? <Button title={t('Not now')} kind="link" onPress={() => skip(i + 1, i === 1 ? 'asked_loc' : 'asked_push')} /> : null}
            </View>
          </View>
        </ScrollView>
        {pull.indicator}
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingBottom: 8 },
  // Equal sides center the dots until a narrow screen needs room for the switches.
  left: { flex: 1, minWidth: 46, alignItems: 'flex-start' },
  skip: { minWidth: 62, maxWidth: '100%', height: 44, paddingHorizontal: 10, borderWidth: 1 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  actions: { flex: 1, minWidth: 136, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  mode: { minHeight: 46, paddingLeft: 4, paddingRight: 4, width: 82, gap: 0 },
  highlight: { position: 'absolute', top: 4, left: 4 },
  choice: { width: MODE_SIZE, height: MODE_SIZE, borderRadius: MODE_SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  hero: { width: 156, height: 156, borderRadius: 78, alignItems: 'center', justifyContent: 'center' },
  panel: { borderRadius: 32, padding: 24 },
});
