// SajiloWay app – start here.
// Screens, the floating menu bar, pop-ups, light / dark / auto look, notification taps and re-asking.
import React, { useEffect, useEffectEvent, useState } from 'react';
import { Animated, Keyboard, Platform, StyleSheet, View } from 'react-native';
import Pressable from './src/ui/Pressable';
import { TapFeedback, tapHaptic } from './src/haptics';
import { GlassLayer, GlassProvider, ScrollEdge } from './src/ui/GlassLayer';
import ListingMap from './src/screens/ListingMap';
import PostAd from './src/screens/PostAd';
import Account from './src/screens/Account';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { useFonts } from 'expo-font';
import { FONT_FILES, setFontsReady } from './src/fonts';
import { AppProvider, useApp } from './src/state';
import { C, shadow } from './src/theme';
import { t } from './src/i18n';
import { post } from './src/api';
import { follow, setPageLinks } from './src/links';
import { navRef, nav, setTabKeys } from './src/nav';
import { reminderDue } from './src/appSettings';
import Roadblock, { RoadblockStatus } from './src/ui/Roadblock';
import UpdateNotice from './src/ui/UpdateNotice';
import { Navigator } from './src/navigator';
import { locationState, notifState, locate, askNotifications } from './src/device';
import * as store from './src/storage';
import { Button, Icon, Loading, T, ToastHost } from './src/ui';
import Sheet, { useSheetOpen } from './src/ui/Sheet';
import Home from './src/screens/Home';
import Listings from './src/screens/Listings';
import Ad from './src/screens/Ad';
import Settings from './src/screens/Settings';
import Saved from './src/screens/Saved';
import Categories from './src/screens/Categories';
import WebTab from './src/screens/WebTab';
import Login from './src/screens/Login';
import SearchPop from './src/screens/SearchPop';
import Onboarding from './src/screens/Onboarding';
import WebPage, { PageHost } from './src/screens/WebPage';
import Info from './src/screens/Info';
import About from './src/screens/About';

// Every page that can sit in the menu bar (older names kept so old links still work).
const SCREENS = {
  home: [Home],
  listings: [Listings],
  search: [Listings],
  post: [PostAd],
  saved: [Saved],
  settings: [Settings],
  account: [Account, { section:'overview' }],
  chat: [Account, { section: 'chat' }],
  map: [ListingMap],
  myads: [Account, { section: 'ads' }],
};

// Pages that open on top. modal = pop-up that slides up (closed with ✕ or a swipe down).
const PAGES = {
  Ad: { component: Ad, modal: true, ownClose: true, half: true },
  Login: { component: Login },
  SettingsLogin: { component: Login, modal: true },
  Search: { component: SearchPop, modal: true },
  Saved: { component: Saved },
  Categories: { component: Categories },
  WebPage: { component: WebPage }, // a website page inside the app
  About: { component: About },
  Info: { component: Info },
  Account: { component: Account },
  PostAd: { component: PostAd },
};
Object.keys(SCREENS).forEach((k) => {
  PAGES['S_' + k] = { component: SCREENS[k][0], params: Object.assign({ stacked: 1 }, SCREENS[k][1]) };
});

/** The floating menu sits above the fade at the bottom of the screen. */
function TabBar({ tabs, active, onPress: select }) {
  const { refreshMe, syncSaved } = useApp();
  const feedback = React.useContext(TapFeedback);
  const onPress = key => {
    // Keep repeated navigation and the central post action quiet.
    if (key !== active && key !== 'post') feedback?.();
    select(key);
    if (key === 'saved' || key === 'settings') syncSaved();
    if (key === 'settings' || key === 'post') refreshMe();
  };
  const insets = useSafeAreaInsets();
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  // Android floats absolutely positioned controls above a resized window.
  if (keyboardOpen) return null;
  const postIndex = tabs.findIndex(x => x.key === 'post');
  const mid = postIndex === Math.floor(tabs.length / 2) ? postIndex : -1;
  const leftTabs = mid > -1 ? tabs.slice(0, mid) : tabs.slice(0, Math.ceil(tabs.length / 2));
  const rightTabs = mid > -1 ? tabs.slice(mid + 1) : tabs.slice(Math.ceil(tabs.length / 2));
  const plus = mid > -1 ? tabs[mid] : null;
  const menuInset = Math.max(insets.bottom, 12);
  const item = (tab) => <TabItem key={tab.key} tab={tab} on={tab.key === active} onPress={() => onPress(tab.key)} />;
  return (
    <View pointerEvents="box-none" style={[s.wrap, { paddingBottom: menuInset }]}>
      <ScrollEdge bottom height={menuInset} />
      <View style={s.row} accessibilityRole="tablist">
        <View style={[s.pill, shadow()]}>
          <GlassLayer radius={30} color={C.dk} dark />
          {leftTabs.map(item)}
        </View>
        {plus ? (
          <Pressable onPress={() => onPress(plus.key)} accessibilityRole="tab" accessibilityLabel={plus.label} accessibilityState={{ selected: active === plus.key }} style={({ pressed }) => [s.plus, { borderColor: C.bg }, shadow(), pressed && { transform: [{ scale: 0.93 }] }]}>
            <GlassLayer radius={29} color={C.y} interactive />
            <Icon name={plus.icon || "plus"} size={28} color={C.yInk} width={2.3} />
          </Pressable>
        ) : null}
        <View style={[s.pill, shadow()]}>
          <GlassLayer radius={30} color={C.dk} dark />
          {rightTabs.map(item)}
        </View>
      </View>
    </View>
  );
}

/** One menu icon: the chosen one lifts, its soft highlight and yellow dot fade in. */
function TabItem({ tab, on, onPress }) {
  const [a] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    Animated.timing(a, { toValue: on ? 1 : 0, useNativeDriver: Platform.OS !== 'web', duration: 85 }).start();
  }, [on, a]);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.item, pressed && { opacity: 0.7 }]} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tab.label} hitSlop={4}>
      <Animated.View style={[s.ic, { transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -2] }) }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 18, backgroundColor: 'rgba(255,255,255,.13)', opacity: a, transform: [{ scaleX: a.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]} />
        <Icon name={tab.icon || 'grid'} size={22} color={on ? '#ffffff' : C.dkSoft} fill={on && (tab.icon === 'home' || tab.icon === 'heart')} width={on ? 2 : 1.7} />
      </Animated.View>
      <Animated.View style={[s.dot, { backgroundColor: C.y, opacity: a, transform: [{ scale: a }] }]} />
    </Pressable>
  );
}

function Main() {
  const { tabs, config } = useApp();
  setPageLinks(config?.pages);
  const insets = useSafeAreaInsets();
  setTabKeys(tabs.map((x) => x.key));
  const list = React.useMemo(
    () =>
      tabs.map((tab) => {
        const sc = SCREENS[tab.key] || [WebTab, { page: 'post' }];
        return { key: tab.key, component: sc[0], params: sc[1] };
      }),
    [tabs]
  );
  return <Navigator tabs={list} screens={PAGES} insetTop={insets.top} insetBottom={insets.bottom} Overlay={Roadblock} renderTabBar={(p) => <TabBar {...p} tabs={tabs} />} />;
}

/** After the set number of days, kindly ask again for location / notifications if they were skipped. */
function ReAsk({ advertising }) {
  const busy = useSheetOpen();
  const app = useApp();
  const { config, onboarded, place, savePlace } = app;
  const [what, setWhat] = useState('');
  const hasPlace = useEffectEvent(() => !!place);
  useEffect(() => {
    if (!onboarded || !config || busy || advertising || Platform.OS === 'web') return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const due = (k, at) => reminderDue(config.reask?.[k], at);
      if (!hasPlace() && (await locationState()) === 'prompt') {
        const at = await store.get('asked_loc', 0);
        if (!cancelled && !hasPlace() && due('location_days', at)) return setWhat('loc');
      }
      if (config.push?.enabled !== false && (await notifState()) === 'prompt') {
        const at = await store.get('asked_push', 0);
        if (!cancelled && due('notifications_days', at)) return setWhat('push');
      }
    }, 4000);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [onboarded, config, busy, advertising]);
  const w = (config && config.welcome) || {};
  const close = async () => {
    await store.set(what === 'loc' ? 'asked_loc' : 'asked_push', Date.now());
    setWhat('');
  };
  const yes = async () => {
    const k = what;
    await close();
    if (k === 'loc') {
      const r = await locate(true);
      if (r.status === 'on') savePlace(r.place);
    } else {
      await askNotifications();
      app.register();
    }
  };
  return (
    <Sheet open={!!what && (what !== 'push' || config?.push?.enabled !== false)} onClose={close} title={what === 'loc' ? w.w2t : w.w3t}>
      <T size={15} color={C.g} center>{what === 'loc' ? w.w2p : w.w3p}</T>
      <Button kind="dk" title={what === 'loc' ? t('Allow location') : t('Turn on notifications')} onPress={yes} style={{ marginTop: 18 }} />
    </Sheet>
  );
}

/** Tapping a notification opens the right screen (and tells the website it was opened). */
function useNotificationTaps(ready) {
  const { deviceId } = useApp();
  useEffect(() => {
    if (!ready || Platform.OS === 'web') return;
    const handle = (resp) => {
      const d = (resp && resp.notification && resp.notification.request && resp.notification.request.content && resp.notification.request.content.data) || {};
      if (d.nid) post('/app/notification/open', { nid: d.nid, device_id: deviceId() }).catch(() => {});
      const go = () => {
        if (!navRef.isReady()) return setTimeout(go, 300);
        if (d.type === 'chat') nav.navigate('tab_chat');
        else if (d.ad_id) nav.navigate('Ad', { id: +d.ad_id });
        else if (d.url || d.app) follow(nav, d.url, d.app);
      };
      go();
    };
    let sub;
    try {
      sub = Notifications.addNotificationResponseReceivedListener(handle);
      Notifications.getLastNotificationResponseAsync().then((r) => r && handle(r)).catch(() => {});
    } catch {
      // Not needed: carry on quietly.
    }
    return () => sub && sub.remove();
  }, [ready, deviceId]);
}

function Root() {
  const [advertising, setAdvertising] = useState(false);
  const app = useApp();
  const insets = useSafeAreaInsets();
  useNotificationTaps(app.ready && app.onboarded);
  const feedback = React.useCallback(() => tapHaptic(true, app.hapticLevel), [app.hapticLevel]);
  if (!app.ready) return <View style={{ flex:1, backgroundColor:C.bg, paddingTop:Math.max(32, insets.top) }}><Loading /></View>;
  return (
    <TapFeedback.Provider value={app.haptics && Platform.OS !== 'web' ? feedback : null}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <StatusBar style={app.scheme === 'dark' ? 'light' : 'dark'} />
        <GlassProvider edges={app.config?.edge_effects}>
          {app.onboarded ? (
            <>
              <RoadblockStatus.Provider value={setAdvertising}>
                <Main />
              </RoadblockStatus.Provider>
              <ReAsk advertising={advertising} />
              <UpdateNotice active={!advertising} />
            </>
          ) : (
            <Onboarding />
          )}
          <PageHost />
        </GlassProvider>
        <ToastHost />
      </View>
    </TapFeedback.Provider>
  );
}

export default function App() {
  // The app opens at once; text switches to Geom as soon as it has loaded.
  const [fonts] = useFonts(FONT_FILES);
  useEffect(() => {
    if (fonts) setFontsReady();
  }, [fonts]);
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 10, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: '100%', paddingHorizontal: 4 },
  pill: { flexDirection: 'row', flexShrink: 1, height: 60, borderRadius: 30, paddingHorizontal: 8, alignItems: 'center' },
  item: { width: 56, flexShrink: 1, borderRadius: 30, height: 60, alignItems: 'center', justifyContent: 'center' },
  ic: { width: 44, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 3 },
  plus: { width: 66, height: 66, borderRadius: 33, alignItems: 'center', justifyContent: 'center', borderWidth: 4 },
});
