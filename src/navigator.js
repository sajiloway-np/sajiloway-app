// The app's own screen navigation (bottom bar tabs + pages that slide in from the right).
// Built into the app so it needs no extra packages: works the same in Expo Go, Snack and the real app.
// - navigation.navigate(name, params)  – a tab ('tab_home' …) or a page ('Ad', 'Saved' …)
// - navigation.push(name, params)      – always a new page on top (e.g. a similar ad from an ad)
// - navigation.goBack() / canGoBack()
// - iPhone: swipe from the left edge to go back · Android: the phone's back button goes back
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Dimensions, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import { C } from './theme';
import { BlurView } from 'expo-blur';
import { CloseX } from './ui';
import { getScheme } from './theme';

const RouteCtx = createContext(null);
const SheetCtx = createContext(null);
const ND = Platform.OS !== 'web';
let CONTROLLER = null;
let uid = 0;
let LAST_TAB = null; // the open tab, kept when the look (light/dark) changes

/** The current screen's navigation (inside any screen or its parts). */
export function useNavigation() {
  const c = useContext(RouteCtx);
  return c ? c.navigation : CONTROLLER;
}
/** Inside a pop-up: { half, expand(), collapse(), close(), track(y) } – a "half" pop-up opens at 3/4 of the screen and grows to full when scrolled. */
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
  return {
    scrollEventThrottle: 16,
    onScroll: (e) => {
      if (sh) sh.track(e.nativeEvent.contentOffset.y);
      if (onScroll) onScroll(e);
    },
    style: Platform.OS === 'web' ? { overscrollBehavior: 'none' } : undefined,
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
  const D = Dimensions.get('window');
  const swipePage = !modal;
  const dragStart = useRef(null);
  const far = modal ? D.height : D.width;
  const x = useRef(new Animated.Value(route.instant ? 0 : far)).current;
  useEffect(() => {
    if (!route.instant) Animated.timing(x, { toValue: 0, duration: modal ? 165 : 125, useNativeDriver: ND }).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (route.closing) Animated.timing(x, { toValue: far, duration: 120, useNativeDriver: ND }).start(() => onClosed(route.key));
  }, [route.closing]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    if (Platform.OS!=='web' || !top || route.closing || !swipePage) return;
    const start=e=>{
      dragStart.current=null;
      if (e.touches.length!==1 || e.target.closest?.('input,select,textarea,[contenteditable=true]') || document.querySelector('.sw-overlay')) return;
      if (e.touches[0].clientX>32) {
        for (let el=e.target; el && el!==document.body; el=el.parentElement) {
          if (el.scrollWidth>el.clientWidth+2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return;
        }
      }
      dragStart.current=e.touches[0];
    };
    const reset=()=>{ dragStart.current=null; Animated.timing(x,{toValue:0,duration:100,useNativeDriver:false}).start(); };
    const move=e=>{
      const p=dragStart.current;
      if (!p) return;
      if (e.touches.length!==1) return reset();
      const dx=e.touches[0].clientX-p.clientX;
      const dy=Math.abs(e.touches[0].clientY-p.clientY);
      if (Math.max(Math.abs(dx),dy)<8) return;
      if (dx<=0 || dy*1.25>dx) return reset();
      if (e.cancelable) e.preventDefault();
      x.setValue(Math.max(0,dx));
    };
    const end=e=>{
      if(!dragStart.current) return;
      const d=e.changedTouches[0].clientX-dragStart.current.clientX;
      dragStart.current=null;
      if(d>Math.min(110,far*.28)) goBack(); else reset();
    };
    const cancel=()=>{ if(dragStart.current) reset(); };
    window.addEventListener('touchstart',start,true);
    window.addEventListener('touchmove',move,{capture:true,passive:false});
    window.addEventListener('touchend',end,true);
    window.addEventListener('touchcancel',cancel,true);
    return ()=>{
      window.removeEventListener('touchstart',start,true);
      window.removeEventListener('touchmove',move,true);
      window.removeEventListener('touchend',end,true);
      window.removeEventListener('touchcancel',cancel,true);
    };
  },[top,swipePage,route.closing,far,x,goBack]);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => swipePage && g.numberActiveTouches === 1 && g.dx > 12 && g.dx > Math.abs(g.dy)*1.4,
        onMoveShouldSetPanResponder: (e, g) => (modal ? g.dy > 8 && Math.abs(g.dx) < 24 : g.dx > 8 && Math.abs(g.dy) < 20),
        onPanResponderMove: (e, g) => x.setValue(Math.max(0, modal ? g.dy : g.dx)),
        onPanResponderRelease: (e, g) => {
          const d = modal ? g.dy : g.dx;
          const v = modal ? g.vy : g.vx;
          if (d > (swipePage ? Math.min(110,far*.28) : far * (modal ? 0.18 : 0.33)) || v > 0.6) goBack();
          else Animated.spring(x, { toValue: 0, useNativeDriver: ND, bounciness: 0 }).start();
        },
        onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: ND, bounciness: 0 }).start(),
      }),
    [] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const cardPan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (e, g) => !!modal && atTop.current && g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.3,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (e, g) => x.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (e, g) => {
          if (g.dy > Math.min(160, D.height * 0.16) || g.vy > 0.55) goBack();
          else Animated.spring(x, { toValue: 0, useNativeDriver: ND, bounciness: 0, speed: 16 }).start();
        },
        onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: ND, bounciness: 0 }).start(),
      }),
    [] // eslint-disable-line react-hooks/exhaustive-deps
  );
  // Half pop-up: the card starts at 25% from the top (3/4 of the screen) and grows to full height when its content is scrolled.
  const fullTop = insetTop + 34;
  const halfTop = Math.max(fullTop, Math.round(D.height * 0.25));
  const topV = useRef(new Animated.Value(half ? halfTop : fullTop)).current;
  const expanded = useRef(!half);
  const atTop = useRef(true); // the pop-up's list is scrolled to the very top
  const sheet = useMemo(
    () => ({
      half: !!half,
      expand: () => {
        if (expanded.current) return;
        expanded.current = true;
        Animated.spring(topV, { toValue: fullTop, useNativeDriver: false, speed: 16, bounciness: 0 }).start();
      },
      collapse: () => {
        if (!half || !expanded.current) return false;
        expanded.current = false;
        Animated.spring(topV, { toValue: halfTop, useNativeDriver: false, speed: 16, bounciness: 0 }).start();
        return true;
      },
      isExpanded: () => expanded.current,
      close: goBack,
      track: (y) => {
        atTop.current = y <= 1;
      },
    }),
    [half, fullTop, halfTop] // eslint-disable-line react-hooks/exhaustive-deps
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
          <Animated.View style={[s.grabTop, { top: Animated.add(topV, -30) }]} {...pan.panHandlers}>
            <View style={[s.grab, { backgroundColor: 'rgba(255,255,255,.92)' }]} />
          </Animated.View>
          <Animated.View style={[s.sheet, { top: topV, backgroundColor: C.bg }]} {...cardPan.panHandlers}>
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
  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.card, { backgroundColor: C.bg, transform: [{ translateX: x }] },
      swipePage && Platform.OS==='web' && {touchAction:'pan-y pinch-zoom'}]}
      {...(top && swipePage && ND ? pan.panHandlers : {})} pointerEvents={top && !route.closing ? 'auto' : 'none'}>
      {children}

    </Animated.View>
  );
}

const SceneCtx = createContext(null);

/**
 * A menu-bar page. When you switch to it, only its content (wrapped in <SceneBody>) gives a very short, light
 * glimpse of movement; the page's header stays still.
 */
function TabScene({ active, children }) {
  const a = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (active) {
      a.setValue(0);
      Animated.timing(a, { toValue: 1, duration: 60, useNativeDriver: ND }).start();
    }
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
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

/**
 * tabs:    [{ key, component, params }]           – the bottom bar pages (from the dashboard)
 * screens: { Name: { component, params } }         – pages that open on top
 * renderTabBar({ tabs, active, onPress })
 */
export function Navigator({ tabs, screens, renderTabBar, onReady, insetTop = 0, insetBottom = 0 }) {
  const first = LAST_TAB && tabs.some((t) => t.key === LAST_TAB) ? LAST_TAB : tabs[0] ? tabs[0].key : 'home';
  const [active, setActive] = useState(first);
  const [mounted, setMounted] = useState(() => ({ [first]: true }));
  const [tabParams, setTabParams] = useState({});
  const [stack, setStack] = useState([]);
  const hist = useRef([first]);
  const st = useRef({});
  st.current = { active, stack, tabs };
  LAST_TAB = active;

  // The dashboard can change the bar: if the open tab was removed, go to the first one.
  useEffect(() => {
    if (!tabs.some((t) => t.key === active) && tabs[0]) {
      setActive(tabs[0].key);
      setMounted((m) => ({ ...m, [tabs[0].key]: true }));
      hist.current = [tabs[0].key];
    }
  }, [tabs]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (key, params) => {
    if (params !== undefined) setTabParams((p) => ({ ...p, [key]: params }));
    setMounted((m) => (m[key] ? m : { ...m, [key]: true }));
    if (st.current.active !== key) {
      hist.current = hist.current.filter((k) => k !== key).concat([key]);
      setActive(key);
    }
  };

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
  }, [screens]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    CONTROLLER = ctl;
    onReady && onReady();
    return () => {
      if (CONTROLLER === ctl) CONTROLLER = null;
    };
  }, [ctl]); // eslint-disable-line react-hooks/exhaustive-deps

  // Android: the phone's back button.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => ctl.goBack());
    return () => sub.remove();
  }, [ctl]);

  const removeRoute = useCallback((key) => setStack((x) => x.filter((r) => r.key !== key)), []);
  const live = stack.filter((r) => !r.closing);
  const topKey = live.length ? live[live.length - 1].key : null;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1 }}>
        {tabs.map((t) =>
          mounted[t.key] ? (
            <TabScene key={t.key} active={t.key === active}>
              <RouteCtx.Provider value={{ navigation: ctl, route: { key: 'tab_' + t.key, name: 'tab_' + t.key, params: { ...(t.params || {}), ...(tabParams[t.key] || {}) } } }}>
                <t.component active={t.key === active && !topKey} navigation={ctl} route={{ key: 'tab_' + t.key, name: 'tab_' + t.key, params: { ...(t.params || {}), ...(tabParams[t.key] || {}) } }} />
              </RouteCtx.Provider>
            </TabScene>
          ) : null
        )}
      </View>
      {renderTabBar({ tabs, active, onPress: (key) => open(key) })}
      {stack.map((r) => {
        const Comp = screens[r.name].component;
        const route = { key: r.key, name: r.name, params: r.params };
        return (
          <Card key={r.key} route={r} top={r.key === topKey} onClosed={removeRoute} goBack={ctl.goBack} modal={!!screens[r.name].modal} ownClose={!!screens[r.name].ownClose} half={!!screens[r.name].half} insetTop={insetTop} insetBottom={insetBottom}>
            <RouteCtx.Provider value={{ navigation: ctl, route }}>
              <Comp navigation={ctl} route={route} />
            </RouteCtx.Provider>
          </Card>
        );
      })}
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
