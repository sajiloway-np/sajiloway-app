// The phone's location (only when the person allows it) and notifications.
import { Platform, Linking } from 'react-native';
import * as Location from 'expo-location';
import {
  AndroidImportance, getExpoPushTokenAsync, getPermissionsAsync, requestPermissionsAsync,
  scheduleNotificationAsync, setNotificationChannelAsync, setNotificationHandler,
} from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { get } from './api';

/* ---------------------------------------------------------------- location */

function km(a, b, c, d) {
  const r = Math.PI / 180;
  const x = Math.sin(((c - a) * r) / 2);
  const y = Math.sin(((d - b) * r) / 2);
  return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y));
}
const inNepal = (lat, lng) => lat > 26.2 && lat < 30.6 && lng > 79.9 && lng < 88.4;

let PLACES = null;
async function places() {
  if (!PLACES) {
    const j = await get('/map/places');
    PLACES = (j && j.p) || [];
  }
  return PLACES;
}

/** Nearest place of the given levels ('c' city, 'a' area) within max km (same rules as the website's "Near me"). */
function nearest(ps, lat, lng, levels, max) {
  let best = null;
  let bd = Infinity;
  ps.forEach((x) => {
    if (levels.indexOf(x[2]) < 0) return;
    const k = km(lat, lng, x[4], x[5]);
    if (k < bd) {
      bd = k;
      best = x;
    }
  });
  return best && bd <= max ? { id: best[0], slug: best[1], level: best[2], parent: best[3], km: bd } : null;
}

export async function locationState() {
  try {
    const p = await Location.getForegroundPermissionsAsync();
    return p.status === 'granted' ? 'granted' : p.canAskAgain === false ? 'denied' : 'prompt';
  } catch {
    return 'prompt';
  }
}

/**
 * Ask (only after a tap) and find the nearest area / city.
 * Resolves { status: 'on' | 'denied' | 'out' | 'fail', place }.
 */
export async function locate(ask = true) {
  try {
    let perm = await Location.getForegroundPermissionsAsync();
    if (perm.status !== 'granted' && ask) perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return { status: 'denied' };
    let pos = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 });
    if (!pos) pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const { latitude: lat, longitude: lng } = pos.coords;
    if (!inNepal(lat, lng)) return { status: 'out' };
    const ps = await places();
    const place = nearest(ps, lat, lng, ['a'], 6) || nearest(ps, lat, lng, ['c'], 80);
    return place ? { status: 'on', place } : { status: 'out' };
  } catch {
    return { status: 'fail' };
  }
}

/* ---------------------------------------------------------------- notifications */

// Show notifications also while the app is open.
try {
  setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
} catch {
  // Not needed: carry on quietly.
}

export async function notifState() {
  try {
    const p = await getPermissionsAsync();
    return p.status === 'granted' ? 'granted' : p.canAskAgain === false ? 'denied' : 'prompt';
  } catch {
    return 'prompt';
  }
}

/** Ask (only after a tap). Resolves 'granted' | 'denied' | 'prompt'. */
export async function askNotifications() {
  try {
    if (Platform.OS === 'android') {
      await setNotificationChannelAsync('default', { name: 'SajiloWay', importance: AndroidImportance.HIGH, sound: 'default' });
    }
    const p = await requestPermissionsAsync();
    return p.status === 'granted' ? 'granted' : p.canAskAgain === false ? 'denied' : 'prompt';
  } catch {
    return 'prompt';
  }
}

/**
 * This phone's notification address for the website ('' when not available – e.g. in Expo Go / Snack,
 * which cannot receive notifications from a website; the real app can).
 */
export async function pushToken() {
  try {
    if (!Device.isDevice || Platform.OS === 'web') return '';
    if ((await notifState()) !== 'granted') return '';
    const projectId = (Constants.expoConfig && Constants.expoConfig.extra && Constants.expoConfig.extra.eas && Constants.expoConfig.extra.eas.projectId) || (Constants.easConfig && Constants.easConfig.projectId);
    if (!projectId) return '';
    const r = await getExpoPushTokenAsync({ projectId });
    return (r && r.data) || '';
  } catch {
    return '';
  }
}

/** A notification made by the app itself – shows how notifications look (works in Expo Go too). */
export async function testNotification(title, body, data) {
  try {
    await scheduleNotificationAsync({ content: { title, body, sound: 'default', data: data || {} }, trigger: null });
    return true;
  } catch {
    return false;
  }
}

export function openSettings() {
  try {
    Linking.openSettings();
  } catch {
    // Not needed: carry on quietly.
  }
}
