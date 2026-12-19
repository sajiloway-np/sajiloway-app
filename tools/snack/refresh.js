// For Expo preview builds only. Expo Go opens the verified snapshot via its own scheme.
import { useEffect } from 'react';
import { Alert, AppState, Keyboard, Linking, Platform } from 'react-native';

const build = Number('__PREVIEW_RUN__');
const endpoint = 'https://raw.githubusercontent.com/sajiloway-np/sajiloway-app/snack-preview/latest.json';
const link = 'exp://u.expo.dev/933fd9c0-1666-11e7-afca-d980795c5824?runtime-version=exposdk%3A58.0.0&channel-name=production&snack=';
let attempted = build;

/** @param {AbortSignal} signal */
async function check(signal) {
  // A cache-busted, tiny marker only changes after Expo returns all of the new files.
  const url = endpoint + '?check=' + Math.floor(Date.now() / 15000);
  const response = await fetch(url, { signal, headers: { 'Cache-Control': 'no-cache' } });
  if (!response.ok || signal.aborted) return;
  const data = await response.json();
  if (data?.project !== 'SajiloWay-Preview' || data.sdk !== '58.0.0' ||
      !Number.isSafeInteger(data.run) || data.run <= attempted ||
      typeof data.sha !== 'string' || !/^[a-f0-9]{40}$/.test(data.sha) ||
      typeof data.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{3,100}$/.test(data.id)) return;
  return { run: Number(data.run), id: String(data.id) };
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
    /** @param {{run:number,id:string}} next */
    const open = async (next) => {
      if (!safe()) return;
      try {
        await Linking.openURL(link + next.id);
      } catch {
        if (safe()) Alert.alert('Preview updated', 'Open the SajiloWay iPhone link in Safari for the latest version.');
      }
    };
    const poll = async () => {
      if (closed || controller || AppState.currentState !== 'active') return;
      controller = new AbortController();
      const request = controller;
      const timeout = setTimeout(() => request.abort(), 9000);
      try {
        const next = await check(request.signal);
        if (next && safe() && !request.signal.aborted) {
          // Once per session. An older saved copy can still open the latest revision next launch.
          attempted = next.run;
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
