// Geom font (the SajiloWay app font). The app never waits for it: text shows at once in the phone's font
// and switches to Geom the moment it has loaded (usually instantly in the real app).
import { useSyncExternalStore } from 'react';
import { Geom_400Regular } from '@expo-google-fonts/geom/400Regular';
import { Geom_500Medium } from '@expo-google-fonts/geom/500Medium';
import { Geom_600SemiBold } from '@expo-google-fonts/geom/600SemiBold';
import { Geom_700Bold } from '@expo-google-fonts/geom/700Bold';

export const FONT_FILES = { Geom_400Regular, Geom_500Medium, Geom_600SemiBold, Geom_700Bold };
export const FONT_NAMES = { r: 'Geom_400Regular', m: 'Geom_500Medium', s: 'Geom_600SemiBold', b: 'Geom_700Bold' };

let READY = false;
const subs = new Set();
export function setFontsReady() {
  if (READY) return;
  READY = true;
  subs.forEach((fn) => fn());
}
const subscribe = (fn) => {
  subs.add(fn);
  return () => subs.delete(fn);
};
export const useFontsReady = () => useSyncExternalStore(subscribe, () => READY, () => READY);

/** The font name for a weight – only once loaded (before that the phone's font is used). */
export const ff = (w = 'r') => (READY ? FONT_NAMES[w] : undefined);
