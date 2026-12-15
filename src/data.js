// Categories and places from the website (kept on the phone for a day, refreshed in the background).
import { useEffect, useState } from 'react';
import { get } from './api';
import * as store from './storage';
import { useApp } from './state';

const MEM = {};
const DAY = 24 * 3600 * 1000;

async function cached(key, path) {
  if (MEM[key] && Date.now() - MEM[key].at < DAY) return MEM[key].v;
  const s = await store.get('c_' + key, null);
  const fresh = async () => {
    const v = await get(path);
    MEM[key] = { v, at: Date.now() };
    store.set('c_' + key, MEM[key]);
    return v;
  };
  if (s && s.v) {
    MEM[key] = s;
    if (Date.now() - s.at > 3600 * 1000) fresh().catch(() => {}); // Older than an hour: refresh quietly.
    return s.v;
  }
  return fresh();
}

/** { list, byId, children(id), locs, locById, locChildren(id) } in the chosen language. */
export function useCategories() {
  const { lang } = useApp();
  const [d, setD] = useState({});
  useEffect(() => {
    let live = true;
    Promise.all([cached('cats_' + lang, '/categories').catch(() => []), cached('locs_' + lang, '/locations').catch(() => [])]).then(([cats, locs]) => {
      if (!live) return;
      cats = Array.isArray(cats) ? cats : [];
      locs = Array.isArray(locs) ? locs : [];
      const byId = {};
      cats.forEach((c) => (byId[c.id] = c));
      const locById = {};
      locs.forEach((l) => (locById[l.id] = l));
      setD({
        list: cats,
        byId,
        children: (id) => cats.filter((c) => +c.parent === +id),
        locs,
        locById,
        locChildren: (id) => locs.filter((l) => +l.parent === +id),
      });
    });
    return () => {
      live = false;
    };
  }, [lang]);
  return d;
}
