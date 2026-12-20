// The app's own screen navigation (bottom bar tabs + pages that slide in from the right).
// Built into the app so it needs no extra packages: works the same in Expo Go, Snack and the real app.
// - navigation.navigate(name, params)  – a tab ('tab_home' …) or a page ('Ad', 'Saved' …)
// - navigation.push(name, params)      – always a new page on top (e.g. a similar ad from an ad)
// - navigation.goBack() / canGoBack()
// - iPhone: swipe from the left edge to go back · Android: the phone's back button goes back
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, PanResponder, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { C, getScheme } from './theme';
import { BlurView } from 'expo-blur';
import { CloseX, Loading } from './ui';
import { bindSwipeBack, iosEdgeGesture } from './swipeBack';

const RouteCtx = createContext(null);
const SheetCtx = createContext(null);
const HorizontalCtx = createContext(undefined);
export const useHorizontalSwipe = () => useContext(HorizontalCtx);
const ND = Platform.OS !== 'web';
let CONTROLLER = null;
let uid = 0;
let LAST_TAB = null; // the open tab, kept when the look (light/dark) changes

/** The current screen's navigation (inside any screen or its parts). */
export function useNavigation() {
  const c = useContext(RouteCtx);
  return c ? c.navigation : CONTROLLER;
}
/** Access the popup's position, drag animation and close action. */
export function useSheet() {
  return useContext(SheetCtx);
}

/**
 * Props for the main scrolling list of a pop-up page, so the pop-up knows when it is scrolled to the top:
 * then dragging down anywhere moves the whole pop-up and closes it (like iPhone sheets).
 * extra.onScroll is still called.
 */
export function useSheetScroll(extra) {
  const sh = useContext(SheetCtx);
  const onScroll = extra && extra.onScroll;
  // While the ad is partly open, let the sheet own vertical swipes. Keep
  // the nested photo strip and desktop wheel scrolling available.
  const partial = sh?.half && !sh.isExpanded();
  /** @type {import('react-native').ViewStyle & { overscrollBehavior: 'none', touchAction?: 'pan-x pinch-zoom' }} */
  const webStyle = { overscrollBehavior: 'none', touchAction: partial ? 'pan-x pinch-zoom' : undefined };
  return {
    scrollEnabled: ND && partial ? false : undefined,
    scrollEventThrottle: 16,
    onScroll: (e) => {
      if (sh) sh.track(e.nativeEvent.contentOffset.y);
      if (onScroll) onScroll(e);
    },
    style: ND ? undefined : webStyle,
  };
}
export function useRoute() {
  const c = useContext(RouteCtx);
  return c ? c.route : null;
}

/** For code outside screens (links, notifications). */
export const navRef = {
  isReady: () => !!CONTROLLER,
  navigate: (n, p) => CONTROLLER && CONTROLLER.navigate(n, p),
  push: (n, p) => CONTROLLER && CONTROLLER.push(n, p),
  goBack: () => CONTROLLER && CONTROLLER.goBack(),
};

/**
 * A page sliding in from the right (swipe from the left edge to go back on iPhone),
 * or – for pop-ups (modal) – a card sliding up over a dimmed page (swipe down to close).
 */
function Card({ route, top, onClosed, children, goBack, modal, ownClose, half, insetTop, insetBottom }) {
  const D = useWindowDimensions();
  const swipePage = !modal;
  const pageRef = useRef(null);
  // Shared with nested horizontal scrollers for the lifetime of this card.
  const horizontalTouch = useMemo(() => {
    const flag = { current: false };
    return { flag, start: () => { flag.current = true; } };
  }, []);
  const far = modal ? D.height : D.width;
  const [x] = useState(() => new Animated.Value(route.instant ? 0 : far));
  useEffect(() => {
    if (!route.instant) Animated.timing(x, { toValue: 0, duration: modal ? 165 : 125, useNativeDriver: ND }).start();
  }, [x, route.instant, modal]);
  useEffect(() => {
    if (route.closing) Animated.timing(x, { toValue: far, duration: 120, useNativeDriver: ND }).start(() => onClosed(route.key));
  }, [route.closing, route.key, x, far, onClosed]);
  useEffect(() => {
    if (ND || !top || route.closing || !swipePage || !pageRef.current) return;
    return bindSwipeBack(
      pageRef.current,
      distance => x.setValue(distance),
      () => Animated.timing(x, { toValue: 0, duration: 120, useNativeDriver: false }).start(),
      goBack
    );
  }, [top, swipePage, route.closing, x, goBack]);
  const pan = useMemo(() => {
    const restore = () => Animated.spring(x, { toValue: 0, useNativeDriver: ND, bounciness: 0 }).start();
    if (!modal) {
      if (Platform.OS !== 'ios') return {};
      return PanResponder.create(iosEdgeGesture(far, goBack, dx => x.setValue(dx), restore, horizontalTouch.flag)).panHandlers;
    }
    // The grab bar keeps its vertical gesture on every platform.
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 8 && Math.abs(g.dx) < 24,
      onPanResponderMove: (_, g) => x.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > far * 0.18 || g.vy > 0.6) goBack();
        else restore();
      },
      onPanResponderTerminate: restore,
    }).panHandlers;
  }, [modal, far, goBack, x, horizontalTouch]);
  // Scrolling updates this flag between gesture events, without a render.
  const scroll = useMemo(() => {
    const position = { atTop: true };
    return { isAtTop: () => position.atTop, track: y => { position.atTop = y <= 1; } };
  }, []);
  const cardPan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (e, g) => !!modal && scroll.isAtTop() && g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.3,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (e, g) => x.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (e, g) => {
          if (g.dy > Math.min(160, D.height * 0.16) || g.vy > 0.55) goBack();
          else Animated.spring(x, { toValue: 0, useNativeDriver: ND, bounciness: 0, speed: 16 }).start();
        },
        onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: ND, bounciness: 0 }).start(),
      }),
    [modal, scroll, x, D.height, goBack]
  );
  // Half pop-up: the card starts at 25% from the top (3/4 of the screen) and grows to full height when its content is scrolled.
  const fullTop = insetTop + 34;
  const halfTop = Math.max(fullTop, Math.round(D.height * 0.25));
  const [topV] = useState(() => new Animated.Value(half ? halfTop : fullTop));
  const [expanded, setExpanded] = useState(!half);
  const sheet = useMemo(
    () => ({
      half: !!half,
      expand: () => {
        if (expanded) return;
        setExpanded(true);
        Animated.spring(topV, { toValue: fullTop, useNativeDriver: false, speed: 16, bounciness: 0 }).start();
      },
      collapse: () => {
        if (!half || !expanded) return false;
        setExpanded(false);
        Animated.spring(topV, { toValue: halfTop, useNativeDriver: false, speed: 16, bounciness: 0 }).start();
        return true;
      },
      isExpanded: () => expanded,
      isAtTop: scroll.isAtTop,
      drag: (dy) => x.setValue(Math.max(0, dy)),
      restore: () => Animated.spring(x, { toValue: 0, useNativeDriver: ND, bounciness: 0, speed: 16 }).start(),
      close: goBack,
      track: scroll.track,
    }),
    [half, fullTop, halfTop, expanded, goBack, topV, x, scroll]
  );
  if (modal) {
    const fade = x.interpolate({ inputRange: [0, far], outputRange: [1, 0] });
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents={top && !route.closing ? 'box-none' : 'none'}>
        {/* the page behind: blurred and dimmed */}
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
          {Platform.OS === 'android' ? null : <BlurView intensity={22} tint={getScheme() === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: C.shade, opacity: 0.75 }]} />
          <Pressable style={StyleSheet.absoluteFill} onPress={goBack} accessibilityLabel="Close" />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: x }] }]} pointerEvents="box-none">
          {/* grab bar above the card – swipe it down to close */}
          <Animated.View style={[s.grabTop, { top: Animated.add(topV, -30) }]} {...pan}>
            <View style={[s.grab, { backgroundColor: 'rgba(255,255,255,.92)' }]} />
          </Animated.View>
          <Animated.View style={[s.sheet, { top: topV, backgroundColor: C.bg }]} {...(route.name === 'Ad' || route.name === 'Search' ? {} : cardPan.panHandlers)}>
            <SheetCtx.Provider value={sheet}>{children}</SheetCtx.Provider>
            {!ownClose ? (
              <View style={[s.closeBottom, { bottom: Math.max(insetBottom, 14) }]} pointerEvents="box-none">
                <CloseX onPress={goBack} />
              </View>
            ) : null}
          </Animated.View>
        </Animated.View>
      </View>
    );
  }
  /** @type {import('react-native').ViewStyle & { touchAction: 'pan-y pinch-zoom', overscrollBehaviorX: 'contain' }} */
  const webPageStyle = { touchAction: 'pan-y pinch-zoom', overscrollBehaviorX: 'contain' };
  return (
    <Animated.View ref={pageRef} testID="swipe-page" style={[StyleSheet.absoluteFill, s.card, { backgroundColor: C.bg, transform: [{ translateX: x }] },
      !ND && webPageStyle]}
      {...(top && !route.closing ? pan : {})} pointerEvents={top && !route.closing ? 'auto' : 'none'}>
      <HorizontalCtx.Provider value={horizontalTouch.start}>{children}</HorizontalCtx.Provider>
      {/* Cross-origin iframe input cannot bubble to the app. Leave a thin
          drag area over its left edge, below the header. */}
      {!ND && route.name === 'WebPage' && <View style={[s.edge, { top: insetTop + 64 }]} />}
    </Animated.View>
  );
}

const SceneCtx = createContext(null);

/**
 * A menu-bar page. When you switch to it, only its content (wrapped in <SceneBody>) gives a very short, light
 * glimpse of movement; the page's header stays still.
 */
function TabScene({ active, children }) {
  const [a] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (active) {
      a.setValue(0);
      Animated.timing(a, { toValue: 1, duration: 60, useNativeDriver: ND, isInteraction: false }).start();
    }
  }, [active, a]);
  return (
    <View style={[StyleSheet.absoluteFill, { display: active ? 'flex' : 'none' }]}>
      <SceneCtx.Provider value={a}>{children}</SceneCtx.Provider>
    </View>
  );
}

/** Wrap a menu page's content (not its header) in this, for the switch animation. */
export function SceneBody({ children }) {
  const a = useContext(SceneCtx);
  if (!a) return <View style={{ flex: 1 }}>{children}</View>;
  return (
    <Animated.View style={{ flex: 1, opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }), transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

// Keep route identities stable while another tab or a stacked screen changes.
// A retained page keeps its scroll position, draft, and filter state.
function TabContent({ tab, params, navigation, active }) {
  const context = useMemo(() => {
    const name = 'tab_' + tab.key;
    return { navigation, route: { key: name, name, params: { ...tab.params, ...params } } };
  }, [tab, params, navigation]);
  return (
    <RouteCtx.Provider value={context}>
      <tab.component active={active} navigation={navigation} route={context.route} />
    </RouteCtx.Provider>
  );
}
const TabScreen = React.memo(TabContent);

function Menu({ render, tabs, active, select }) {
  return render({ tabs, active, onPress: key => select(key) });
}
const MenuBar = React.memo(Menu);

/**
 * tabs:    [{ key, component, params }]           – the bottom bar pages (from the dashboard)
 * screens: { Name: { component, params } }         – pages that open on top
 * renderTabBar({ tabs, active, onPress })
 */
export function Navigator({ tabs, screens, renderTabBar, Overlay = undefined, onReady = undefined, insetTop = 0, insetBottom = 0 }) {
  const first = LAST_TAB && tabs.some((t) => t.key === LAST_TAB) ? LAST_TAB : tabs[0] ? tabs[0].key : 'home';
  const [active, setActive] = useState(first);
  const [mounted, setMounted] = useState(() => ({ [first]: true }));
  const [tabParams, setTabParams] = useState({});
  const [stack, setStack] = useState([]);
  // Commit the menu selection and show the destination immediately. Mounting
  // its first list and updating focus on heavy screens can yield to more taps.
  const focused = React.useDeferredValue(active);
  const hist = useRef([first]);
  const st = useRef({ active, stack, tabs });
  // The dashboard can remove a tab. Pick its replacement before the
  // next frame, then synchronize Back history and the external navigator.
  if (tabs[0] && !tabs.some(t => t.key === active)) {
    setActive(tabs[0].key);
  } else if (focused === active && !mounted[active]) {
    // A second tap can cancel a pending page before it starts fetching data.
    setMounted(previous => ({ ...previous, [active]: true }));
  }
  React.useLayoutEffect(() => {
    st.current = { active, stack, tabs };
    LAST_TAB = active;
    hist.current = hist.current.filter(key => tabs.some(t => t.key === key));
    if (hist.current[hist.current.length - 1] !== active) hist.current = [active];
  }, [active, stack, tabs]);

  const open = useCallback((key, params = undefined) => {
    if (params !== undefined) setTabParams((p) => ({ ...p, [key]: params }));
    if (st.current.active !== key) {
      hist.current = hist.current.filter((k) => k !== key).concat([key]);
      setActive(key);
    }
  }, []);

  const closeAll = () => setStack((x) => x.filter((r) => !r.closing).map((r, i, a) => (i === a.length - 1 ? { ...r, closing: true } : null)).filter(Boolean));

  const ctl = useMemo(() => {
    const c = {
      navigate(name, params) {
        if (name === 'Main') return params && params.screen ? c.navigate(params.screen, params.params) : st.current.stack.length && closeAll();
        if (name.indexOf('tab_') === 0) {
          const key = name.slice(4);
          if (!st.current.tabs.some((t) => t.key === key)) return;
          if (st.current.stack.length) closeAll();
          open(key, params);
          return;
        }
        if (!screens[name]) return;
        const live = st.current.stack.filter((r) => !r.closing);
        const at = live.map((r) => r.name).lastIndexOf(name);
        if (at > -1) {
          // Already open: go back to it (like the website's back), with the new details if given.
          setStack((x) => {
            const l = x.filter((r) => !r.closing);
            const keep = l.slice(0, at + 1).map((r, i) => (i === at && params ? { ...r, params: { ...(screens[name].params || {}), ...params } } : r));
            const gone = l.slice(at + 1).map((r, i, a) => (i === a.length - 1 ? { ...r, closing: true } : null)).filter(Boolean);
            return keep.concat(gone);
          });
          return;
        }
        c.push(name, params);
      },
      push(name, params) {
        if (!screens[name]) return;
        setStack((x) => x.concat([{ key: 'r' + ++uid, name, params: { ...(screens[name].params || {}), ...(params || {}) } }]));
      },
      goBack() {
        const live = st.current.stack.filter((r) => !r.closing);
        if (live.length) {
          const k = live[live.length - 1].key;
          setStack((x) => x.map((r) => (r.key === k ? { ...r, closing: true } : r)));
          return true;
        }
        if (hist.current.length > 1) {
          hist.current = hist.current.slice(0, -1);
          setActive(hist.current[hist.current.length - 1]);
          return true;
        }
        return false;
      },
      canGoBack() {
        return st.current.stack.some((r) => !r.closing) || hist.current.length > 1;
      },
      addListener() {
        return () => {};
      },
    };
    return c;
  }, [screens, open]);

  useEffect(() => {
    CONTROLLER = ctl;
    onReady && onReady();
    return () => {
      if (CONTROLLER === ctl) CONTROLLER = null;
    };
  }, [ctl, onReady]);

  // Android dispatches hardware and system gesture back through BackHandler.
  // Leave the final Back to the OS and consume repeats while a page exits.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const routes = st.current.stack;
      if (routes[routes.length - 1]?.closing) return true;
      return ctl.goBack();
    });
    return () => sub.remove();
  }, [ctl]);

  const removeRoute = useCallback((key) => setStack((x) => x.filter((r) => r.key !== key)), []);
  const live = stack.filter((r) => !r.closing);
  const topKey = live.length ? live[live.length - 1].key : null;
  const front = stack[stack.length - 1];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1 }}>
        {tabs.map((t) =>
          mounted[t.key] || t.key === active ? (
            <TabScene key={t.key} active={t.key === active}>
              {mounted[t.key] ? (
                <TabScreen tab={t} navigation={ctl} params={tabParams[t.key]} active={t.key === focused && !topKey} />
              ) : (
                <View style={{ flex: 1, justifyContent: 'center' }}><Loading /></View>
              )}
            </TabScene>
          ) : null
        )}
      </View>
      <MenuBar render={renderTabBar} tabs={tabs} active={active} select={open} />
      {stack.map((r) => {
        const Comp = screens[r.name].component;
        const route = { key: r.key, name: r.name, params: r.params };
        return (
          <Card key={r.key} route={r} top={r.key === topKey} onClosed={removeRoute} goBack={ctl.goBack} modal={!!screens[r.name].modal} ownClose={!!screens[r.name].ownClose} half={!!screens[r.name].half} insetTop={insetTop} insetBottom={insetBottom}>
            <RouteCtx.Provider value={{ navigation: ctl, route }}>
              <Comp active={r.key === topKey} navigation={ctl} route={route} />
            </RouteCtx.Provider>
          </Card>
        );
      })}
      {Overlay && <Overlay navigation={ctl} tab={active} route={front} tabParams={tabParams[active]} />}
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 40, borderTopRightRadius: 40, overflow: 'hidden' },
  grabTop: { position: 'absolute', left: 60, right: 60, height: 30, alignItems: 'center', justifyContent: 'center' },
  closeBottom: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  grabZone: { position: 'absolute', top: 0, left: 80, right: 80, height: 34, alignItems: 'center', paddingTop: 9 },
  closeRow: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  grab: { width: 42, height: 5, borderRadius: 3 },
  card: { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: -4, height: 0 }, elevation: 8 },
  edge: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 24 },
});
