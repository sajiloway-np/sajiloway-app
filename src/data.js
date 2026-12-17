// Share categories and places with the form pickers and every open screen.
import { useCallback, useMemo } from 'react';
import { useData } from './cache';
import { useApp } from './state';
import { t } from './i18n';

const HOUR = 60 * 60 * 1000;

export function useCategories() {
  const { lang } = useApp();
  const { data: categories, loading: loadingCats, reload: reloadCats } =
    useData('/categories', null, { ttl: HOUR, previousKey: 'c_cats_' + lang });
  const { data: locations, loading: loadingLocs, reload: reloadLocs } =
    useData('/locations', null, { ttl: HOUR, previousKey: 'c_locs_' + lang });
  const reload = useCallback(async () => {
    const [cats, locs] = await Promise.all([reloadCats(true), reloadLocs(true)]);
    if (!Array.isArray(cats) || !Array.isArray(locs)) throw new Error(t('Something went wrong. Please try again.'));
  }, [reloadCats, reloadLocs]);
  return useMemo(() => {
    if (loadingCats || loadingLocs) return { reload };
    const list = Array.isArray(categories) ? categories : [];
    const locs = Array.isArray(locations) ? locations : [];
    const byId = {};
    list.forEach(c => { byId[c.id] = c; });
    const locById = {};
    locs.forEach(l => { locById[l.id] = l; });
    return {
      list, byId, locs, locById, reload,
      children: id => list.filter(c => +c.parent === +id),
      locChildren: id => locs.filter(l => +l.parent === +id),
    };
  }, [categories, locations, loadingCats, loadingLocs, reload]);
}
