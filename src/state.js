// What the whole app shares: language, signed-in member, the website's app settings, saved ads, city,
// this phone's id and its registration with the website (SajiloWay → Website → App → Phones).
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, AppState, useColorScheme } from 'react-native';
import { applyScheme } from './theme';
import * as Localization from 'expo-localization';
import Constants from 'expo-constants';
import * as store from './storage';
import { setLang } from './i18n';
import { setAuth, get, post } from './api';
import { pushToken, notifState } from './device';
import { APP_VERSION } from './config';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export const TYPES = ['chat', 'my_ads', 'comments', 'saved', 'near', 'news'];
// The app's menu bar (new design): Home · All listings · Post · Saved · Settings.
// The dashboard's menu settings (SajiloWay → Website → App) come back when the design is connected to the website.
const DASHBOARD_TABS = false;
const STD_TABS = [
  { key: 'home', label: 'Home', icon: 'home', on: true },
  { key: 'listings', label: 'All listings', icon: 'listings', on: true },
  { key: 'post', label: 'Post', icon: 'plus', on: true },
  { key: 'saved', label: 'Saved', icon: 'heart', on: true },
  { key: 'settings', label: 'Settings', icon: 'settings', on: true },
];
const STD_TABS_NE = { home: 'होम', listings: 'सबै विज्ञापन', post: 'पोस्ट', saved: 'सेभ', settings: 'सेटिङ' };

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [themeMode, setThemeModeState] = useState('auto'); // 'light' | 'dark' | 'auto' (follows the phone)
  const sys = useColorScheme();
  const scheme = themeMode === 'auto' ? (sys === 'dark' ? 'dark' : 'light') : themeMode;
  applyScheme(scheme); // Before anything is drawn, so every screen gets the right colours.
  const [lang, setLangState] = useState('en');
  const [token, setToken] = useState('');
  const [me, setMe] = useState(null);
  const [config, setConfig] = useState(null);
  const [onboarded, setOnboarded] = useState(true);
  const [saved, setSaved] = useState([]); // ad ids
  const [place, setPlace] = useState(null); // { id, slug, level } from "near me"
  const [notif, setNotif] = useState(() => TYPES.reduce((o, k) => ((o[k] = true), o), {}));
  const ids = useRef({ device: '', guest: '' });
  const cfgAt = useRef(0);

  const signOutLocal = useCallback(async () => {
    setAuth({ token: '' });
    setToken('');
    setMe(null);
    await store.setSecret('token', '');
    await store.set('me', null);
  }, []);

  /* ---------------- start (everything remembered is read at the same time – fast) */
  useEffect(() => {
    (async () => {
      const [l0, tm, device0, guest0, tok, m, ob, sv, pl, n, cEn, cNe] = await Promise.all([
        store.get('lang', null), store.get('theme', 'auto'), store.get('device_id', ''), store.get('guest_key', ''),
        store.getSecret('token'), store.get('me', null), store.get('onboarded', false), store.get('saved', []),
        store.get('place', null), store.get('notif', null), store.get('config_en', null), store.get('config_ne', null),
      ]);
      let l = l0;
      if (!l) {
        const loc = (Localization.getLocales && Localization.getLocales()[0]) || {};
        l = loc.languageCode === 'ne' ? 'ne' : 'en';
      }
      setLang(l);
      setLangState(l);
      setThemeModeState(['light', 'dark', 'auto'].indexOf(tm) > -1 ? tm : 'auto');
      let device = device0;
      if (!device) {
        device = 'sw' + store.randomId(30);
        store.set('device_id', device);
      }
      let guest = guest0;
      if (!/^[a-f0-9]{40}$/.test(guest || '')) {
        guest = store.randomId(40, true);
        store.set('guest_key', guest);
      }
      ids.current = { device, guest };
      setAuth({ token: tok || '', guest, onSignedOut: signOutLocal });
      setToken(tok || '');
      setMe(m);
      setOnboarded(!!ob);
      setSaved(sv || []);
      setPlace(pl);
      if (n) setNotif(n);
      const c = l === 'ne' ? cNe : cEn;
      if (c) setConfig(c);
      setReady(true);
    })();
  }, [signOutLocal]);

  /* ---------------- the website's app settings (SajiloWay → Website → App) */
  const loadConfig = useCallback(async (force) => {
    if (!force && Date.now() - cfgAt.current < 5 * 60 * 1000) return;
    try {
      const c = await get('/app/config');
      cfgAt.current = Date.now();
      setConfig(c);
      store.set('config_' + (c && lang), c);
    } catch (e) {
      // Not needed: carry on quietly.
    }
  }, [lang]);

  useEffect(() => {
    if (!ready) return;
    loadConfig(true);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') loadConfig(false); // Back in the app: newer settings after 5 minutes.
    });
    return () => sub.remove();
  }, [ready, lang, loadConfig]);

  /* ---------------- member */
  const refreshMe = useCallback(async () => {
    if (!token) return null;
    try {
      const m = await get('/me');
      setMe(m);
      store.set('me', m);
      return m;
    } catch (e) {
      return null;
    }
  }, [token]);

  useEffect(() => {
    if (ready && token) refreshMe();
  }, [ready, token, refreshMe]);

  /** After sign-in / sign-up: keep the pass safely, take the guest's saved ads into the account. */
  const signedIn = useCallback(async (tok, m) => {
    setAuth({ token: tok });
    setToken(tok);
    setMe(m || null);
    await store.setSecret('token', tok);
    await store.set('me', m || null);
    const local = await store.get('saved', []);
    try {
      const r = await post('/me/saved', { ids: local });
      if (r && r.ids) {
        setSaved(r.ids);
        store.set('saved', r.ids);
      }
    } catch (e) {
      // Not needed: carry on quietly.
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await post('/app/signout', {});
    } catch (e) {
      // Not needed: carry on quietly.
    }
    await signOutLocal();
  }, [signOutLocal]);

  /* ---------------- saved ads (members: on the account; guests: on this phone) */
  useEffect(() => {
    if (!ready || !token) return;
    post('/me/saved', {})
      .then((r) => {
        if (r && r.ids) {
          setSaved(r.ids);
          store.set('saved', r.ids);
        }
      })
      .catch(() => {});
  }, [ready, token]);

  const isSaved = useCallback((id) => saved.indexOf(+id) > -1, [saved]);
  const toggleSaved = useCallback(
    async (id) => {
      id = +id;
      const on = saved.indexOf(id) < 0;
      const next = on ? saved.concat([id]) : saved.filter((x) => x !== id);
      setSaved(next);
      store.set('saved', next);
      if (token) {
        try {
          const r = await post('/me/saved', on ? { ids: [id] } : { remove: [id] });
          if (r && r.ids) {
            setSaved(r.ids);
            store.set('saved', r.ids);
          }
        } catch (e) {
          // Not needed: carry on quietly.
        }
      }
      return on;
    },
    [saved, token]
  );

  /* ---------------- language */
  const changeLang = useCallback(async (l) => {
    l = l === 'ne' ? 'ne' : 'en';
    setLang(l);
    setLangState(l);
    await store.set('lang', l);
    const c = await store.get('config_' + l, null);
    if (c) setConfig(c);
    cfgAt.current = 0;
  }, []);

  /* ---------------- this phone, registered with the website */
  const regTimer = useRef(null);
  const register = useCallback(() => {
    if (regTimer.current) clearTimeout(regTimer.current);
    regTimer.current = setTimeout(async () => {
      try {
        const push = (await notifState()) === 'granted' ? await pushToken() : '';
        await post('/app/device', {
          device_id: ids.current.device,
          push_token: push,
          platform: Platform.OS === 'ios' ? 'ios' : 'android',
          app_version: (Constants.expoConfig && Constants.expoConfig.version) || APP_VERSION,
          os_version: String(Platform.Version || ''),
          lang,
          loc_id: place ? place.id : 0,
          notif,
          saved: token ? undefined : saved,
        });
      } catch (e) {
        // Not needed: carry on quietly.
      }
    }, 1200);
  }, [lang, place, notif, token, saved]);

  useEffect(() => {
    if (ready && Platform.OS !== 'web') register();
  }, [ready, lang, place, notif, token, register]);

  const setNotifPrefs = useCallback(async (n) => {
    setNotif(n);
    await store.set('notif', n);
  }, []);

  const finishOnboarding = useCallback(async () => {
    setOnboarded(true);
    await store.set('onboarded', true);
  }, []);

  const setThemeMode = useCallback(async (m) => {
    setThemeModeState(m);
    await store.set('theme', m);
  }, []);

  const savePlace = useCallback(async (p) => {
    setPlace(p);
    await store.set('place', p);
  }, []);

  /** Bottom bar tabs: from the dashboard, else the standard bar. */
  const tabs = useMemo(() => {
    const list = DASHBOARD_TABS && config && Array.isArray(config.tabs) && config.tabs.filter((x) => x && x.on).length >= 3 ? config.tabs.filter((x) => x.on) : STD_TABS.map((x) => Object.assign({}, x, { label: lang === 'ne' ? STD_TABS_NE[x.key] : x.label }));
    return list;
  }, [config, lang]);

  const value = {
    ready, lang, changeLang, scheme, themeMode, setThemeMode, token, me, refreshMe, signedIn, signOut, config, loadConfig, tabs,
    onboarded, finishOnboarding, saved, isSaved, toggleSaved, place, savePlace, notif, setNotifPrefs, register,
    deviceId: () => ids.current.device,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
