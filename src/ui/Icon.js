import React, { memo } from 'react';
import { Platform } from 'react-native';
import { Image } from 'expo-image';
import { ICONS } from '../iconData';
import { C } from '../theme';

// SajiloWay icons (the website's drawings), drawn by expo-image from SVG – no extra drawing package needed.
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function base64(str) {
  const bytes = [];
  for (const ch of str) {
    let c = ch.codePointAt(0);
    if (c < 0x80) bytes.push(c);
    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else bytes.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < bytes.length ? B64[n & 63] : '=');
  }
  return out;
}

const CACHE = {};
// Keep the app's tint and sizing, with the platform's back-button silhouette.
const BACK = Platform.select({
  ios: '<path d="M15.5 3.5 7 12l8.5 8.5" stroke-width="2.6"/>',
  android: '<path d="M20 12H4m8-8-8 8 8 8" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/>',
  default: ICONS.back,
});
function uri(name, color, width, fill, px) {
  const key = name + color + width + (fill ? 1 : 0) + px;
  if (!CACHE[key]) {
    const body = (name === 'vbadge'
      ? '<path fill="#ffdd00" stroke="#ad8a00" stroke-width=".6" d="M12 1 15 3 18.5 3.1 20 6.4 22.8 8.5 22 12 22.8 15.5 20 17.6 18.5 20.9 15 21 12 23 9 21 5.5 20.9 4 17.6 1.2 15.5 2 12 1.2 8.5 4 6.4 5.5 3.1 9 3Z"/><path d="m7.2 12 3.2 3.2 6.5-6.6" stroke="#141414" stroke-width="2.5" fill="none"/>'
      : name === 'back' ? BACK : ICONS[name] || ICONS.grid).replace(/currentColor/g, color);
    // Drawn larger than shown (3×) so it stays sharp on every screen.
    const xml =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px + '" viewBox="0 0 24 24" fill="' + (fill ? color : 'none') +
      '" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
    CACHE[key] = 'data:image/svg+xml;base64,' + base64(xml);
  }
  return CACHE[key];
}

/** <Icon name="home" size={22} color="#141414" fill={false} /> – names from the website's icon library. */
function Icon({ name, size = 22, color = C.k, width = 1.6, fill = false, style = undefined }) {
  return (
    <Image
      source={{ uri: uri(name, color, width, fill, Math.round(size * 3)) }}
      style={[{ width: size, height: size }, style]}
      contentFit="contain"
      cachePolicy="memory"
      transition={0}
      accessible={false}
    />
  );
}

export default memo(Icon);
