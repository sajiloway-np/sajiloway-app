// SajiloWay app – where the website is.
// The app always talks to the live website. (When the app is tested in a web browser on the test computer,
// it talks to the website it is opened from.)
import { Platform } from 'react-native';

const LIVE = 'https://sajiloway.com';

function site() {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location && /^(127\.0\.0\.1|localhost)$/.test(window.location.hostname)) {
    // Testing on the test computer: the test website (or the one named for the test).
    try {
      const t = window.localStorage.getItem('sw_site');
      if (t) return t;
    } catch (e) {
      // Not needed: carry on quietly.
    }
    return window.location.origin;
  }
  return LIVE;
}

export const SITE = site();
export const API = SITE + '/wp-json/umc/v1';
export const APP_VERSION = '0.1.0';
