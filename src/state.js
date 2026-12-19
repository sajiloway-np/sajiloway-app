// What the whole app shares: language, signed-in member, the website's app settings, saved ads, city,
// this phone's id and its registration with the website (SajiloWay → Website → App → Phones).
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, AppState, useColorScheme } from 'react-native';
import { applyScheme } from './theme';
import * as Localization from 'expo-localization';
import Constants from 'expo-constants';
import * as store from './storage';
import { HAPTIC_LEVELS, tapHaptic } from './haptics';
import { setLang, t } from './i18n';
import { setAuth, get, post } from './api';
import { pushToken, notifState } from './device';
import { APP_VERSION } from './config';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

// Poll only while the user is looking at the totals, and pause in background.
export function useAccountBadges(active) {
  const { token, refreshBadges } = useApp();
  useEffect(() => {
    if (!active || !token) return;
    const timer = setInterval(() => {
      if (AppState.currentState !== 'background' && !(typeof document !== 'undefined' && document.hidden)) refreshBadges();
    }, 5000);
    return () => clearInterval(timer);
  }, [active, token, refreshBadges]);
}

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
  const [meError, setMeError] = useState('');
  const badgeVersion = useRef(0);
  const badgeRead = useRef(null);
  const pendingCounts = useRef({});
  // Use translated copy immediately, even when the other language is still loading.
  const [configs, setConfigs] = useState({});
  const config = configs[lang] || null;
  const [onboarded, setOnboarded] = useState(true);
  const [loginAfterSkip, setLoginAfterSkip] = useState(false);
  const [saved, setSaved] = useState([]); // ad ids
  const [place, setPlace] = useState(null); // { id, slug, level } from "near me"
  const [notif, setNotif] = useState(() => TYPES.reduce((o, k) => ((o[k] = true), o), {}));
  const ids = useRef({ device: '', guest: '' });
  const deviceId = useCallback(() => ids.current.device, []);
  const cfgAt = useRef({});
  const cfgRequest = useRef({});
  const session = useRef('');
  const pending = useRef(null);
  const [options,setOptions] = useState(null);
  const memberOptions = options?.token === token && options.lang === lang ? options.data : null;
  const [savedCards, cards] = useState(null);
  const [savedError, savedFail] = useState('');
  const [adsVersion, invalidateAds] = useState(0);
  const savedRef = useRef([]);
  const queue = useRef(Promise.resolve(false));
  const sequence = useRef(0);
  const reading = useRef(null);
  const commitSaved = useCallback(ids => {
    savedRef.current = ids;
    setSaved(ids);
    store.set('saved',ids);
  }, []);
  const mergeGuest = useRef(false);
  const [haptics, setHaptics] = useState(true);
  const [hapticLevel, setHapticLevel] = useState('default');
  const changeHaptics = value => {
    setHaptics(value);
    store.set('haptics', value);
  };
  const changeHapticLevel = level => {
    if (!haptics || !HAPTIC_LEVELS.includes(level)) return;
    setHapticLevel(level);
    store.set('hapticLevel', level);
    tapHaptic(haptics, level);
  };

  const signOutLocal = useCallback(async () => {
    session.current = '';
    pending.current = null;
    badgeRead.current = null;
    setMeError('');
    setAuth({ token: '' });
    setOptions(null);
    setToken('');
    setMe(null);
    ++sequence.current; reading.current = null; cards(null); savedFail(''); commitSaved([]);
    await store.setSecret('token', '');
    await store.set('me', null);
  }, [commitSaved]);

  /* ---------------- start (everything remembered is read at the same time – fast) */
  useEffect(() => {
    (async () => {
      const [l0, tm, device0, guest0, tok, m, ob, sv, pl, n, cEn, cNe, feedback, level] = await Promise.all([
        store.get('lang', null), store.get('theme', 'auto'), store.get('device_id', ''), store.get('guest_key', ''),
        store.getSecret('token'), store.get('me', null), store.get('onboarded', false), store.get('saved', []),
        store.get('place', null), store.get('notif', null), store.get('config_en', null), store.get('config_ne', null),
        store.get('haptics', true), store.get('hapticLevel', 'default'),
      ]);
      let l = l0;
      if (!l) {
        l = Localization.getLocales?.()[0]?.languageCode === 'ne' ? 'ne' : 'en';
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
      session.current = tok || '';
      setHaptics(feedback !== false);
      setHapticLevel(HAPTIC_LEVELS.includes(level) ? level : 'default');
      setToken(tok || '');
      setMe(tok ? m : null);
      setOnboarded(!!ob);
      savedRef.current = (sv || []).map(Number); setSaved(savedRef.current);
      setPlace(pl);
      if (n) setNotif(n);
      setConfigs({ en: cEn, ne: cNe });
      setReady(true);
    })();
  }, [signOutLocal]);

  /* ---------------- the website's app settings (SajiloWay → Website → App) */
  const loadConfig = useCallback(async (force) => {
    if (!force && Date.now() - (cfgAt.current[lang] || 0) < 5 * 60 * 1000) return;
    const request = get('/app/config', null, { fresh: !!force });
    cfgRequest.current[lang] = request;
    return request.then(c => {
      if (!c || cfgRequest.current[lang] !== request) return;
      cfgAt.current[lang] = Date.now();
      setConfigs(prev => ({ ...prev, [lang]: c }));
      store.set('config_' + lang, c);
    }).catch(() => { /* Keep the cached settings offline. */ });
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
  // One active profile read per session. A save supersedes an older background read.
  const readProfile = useCallback((force = false) => {
    if (!token || session.current !== token) return Promise.resolve(null);
    if (!force && pending.current) return pending.current;
    ++badgeVersion.current;
    pendingCounts.current = {};
    const task = get('/me',null,{fresh:!!force}).then(m => {
      if (session.current !== token || pending.current !== task) return null;
      if (!m?.me) throw new Error(t('Something went wrong. Please try again.'));
      // While /me was in flight a newer ad list or chat may have arrived.
      const fresh = { ...m, counts: { ...m.counts, ...pendingCounts.current } };
      setMe(fresh);
      store.set('me', fresh);
      return fresh;
    }).catch(error => {
      if (session.current === token && pending.current === task) setMeError(error.message || t('Something went wrong. Please try again.'));
      return null;
    }).finally(() => {
      if (pending.current === task) pending.current = null;
    });
    pending.current = task;
    return task;
  }, [token]);

  // Only explicit refreshes or profile edits need to clear an existing error.
  // The initial session read starts with the clean state set at sign-in.
  const refreshMe = useCallback((force = false, updated) => {
    if (token && session.current === token) {
      if (updated) setMe(old => ({ ...old, me: updated }));
      if (force || !pending.current) setMeError('');
    }
    return readProfile(force);
  }, [token, readProfile]);

  const updateCounts = useCallback(patch => {
    if (!token || session.current !== token) return;
    ++badgeVersion.current;
    if (pending.current) Object.assign(pendingCounts.current, patch);
    setMe(prev => {
      if (!prev?.me || Object.keys(patch).every(k => prev.counts?.[k] === patch[k])) return prev;
      return { ...prev, counts: { ...prev.counts, ...patch } };
    });
  }, [token]);

  const refreshBadges = useCallback(async () => {
    if (!token || session.current !== token || pending.current || badgeRead.current) return;
    const revision = badgeVersion.current;
    const request = get('/me/badges');
    badgeRead.current = request;
    try {
      const result = await request;
      if (revision !== badgeVersion.current || session.current !== token || !result?.ads) return;
      const patch = { ...result.ads };
      if (Number.isInteger(result.unread)) patch.unread = result.unread;
      updateCounts(patch);
    } catch { /* Preserve the last good totals until the next check. */ }
    finally { if (badgeRead.current === request) badgeRead.current = null; }
  }, [token, updateCounts]);

  useEffect(() => {
    if (!ready || !token) return;
    readProfile();
    const resume = () => refreshMe();
    const sub = AppState.addEventListener('change', s => { if (s === 'active') resume(); });
    if (Platform.OS === 'web') window.addEventListener('focus', resume);
    return () => {
      sub.remove();
      if (Platform.OS === 'web') window.removeEventListener('focus', resume);
    };
  }, [ready, token, readProfile, refreshMe]);

  const signedIn = useCallback(async (tok, m) => {
    mergeGuest.current = true;
    session.current = tok;
    pending.current = null;
    badgeRead.current = null;
    setMeError('');
    setAuth({ token: tok });
    setToken(tok);
    setMe(m || null);
    await Promise.all([store.setSecret('token', tok), store.set('me', m || null)]);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await post('/app/signout', {});
    } catch {
      // Not needed: carry on quietly.
    }
    await signOutLocal();
  }, [signOutLocal]);

  const optionsRequest = useRef(null);
  const refreshOptions = useCallback(async () => {
    if (!token || session.current !== token) return;
    const request = get('/me/app-options', null, { timeout: 6500, fresh: true });
    optionsRequest.current = request;
    return request.then(data => {
      if (request === optionsRequest.current && session.current === token)
        setOptions({ token, lang, data: data?.i18n ? data : false });
    }).catch(() => {
      // Do not remove existing topics or form options on a transient failure.
      if (request === optionsRequest.current && session.current === token)
        setOptions(old => old?.token === token && old.lang === lang ? old : { token, lang, data: false });
    });
  }, [token, lang]);
  useEffect(() => {
    refreshOptions();
    return () => { optionsRequest.current = null; };
  }, [refreshOptions]);

  // Apply taps immediately, serialize website mutations and ignore superseded responses.
  const syncSaved = useCallback((change, force = false) => {
    if (!token || token !== session.current) return Promise.resolve(false);
    if (!change && !force && reading.current) return reading.current;
    const version = ++sequence.current;
    const current = () => session.current === token && version === sequence.current;
    const task = queue.current.then(async () => {
      if (session.current !== token) return false;
      const apply = result => {
        if (!Array.isArray(result?.ids)) throw new Error('Saved ads unavailable');
        if (current()) {
          commitSaved(result.ids.map(Number));
          cards(result.cards || []);
          savedFail('');
        }
      };
      try {
        apply(await post('/me/saved', change || {}));
        return true;
      } catch (e) {
        if (change && current()) {
          try { apply(await post('/me/saved', {})); } catch { savedFail(e.message); }
        } else if (current()) savedFail(e.message);
        return false;
      }
    });
    queue.current = reading.current = task;
    task.finally(() => { if (reading.current === task) reading.current = null; });
    return task;
  }, [token, commitSaved]);
  useEffect(() => {
    if (!ready || !token) return;
    const local = mergeGuest.current ? savedRef.current : [];
    mergeGuest.current = false;
    syncSaved(local.length ? { ids:local } : undefined);
    const resume = () => syncSaved();
    const sub = AppState.addEventListener('change', s => { if (s === 'active') resume(); });
    if (Platform.OS === 'web') window.addEventListener('focus',resume);
    return () => {
      sub.remove();
      if (Platform.OS === 'web') window.removeEventListener('focus',resume);
    };
  }, [ready, token, lang, syncSaved]);
  // The companion plugin exposes a small read-only response for visible sessions.
  useEffect(()=>{
    if (!token) return;
    let stopped=false, busy=false;
    const timer=setInterval(async()=>{
      if (busy || reading.current || AppState.currentState==='background' || (typeof document!=='undefined' && document.hidden)) return;
      busy=true;
      try {
        const r=await get('/me/saved',{ids_only:1});
        if (!stopped && !reading.current && r.ids.join(',')!==savedRef.current.join(',')) await syncSaved();
      } catch(e) { if(e.status===404) clearInterval(timer); }
      finally { busy=false; }
    },5000);
    return ()=>{ stopped=true;clearInterval(timer); };
  },[token,syncSaved]);
  const refreshAccount = useCallback(async () => {
    if (!token) return loadConfig(true);
    const [profile, synced] = await Promise.all([refreshMe(true), syncSaved(null, true)]);
    if (session.current === token && (!profile || !synced)) throw new Error(t('Something went wrong. Please try again.'));
  }, [token, refreshMe, syncSaved, loadConfig]);
  const isSaved = useCallback(id => saved.includes(+id), [saved]);
  const toggleSaved = useCallback(async id => {
    id = +id;
    const prev = savedRef.current, on = !prev.includes(id);
    commitSaved(on ? [...prev,id] : prev.filter(x => x !== id));
    if (token && !(await syncSaved(on ? {ids:[id]} : {remove:[id]}))) return null;
    return on;
  }, [commitSaved, token, syncSaved]);
  const adsChanged = useCallback(row => {
    if (row) setMe(old => old && ({ ...old, recent:[row,...(old.recent || []).filter(a => a.id !== row.id)].slice(0,4) }));
    invalidateAds(n => n+1);
    refreshMe(true);
  }, [refreshMe]);

  /* ---------------- language */
  const changeLang = useCallback(async (l) => {
    l = l === 'ne' ? 'ne' : 'en';
    setLang(l);
    setLangState(l);
    await store.set('lang', l);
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
      } catch {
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

  const skipOnboarding = useCallback(() => {
    // Defer both permission reminders as if the user chose "Not now".
    // Only the current visit to Home should receive the login prompt.
    const now = Date.now();
    store.set('asked_loc', now);
    store.set('asked_push', now);
    setLoginAfterSkip(true);
    finishOnboarding();
  }, [finishOnboarding]);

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

  // Saved IDs can outlive unpublished listings. Count only cards the Saved
  // screen can show, including removals while their request is in flight.
  const savedCount = useMemo(() => {
    if (!token) return saved.length;
    if (!savedCards) return savedError ? '—' : null;
    const selected = new Set(saved);
    return savedCards.filter(c => selected.has(+c.id)).length;
  }, [saved, savedCards, savedError, token]);
  const counts = me?.counts;
  const totals = {
    ads: counts?.all ?? ['publish','pending','draft','umc_rejected','umc_expired','umc_archived']
      .reduce((sum,key) => sum + Number(counts?.[key] || 0), 0),
    saved: savedCount,
    unread: counts?.unread ?? 0,
  };
  const value = {
    totals, updateCounts, refreshBadges, refreshAccount, refreshOptions, meError,
    haptics, changeHaptics, hapticLevel, changeHapticLevel,
    ready, lang, changeLang, scheme, themeMode, setThemeMode, token, me, refreshMe, signedIn, signOut, config, loadConfig, tabs,
    onboarded, finishOnboarding, skipOnboarding, loginAfterSkip, setLoginAfterSkip,
    saved, memberOptions, savedCards, savedError, syncSaved, adsVersion, adsChanged, isSaved, toggleSaved, place, savePlace, notif, setNotifPrefs, register,
    deviceId,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
