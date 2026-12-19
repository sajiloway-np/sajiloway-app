// Opening links: ads open inside the app, other pages of the website open inside the app (without the
// website's header and footer), other websites open in the in-app browser or the phone's browser.
import { Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { SITE } from './config';
import { hasSession } from './api';
import { PAGE_PATHS, routeLink, sameSite } from './linkRoutes';
import { C } from './theme';
import { goTab } from './nav';
import { navRef } from './navigator';

let configured = {};
export function setPageLinks(pages) { configured = pages || {}; }
export const isSite = url => sameSite(url, SITE);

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
  } catch {
    try {
      await Linking.openURL(url);
    } catch {
      // Not needed: carry on quietly.
    }
  }
}

/** The address of a website page (about, privacy, terms, contact, help, advertise, account, post_ad, promote). */
export function sitePage(config, key) {
  const p = config && config.pages && config.pages[key];
  return p || SITE + (PAGE_PATHS[key] || '/');
}

export function route(url, hint = undefined) {
  return routeLink(url, hint, SITE, configured, hasSession());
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
