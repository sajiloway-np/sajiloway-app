// Moving between screens from anywhere. A part that is not in the bottom bar (the dashboard decides the bar)
// opens as a normal page with a back button instead.
import { navRef } from './navigator';

export { navRef };
let TAB_KEYS = [];
export function setTabKeys(keys) {
  TAB_KEYS = keys;
}

/** goTab('search', { cat: 4 }) */
const ALIAS = { search: 'listings', account: 'settings' }; // older names → the new menu
export function goTab(key, params) {
  if (!navRef.isReady()) return;
  if (TAB_KEYS.indexOf(key) < 0 && ALIAS[key] && TAB_KEYS.indexOf(ALIAS[key]) > -1) key = ALIAS[key];
  if (TAB_KEYS.indexOf(key) > -1) navRef.navigate('tab_' + key, params);
  else navRef.navigate('S_' + key, Object.assign({ stacked: 1 }, params));
}

export function go(screen, params) {
  if (!navRef.isReady()) return;
  if (screen.indexOf('tab_') === 0) return goTab(screen.slice(4), params);
  if (screen === 'Results') return goTab('search', Object.assign({ key: Date.now() }, params));
  navRef.navigate(screen, params);
}

/** A navigation object for helpers (links, notifications). */
export const nav = { navigate: go, push: (s, p) => navRef.isReady() && navRef.push(s, p) };
