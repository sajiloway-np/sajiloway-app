// Fast data: every list is asked from the website once, shared by all screens, and remembered on the phone.
// A screen shows the remembered copy at once and quietly swaps in the fresh one when it arrives.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { get } from './api';
import { getLang, t } from './i18n';
import * as store from './storage';

const MEM = {}; // key -> { at, data }
const FLIGHT = {}; // key -> the current shared read
const SUBS = {}; // key -> Set(fn)

const keyOf = (path, query) => getLang() + '|' + path + '|' + JSON.stringify(query || {});

function publish(key, data) {
  (SUBS[key] || new Set()).forEach((fn) => fn(data));
}

/** A pull can supersede an older read. Everyone awaiting that read gets
 * the newer result, so a late response cannot roll the page or cache back. */
export function fetchShared(path, query, { persist = true, fresh = false, supersede = false } = {}) {
  const key = keyOf(path, query);
  const pending = FLIGHT[key];
  if (pending && !supersede && (!fresh || pending.fresh)) return pending.promise;
  const read = { fresh };
  read.promise = get(path, query, { fresh })
    .then((data) => {
      if (read.replacement) return read.replacement;
      // Never replace a working feed with an empty or malformed HTTP 200 response.
      if (path === '/listings' && !Array.isArray(data?.items)) throw new Error(t('Something went wrong. Please try again.'));
      MEM[key] = { at: Date.now(), data };
      if (persist) store.set('d_' + key, MEM[key]);
      publish(key, data);
      return data;
    }, error => {
      if (read.replacement) return read.replacement;
      throw error;
    })
    .finally(() => {
      if (FLIGHT[key] === read) delete FLIGHT[key];
    });
  if (pending) pending.replacement = read.promise;
  FLIGHT[key] = read;
  return read.promise;
}

/** Read the remembered copy without asking the website (null when there is none). */
export async function remembered(path, query, previousKey) {
  const key = keyOf(path, query);
  if (MEM[key]) return MEM[key];
  let s = await store.get('d_' + key, null);
  // Preserve categories and locations stored before these used the shared cache.
  if (!s && previousKey) {
    const previous = await store.get(previousKey, null);
    if (Array.isArray(previous?.v)) s = { data: previous.v, at: previous.at };
  }
  if (MEM[key]) return MEM[key];
  if (path === '/listings' && !Array.isArray(s?.data?.items)) return null;
  if (s && s.data) MEM[key] = s;
  return s && s.data ? s : null;
}

/**
 * const { data, error, loading, reload } = useData('/listings', { per_page: 14 }, { ttl: 60000 })
 * ttl: how long the copy counts as fresh (no new request inside that time).
 * @param {string} path
 * @param {Record<string, unknown> | null} query
 * @param {{ ttl?: number, persist?: boolean, skip?: boolean, previousKey?: string }} [options]
 */
export function useData(path, query, { ttl = 5 * 60 * 1000, persist = true, skip = false, previousKey } = {}) {
  const key = keyOf(path, query);
  const [data, setData] = useState(() => (MEM[key] ? MEM[key].data : undefined));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!MEM[key]);
  const live = useRef(true);
  const currentKey = useRef(key);
  const q = useRef(query);
  useLayoutEffect(() => {
    currentKey.current = key;
    q.current = query;
  }, [key, query]);

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  // Everyone showing the same data gets the fresh copy.
  useEffect(() => {
    const fn = (d) => {
      if (!live.current || key !== currentKey.current) return;
      setData(d);
      setError('');
      setLoading(false);
    };
    (SUBS[key] = SUBS[key] || new Set()).add(fn);
    return () => SUBS[key].delete(fn);
  }, [key]);

  const reload = useCallback(
    async (force) => {
      if (skip || key !== currentKey.current) return;
      const m = MEM[key];
      if (!force && m && Date.now() - m.at < ttl) {
        setData(m.data);
        setLoading(false);
        return m.data;
      }
      try {
        const d = await fetchShared(path, q.current, { persist, fresh: !!force });
        if (live.current && key === currentKey.current) {
          setData(d);
          setError('');
        }
        return d;
      } catch (e) {
        if (live.current && key === currentKey.current) setError(e.message || 'error');
      } finally {
        if (live.current && key === currentKey.current) setLoading(false);
      }
    },
    [key, path, ttl, persist, skip]
  );

  useEffect(() => {
    if (skip) return;
    let gone = false;
    (async () => {
      if (!MEM[key] && persist) {
        const s = await remembered(path, q.current, previousKey);
        if (!gone) {
          setData(s?.data);
          setLoading(!s);
        }
      } else if (MEM[key]) {
        setData(MEM[key].data);
        setLoading(false);
      } else {
        setData(undefined);
        setLoading(true);
      }
      if (!gone) reload(false);
    })();
    return () => {
      gone = true;
    };
  }, [key, skip, path, persist, previousKey, reload]);

  return { data, error, loading: loading && data === undefined, reload };
}
