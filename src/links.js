// Opening links: ads open inside the app, other pages of the website open inside the app (without the
// website's header and footer), other websites open in the in-app browser or the phone's browser.
import { Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { SITE } from './config';
import { C } from './theme';
import { goTab } from './nav';
import { navRef } from './navigator';

let configured = {};
export function setPageLinks(pages) { configured = pages || {}; }
const host = (u) => {
  const m = /^https?:\/\/([^/?#]+)/i.exec(u || '');
  return m ? m[1].toLowerCase().replace(/^www\./, '') : '';
};
export const isSite = (u) => !!u && host(u) === host(SITE);

/**
 * A website page inside the app (keeps the person in the app). Pages of SajiloWay open in the app's page viewer,
 * without the website's header and footer; other websites open in the in-app browser.
 */
export async function openWeb(url, title) {
  if (!url) return;
  if (!/^https?:/i.test(url)) url = SITE + (url[0] === '/' ? '' : '/') + url;
  if (isSite(url)) {
    const target = route(url);
    if (target && !target.web && navRef.isReady()) return follow(navRef, url);
    if (navRef.isReady()) {
      navRef.push('WebPage', { url, title: title || '' });
      return;
    }
    if (require('./screens/WebPage').showPage(url, title)) return; // welcome screens
  }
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

// Where each website page is when the website does not say (it does since website 1.9.59).
const PAGE_PATHS = { about: '/about/', privacy: '/privacy-policy/', terms: '/terms-of-service/', contact: '/contact/', help: '/help/', advertise: '/advertise/', account: '/account/', post_ad: '/account/#post', promote: '/advertise/' };

/** The address of a website page (about, privacy, terms, contact, help, advertise, account, post_ad, promote). */
export function sitePage(config, key) {
  const p = config && config.pages && config.pages[key];
  return p || SITE + (PAGE_PATHS[key] || '/');
}

/** Optional "app" hint from the dashboard (e.g. "ad:123", "category:45", "search", "post") – used when present. */
function fromHint(hint) {
  if (['privacy','terms','help','faq','contact','advertise','about'].includes(hint)) return infoRoute(hint);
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
    case 'account': return { screen: 'Account', params:{ section:'overview' } };
    case 'saved': return { tab: 'saved' };
    default: return null;
  }
}

/** Work out where a link goes. Returns { screen, params } | { tab } | { web } | { out }. */
function infoRoute(key) {
  return key === 'about' ? { screen: 'About' } : { screen: 'Info', params: { page: key === 'faq' ? 'help' : key } };
}
function pathOf(url) {
  return String(url || '').replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase();
}
export function route(url, hint) {
  if (url && /^\/(?!\/)/.test(url)) url = SITE + url;
  const h = fromHint(hint);
  if (h) return h;
  if (!url) return null;
  if (!isSite(url)) return /^https?:|^tel:|^mailto:/i.test(url) ? { out: url } : null;
  const path = pathOf(url);
  const hash = (url.split('#')[1] || '').split(/[?&/]/)[0].toLowerCase();
  const matches = key => path && (path === pathOf(configured[key]) || path === pathOf(PAGE_PATHS[key]));
  if (hash === 'post' || /^\/(post-ad|post-an-ad|submit-ad)$/.test(path) ||
    (matches('post_ad') && !matches('account'))) return { tab: 'post' };
  for (const key of ['privacy','terms','contact','advertise','help','about']) if (matches(key)) return infoRoute(key);
  const alias = { '/faq': 'help', '/faqs': 'help', '/help-faqs': 'help', '/about-us': 'about', '/contact-us': 'contact', '/privacy': 'privacy', '/terms': 'terms', '/advertise-with-us': 'advertise' }[path];
  if (alias) return infoRoute(alias);
  if (matches('account') || path === '/my-account') {
    if (hash === 'saved') return { tab: 'saved' };
    if (['ads','profile','devices','chat','messages'].includes(hash)) return { screen: 'Account', params: { section: hash === 'messages' ? 'chat' : hash } };
    if (!hash || hash==='overview') return { screen:'Account', params:{section:'overview'} };
    if (hash==='help') return { screen:'Account', params:{section:'help'} };
  }
  if (/[?&]action=(lostpassword|rp|resetpass)/i.test(url)) return { web: url };
  if (matches('signin') || /^\/(login|signup|register|sign-in)$/.test(path)) return { screen: 'Login', params: { mode: /signup|register/.test(url) ? 'up' : 'in' } };
  if (!path && !hash) return { tab: 'home' };
  // (A website ad address has no number in it, so it opens the page; the dashboard's "app" hint "ad:123" opens it in the app.)
  if (/^\/(ads|all-ads|listings)\/?$/.test(path)) return { screen: 'Results', params: {} };
  return { web: url };
}

/** Follow a link from anywhere (banners, announcement, notifications). */
export function follow(nav, url, hint) {
  const r = route(url, hint);
  if (!r) return;
  if (r.screen === 'Results') goTab('search', Object.assign({ key: Date.now() }, r.params));
  else if (r.screen === 'Info' || r.screen === 'Account') nav.push(r.screen, r.params);
  else if (r.screen) nav.navigate(r.screen, r.params);
  else if (r.tab) goTab(r.tab);
  else if (r.web) openWeb(r.web);
  else if (r.out) Linking.openURL(r.out).catch(() => {});
}
