// Fast data: every list is asked from the website once, shared by all screens, and remembered on the phone.
// A screen shows the remembered copy at once and quietly swaps in the fresh one when it arrives.
import { useCallback, useEffect, useRef, useState } from 'react';
import { get } from './api';
import { getLang } from './i18n';
import * as store from './storage';

const MEM = {}; // key -> { at, data }
const FLIGHT = {}; // key -> promise (one request at a time for the same data)
const SUBS = {}; // key -> Set(fn)

const keyOf = (path, query) => getLang() + '|' + path + '|' + JSON.stringify(query || {});

function publish(key, data) {
  (SUBS[key] || new Set()).forEach((fn) => fn(data));
}

/** Fetch once (shared). Remembered on the phone when persist is on. */
export async function fetchShared(path, query, { persist = true } = {}) {
  const key = keyOf(path, query);
  if (!FLIGHT[key]) {
    FLIGHT[key] = get(path, query)
      .then((data) => {
        MEM[key] = { at: Date.now(), data };
        if (persist) store.set('d_' + key, MEM[key]);
        publish(key, data);
        return data;
      })
      .finally(() => {
        delete FLIGHT[key];
      });
  }
  return FLIGHT[key];
}

/** Read the remembered copy without asking the website (null when there is none). */
export async function remembered(path, query) {
  const key = keyOf(path, query);
  if (MEM[key]) return MEM[key];
  const s = await store.get('d_' + key, null);
  if (s && s.data) MEM[key] = s;
  return s && s.data ? s : null;
}

/**
 * const { data, error, loading, reload } = useData('/listings', { per_page: 14 }, { ttl: 60000 })
 * ttl: how long the copy counts as fresh (no new request inside that time).
 */
export function useData(path, query, { ttl = 5 * 60 * 1000, persist = true, skip = false } = {}) {
  const key = keyOf(path, query);
  const [data, setData] = useState(() => (MEM[key] ? MEM[key].data : undefined));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!MEM[key]);
  const live = useRef(true);
  const q = useRef(query);
  q.current = query;

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  // Everyone showing the same data gets the fresh copy.
  useEffect(() => {
    const fn = (d) => live.current && setData(d);
    (SUBS[key] = SUBS[key] || new Set()).add(fn);
    return () => SUBS[key].delete(fn);
  }, [key]);

  const reload = useCallback(
    async (force) => {
      if (skip) return;
      const m = MEM[key];
      if (!force && m && Date.now() - m.at < ttl) {
        setData(m.data);
        setLoading(false);
        return m.data;
      }
      try {
        const d = await fetchShared(path, q.current, { persist });
        if (live.current) {
          setData(d);
          setError('');
        }
        return d;
      } catch (e) {
        if (live.current) setError(e.message || 'error');
      } finally {
        if (live.current) setLoading(false);
      }
    },
    [key, ttl, persist, skip] // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    if (skip) return;
    let gone = false;
    (async () => {
      if (!MEM[key] && persist) {
        const s = await remembered(path, q.current);
        if (!gone && s) {
          setData(s.data);
          setLoading(false);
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
  }, [key, skip]); // eslint-disable-line react-hooks/exhaustive-deps

  return { data, error, loading: loading && data === undefined, reload };
}
