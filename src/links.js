// Opening links: ads open inside the app, other pages of the website open in an in-app browser
// (until those parts move into the app), other websites open in the phone's browser.
import { Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { SITE } from './config';
import { C } from './theme';
import { goTab } from './nav';

const host = (u) => {
  const m = /^https?:\/\/([^/?#]+)/i.exec(u || '');
  return m ? m[1].toLowerCase().replace(/^www\./, '') : '';
};
export const isSite = (u) => !!u && host(u) === host(SITE);

/** The website page inside the app (keeps the person in the app). */
export async function openWeb(url) {
  if (!url) return;
  if (!/^https?:/i.test(url)) url = SITE + (url[0] === '/' ? '' : '/') + url;
  try {
    await WebBrowser.openBrowserAsync(url, { toolbarColor: C.bg, controlsColor: C.k, dismissButtonStyle: 'close', presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET });
  } catch (e) {
    try {
      await Linking.openURL(url);
    } catch (e2) {
      // Not needed: carry on quietly.
    }
  }
}

/** Optional "app" hint from the dashboard (e.g. "ad:123", "category:45", "search", "post") – used when present. */
function fromHint(hint) {
  const m = /^([a-z_]+)(?::(\d+))?$/.exec(String(hint || '').trim());
  if (!m) return null;
  const id = m[2] ? +m[2] : 0;
  switch (m[1]) {
    case 'ad': return id ? { screen: 'Ad', params: { id } } : null;
    case 'category': return id ? { screen: 'Results', params: { cat: id } } : null;
    case 'location': return id ? { screen: 'Results', params: { loc: id } } : null;
    case 'search': return { screen: 'Results', params: {} };
    case 'home': return { tab: 'home' };
    case 'post': return { tab: 'post' };
    case 'chat': return { tab: 'chat' };
    case 'account': return { tab: 'account' };
    case 'saved': return { screen: 'Saved', params: {} };
    default: return null;
  }
}

/** Work out where a link goes. Returns { screen, params } | { tab } | { web } | { out }. */
export function route(url, hint) {
  const h = fromHint(hint);
  if (h) return h;
  if (!url) return null;
  if (!isSite(url)) return /^https?:|^tel:|^mailto:/i.test(url) ? { out: url } : null;
  const path = url.replace(/^https?:\/\/[^/]+/i, '').replace(/[?#].*$/, '');
  // (A website ad address has no number in it, so it opens the page; the dashboard's "app" hint "ad:123" opens it in the app.)
  if (/^\/(ads|all-ads|listings)\/?$/.test(path)) return { screen: 'Results', params: {} };
  return { web: url };
}

/** Follow a link from anywhere (banners, announcement, notifications). */
export function follow(nav, url, hint) {
  const r = route(url, hint);
  if (!r) return;
  if (r.screen === 'Results') goTab('search', Object.assign({ key: Date.now() }, r.params));
  else if (r.screen) nav.navigate(r.screen, r.params);
  else if (r.tab) goTab(r.tab);
  else if (r.web) openWeb(r.web);
  else if (r.out) Linking.openURL(r.out).catch(() => {});
}
