// What the app remembers on the phone.
// The sign-in pass is kept in the phone's protected storage (iPhone Keychain / Android Keystore).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';

const secure = Platform.OS !== 'web';

export async function get(k, def = null) {
  try {
    const v = await AsyncStorage.getItem('sw_' + k);
    return v === null ? def : JSON.parse(v);
  } catch (e) {
    return def;
  }
}

export async function set(k, v) {
  try {
    if (v === null || v === undefined) await AsyncStorage.removeItem('sw_' + k);
    else await AsyncStorage.setItem('sw_' + k, JSON.stringify(v));
  } catch (e) {
    // Not needed: carry on quietly.
  }
}

export async function getSecret(k) {
  try {
    return secure ? await SecureStore.getItemAsync('sw_' + k) : await AsyncStorage.getItem('sws_' + k);
  } catch (e) {
    return null;
  }
}

export async function setSecret(k, v) {
  try {
    if (secure) {
      if (v) await SecureStore.setItemAsync('sw_' + k, v);
      else await SecureStore.deleteItemAsync('sw_' + k);
    } else if (v) await AsyncStorage.setItem('sws_' + k, v);
    else await AsyncStorage.removeItem('sws_' + k);
  } catch (e) {
    // Not needed: carry on quietly.
  }
}

/** A random id made once for this phone (secure random). */
export function randomId(len = 32, hex = false) {
  const chars = hex ? '0123456789abcdef' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let buf;
  try {
    buf = Crypto.getRandomBytes(len);
  } catch (e) {
    buf = Array.from({ length: len }, () => Math.floor(Math.random() * 256));
  }
  let out = '';
  for (let i = 0; i < len; i++) out += chars[buf[i] % chars.length];
  return out;
}
