// Talking to the SajiloWay website (the umc/v1 addresses of the SajiloWay plugin).
// Every request carries the language. Public catalog reads are independent of the signed-in account.
// Errors always come back as a friendly message – never technical text.
import { Platform } from 'react-native';
import { API, SITE } from './config';
import { getLang, t } from './i18n';

// The preview link runs on another web address than the website: browsers then only allow the standard
// "Authorization" header, so the SajiloWay extra headers are left out there (the phone app sends them).
const CROSS = Platform.OS === 'web' && typeof window !== 'undefined' && window.location && window.location.origin !== SITE;

const S = { token: '', guest: '', onSignedOut: null };

/** @param {{ token?: string, guest?: string, onSignedOut?: () => void }} [auth] */
export function setAuth({ token, guest, onSignedOut } = {}) {
  if (token !== undefined) S.token = token || '';
  if (guest !== undefined) S.guest = guest || '';
  if (onSignedOut !== undefined) S.onSignedOut = onSignedOut;
}

export class ApiError extends Error {
  constructor(message, code, status) {
    super(message);
    this.code = code || '';
    this.status = status || 0;
  }
}

function qs(query) {
  const p = [];
  Object.keys(query || {}).forEach((k) => {
    const v = query[k];
    if (v === undefined || v === null || v === '') return;
    p.push(encodeURIComponent(k) + '=' + encodeURIComponent(typeof v === 'object' ? JSON.stringify(v) : String(v)));
  });
  return p.join('&');
}

/**
 * request('GET', '/listings', { query: { q: 'car' } })
 * request('POST', '/app/signin', { body: {...} })
 * @param {string} method
 * @param {string} path
 * @param {{ query?: Record<string, unknown>, body?: object, timeout?: number, signal?: AbortSignal, fresh?: boolean }} [options]
 */
export async function request(method, path, { query, body, timeout = 25000, signal, fresh = false } = {}) {
  // Preview link only: its own tag, so the website's cache keeps a separate copy made for the preview
  // (a cached copy made for another address would be refused by the browser).
  const tag = CROSS ? { _app: window.location.host } : null;
  const q = qs(Object.assign({}, query, { umc_l: getLang() }, tag));
  const url = API + path + (path.indexOf('?') > -1 ? '&' : '?') + q;
  const headers = { Accept: 'application/json' };
  const multipart = typeof FormData !== 'undefined' && body instanceof FormData;
  // Saved hearts are supplied by the account store. The public feed needs
  // neither a session nor a browser preflight for an Authorization header.
  const publicFeed = method === 'GET' && (
    (path === '/listings' && !query?.mine) || path === '/cards' ||
      path === '/map/points' || path === '/map/cards' || path === '/map/places'
  );
  const session = publicFeed ? '' : S.token;
  if (body !== undefined && !multipart) headers['Content-Type'] = 'application/json';
  if (session) {
    headers.Authorization = 'Bearer ' + session;
    if (!CROSS) headers['X-UMC-Token'] = session; // Some servers drop "Authorization"; the website also accepts this one.
  } else if (!publicFeed && S.guest && !CROSS) {
    headers['X-UMC-Guest'] = S.guest;
  }
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeout) : null;
  if (signal && ctl) signal.addEventListener && signal.addEventListener('abort', () => ctl.abort());
  let res;
  try {
    res = await fetch(url, { method, headers,
      ...(publicFeed ? { credentials: 'omit' } : {}),
      ...(Platform.OS === 'web' && method === 'GET' && (fresh || (session && path.startsWith('/me'))) ? {cache:'no-store'} : {}),
      body: multipart ? body : body !== undefined ? JSON.stringify(body) : undefined, signal: ctl ? ctl.signal : undefined });
  } catch {
    if (timer) clearTimeout(timer);
    throw new ApiError(t('No internet connection. Please check it and try again.'), 'offline', 0);
  }
  if (timer) clearTimeout(timer);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (res.ok) return data;
  const code = data && data.code ? String(data.code) : '';
  if (session && session === S.token && res.status === 401 && code === 'umc_app_token' && S.onSignedOut) {
    S.onSignedOut(); // The website ended this phone's sign-in: sign out here too.
  }
  // The website's messages are already friendly and in the right language.
  const msg = data && typeof data.message === 'string' && data.message && !/^rest_/.test(code) ? data.message : t('Something went wrong. Please try again.');
  throw new ApiError(msg, code, res.status);
}

export const get = (path, query, opts) => request('GET', path, Object.assign({ query }, opts));
export const post = (path, body, opts) => request('POST', path, Object.assign({ body: body || {} }, opts));
export const del = (path, opts) => request('DELETE', path, opts);
export const currentSession = token => !!token && token === S.token;
export const hasSession = () => !!S.token;
