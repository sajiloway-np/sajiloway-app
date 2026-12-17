// This file is injected into the saved preview only. The web and standalone
// builds never load it. Expo Go handles the fixed Snack link, never remote JS here.
import { useEffect } from 'react';
import { Alert, AppState, Keyboard, Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const build = Number('__PREVIEW_RUN__');
const endpoint = 'https://api.expo.dev/v2/snack/@sajiloway/sajiloway-preview';
const link = 'exp://u.expo.dev/933fd9c0-1666-11e7-afca-d980795c5824?runtime-version=exposdk%3A58.0.0&channel-name=production&snack=%40sajiloway%2Fsajiloway-preview';
const lastAttempt = 'sw_preview_last_refresh';
let currentTag = '';
let pending = 0;

/** @param {AbortSignal} signal */
async function check(signal) {
  const options = { signal, headers: { 'Snack-Api-Version': '3.0.0', 'Cache-Control': 'no-cache' } };
  const head = await fetch(endpoint, { ...options, method: 'HEAD' });
  const tag = head.headers.get('etag')?.replace(/^W\//, '');
  if (!head.ok || !tag || signal.aborted) return;
  if (tag === currentTag) return;
  const response = await fetch(endpoint, options);
  if (!response.ok) return;
  const data = await response.json();
  const match = /^GitHub main [0-9a-f]{40} preview (\d+)$/.exec(data.manifest?.description || '');
  if (signal.aborted || data.accountSnackId !== '273f0bf3-68ed-4e14-9758-5c5682600530' || !match) return;
  const next = Number(match[1]);
  if (next > build) pending = next;
  currentTag = tag;
}

/**
 * @param {string} tab
 * @param {number} pages
 * @param {Record<string, boolean>} mounted
 */
export function usePreviewRefresh(tab, pages, mounted) {
  const browsing = !pages && ['home', 'listings', 'settings', 'saved'].includes(tab);
  const mayHaveDraft = !!(mounted.post || mounted.account || mounted.chat);
  useEffect(() => {
    if (Platform.OS !== 'ios' || !browsing) return;
    let closed = false;
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let timer;
    /** @type {AbortController | null} */
    let controller = null;
    const safe = () => !closed && AppState.currentState === 'active' && !Keyboard.isVisible();
    /** @param {number} next */
    const open = async (next) => {
      if (!safe()) return;
      await AsyncStorage.setItem(lastAttempt, String(next));
      if (!safe()) {
        pending = next;
        await AsyncStorage.removeItem(lastAttempt);
        return;
      }
      try {
        await Linking.openURL(link);
      } catch {
        if (safe()) Alert.alert('Preview updated', 'Reopen SajiloWay-Preview in Expo Go to see the changes.');
      }
    };
    const poll = async () => {
      if (closed || controller || AppState.currentState !== 'active') return;
      controller = new AbortController();
      const request = controller;
      const timeout = setTimeout(() => request.abort(), 9000);
      try {
        await check(request.signal);
        if (pending > build && safe() && !request.signal.aborted) {
          const previous = Number(await AsyncStorage.getItem(lastAttempt));
          if (!safe() || request.signal.aborted) return;
          const next = pending;
          pending = 0;
          if (previous >= next) return;
          if (mayHaveDraft) {
            Alert.alert('Preview updated', 'Reloading clears unsaved changes. Reload now?', [
              { text: 'Later', style: 'cancel' },
              { text: 'Reload', onPress: () => open(next).catch(() => {}) },
            ]);
          } else {
            await open(next);
          }
        }
      } catch {
        // Keep the working app available offline or if Expo is unavailable.
      } finally {
        clearTimeout(timeout);
        controller = null;
        if (!closed && AppState.currentState === 'active') timer = setTimeout(poll, 15000);
      }
    };
    const sub = AppState.addEventListener('change', state => {
      clearTimeout(timer);
      if (state === 'active') poll();
      else controller?.abort();
    });
    poll();
    return () => {
      closed = true;
      clearTimeout(timer);
      controller?.abort();
      sub.remove();
    };
  }, [browsing, mayHaveDraft]);
}
