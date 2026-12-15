// SajiloWay app – start here.
// Screens, the bottom bar (set in SajiloWay → Website → App → Settings), notification taps and re-asking.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { AppProvider, useApp } from './src/state';
import { C } from './src/theme';
import { t } from './src/i18n';
import { post } from './src/api';
import { follow } from './src/links';
import { navRef, nav, setTabKeys } from './src/nav';
import { locationState, notifState, locate, askNotifications } from './src/device';
import * as store from './src/storage';
import { Button, Icon, Loading, T, ToastHost } from './src/ui';
import Sheet from './src/ui/Sheet';
import Home from './src/screens/Home';
import Search from './src/screens/Search';
import Ad from './src/screens/Ad';
import Account from './src/screens/Account';
import Saved from './src/screens/Saved';
import Categories from './src/screens/Categories';
import WebTab from './src/screens/WebTab';
import Onboarding from './src/screens/Onboarding';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const SCREENS = {
  home: [Home],
  search: [Search],
  post: [WebTab, { page: 'post' }],
  chat: [WebTab, { page: 'chat' }],
  account: [Account],
  saved: [Saved],
  map: [WebTab, { page: 'map' }],
  myads: [WebTab, { page: 'myads' }],
};

/** The bottom bar: a yellow pill slides to the chosen tab; "Post" is a round yellow button. */
function TabBar({ state, navigation, tabs }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const barW = Math.min(width, 640);
  const n = state.routes.length;
  const itemW = barW / n;
  const x = useRef(new Animated.Value(state.index * itemW)).current;
  useEffect(() => {
    Animated.spring(x, { toValue: state.index * itemW, useNativeDriver: Platform.OS !== 'web', speed: 18, bounciness: 6 }).start();
  }, [state.index, itemW, x]);
  const activeKey = state.routes[state.index].name.replace('tab_', '');
  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={{ width: barW, alignSelf: 'center', flexDirection: 'row' }}>
        {activeKey !== 'post' ? (
          <Animated.View pointerEvents="none" style={[s.pill, { width: Math.min(64, itemW - 8), left: (itemW - Math.min(64, itemW - 8)) / 2, transform: [{ translateX: x }] }]} />
        ) : null}
        {state.routes.map((r, i) => {
          const key = r.name.replace('tab_', '');
          const tab = tabs.find((x) => x.key === key) || {};
          const on = state.index === i;
          const press = () => {
            const e = navigation.emit({ type: 'tabPress', target: r.key, canPreventDefault: true });
            if (!on && !e.defaultPrevented) navigation.navigate(r.name);
          };
          const big = key === 'post';
          return (
            <Pressable key={r.key} onPress={press} style={s.item} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tab.label}>
              {big ? (
                <View style={s.post}>
                  <Icon name={tab.icon || 'plus'} size={24} width={2.2} />
                </View>
              ) : (
                <View style={s.icWrap}>
                  <Icon name={tab.icon || 'grid'} size={23} width={on ? 2 : 1.7} />
                </View>
              )}
              <T w={on ? 's' : 'm'} size={11} color={on ? C.k : C.g} lines={1} style={{ marginTop: big ? 2 : 3 }}>
                {tab.label}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function MainTabs() {
  const { tabs } = useApp();
  // A different set of tabs from the dashboard rebuilds the bar (key).
  const sig = tabs.map((x) => x.key).join(',');
  setTabKeys(tabs.map((x) => x.key));
  return (
    <Tabs.Navigator key={sig} tabBar={(p) => <TabBar {...p} tabs={tabs} />} screenOptions={{ headerShown: false, lazy: true }} backBehavior="history">
      {tabs.map((tab) => {
        const sc = SCREENS[tab.key] || [WebTab, { page: 'post' }];
        return <Tabs.Screen key={tab.key} name={'tab_' + tab.key} component={sc[0]} initialParams={sc[1]} />;
      })}
    </Tabs.Navigator>
  );
}

/** After the set number of days, kindly ask again for location / notifications if they were skipped. */
function ReAsk() {
  const app = useApp();
  const { config, onboarded, place, savePlace } = app;
  const [what, setWhat] = useState('');
  useEffect(() => {
    if (!onboarded || !config || Platform.OS === 'web') return;
    const timer = setTimeout(async () => {
      const days = (k) => Math.max(1, (config.reask && config.reask[k]) || 7) * 86400000;
      if (!place && (await locationState()) === 'prompt') {
        const at = await store.get('asked_loc', 0);
        if (Date.now() - at > days('location_days')) return setWhat('loc');
      }
      if ((await notifState()) === 'prompt') {
        const at = await store.get('asked_push', 0);
        if (Date.now() - at > days('notifications_days')) return setWhat('push');
      }
    }, 4000);
    return () => clearTimeout(timer);
  }, [onboarded, config]); // eslint-disable-line react-hooks/exhaustive-deps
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
    <Sheet open={!!what} onClose={close} title={what === 'loc' ? w.w2t : w.w3t}>
      <T size={15} color={C.g}>{what === 'loc' ? w.w2p : w.w3p}</T>
      <View style={{ gap: 8, marginTop: 18, marginBottom: 8 }}>
        <Button kind="k" title={what === 'loc' ? t('Allow location') : t('Turn on notifications')} onPress={yes} />
        <Button kind="link" title={t('Not now')} onPress={close} />
      </View>
    </Sheet>
  );
}

/** Tapping a notification opens the right screen (and tells the website it was opened). */
function useNotificationTaps(ready) {
  const app = useApp();
  useEffect(() => {
    if (!ready || Platform.OS === 'web') return;
    const handle = (resp) => {
      const d = (resp && resp.notification && resp.notification.request && resp.notification.request.content && resp.notification.request.content.data) || {};
      if (d.nid) post('/app/notification/open', { nid: d.nid, device_id: app.deviceId() }).catch(() => {});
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
    } catch (e) {
      // Not needed: carry on quietly.
    }
    return () => sub && sub.remove();
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
}

function Root() {
  const app = useApp();
  useNotificationTaps(app.ready && app.onboarded);
  if (!app.ready) return <Loading style={{ backgroundColor: C.bg }} />;
  if (!app.onboarded) return <Onboarding />;
  return (
    <>
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="Ad" component={Ad} />
        <Stack.Screen name="Saved" component={Saved} />
        <Stack.Screen name="Categories" component={Categories} />
        {Object.keys(SCREENS).map((k) => (
          <Stack.Screen key={k} name={'S_' + k} component={SCREENS[k][0]} initialParams={Object.assign({ stacked: 1 }, SCREENS[k][1])} />
        ))}
      </Stack.Navigator>
      <ReAsk />
    </>
  );
}

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: C.bg, primary: C.k, card: C.card, text: C.k, border: C.line } };

export default function App() {
  const [fonts] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const [late, setLate] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setLate(true), 2500); // Never wait long for the font: carry on with the phone's font.
    return () => clearTimeout(id);
  }, []);
  if (!fonts && !late) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <SafeAreaProvider>
      <AppProvider>
        <NavigationContainer ref={navRef} theme={theme}>
          <StatusBar style="dark" />
          <Root />
        </NavigationContainer>
        <ToastHost />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  bar: { backgroundColor: 'rgba(255,255,255,.98)', borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 50 },
  pill: { position: 'absolute', top: 0, height: 32, borderRadius: 16, backgroundColor: C.y },
  icWrap: { height: 32, alignItems: 'center', justifyContent: 'center' },
  post: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.y, alignItems: 'center', justifyContent: 'center', marginTop: -10, borderWidth: 3, borderColor: '#fff' },
});
