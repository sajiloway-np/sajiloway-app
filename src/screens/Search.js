// Search / all ads: words, category, place, sort, price, condition – 2 columns, loads more as you scroll.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { t } from '../i18n';
import { get } from '../api';
import { useApp } from '../state';
import { useCategories } from '../data';
import { follow } from '../links';
import { AdCard, BannerCard, Button, CardSkel, Chip, Empty, Icon, Input, T, toast , StackBack } from '../ui';
import Sheet from '../ui/Sheet';

const SORTS = [
  ['new', 'Newest first'],
  ['plh', 'Price: Low to High'],
  ['phl', 'Price: High to Low'],
];

/** Pick a category (drill into sub-categories) or a place (province → city → area). */
export function TreePicker({ open, onClose, title, all, roots, childrenOf, value, onPick, searchable, placeholder }) {
  const [path, setPath] = useState([]);
  const [q, setQ] = useState('');
  useEffect(() => {
    if (open) {
      setPath([]);
      setQ('');
    }
  }, [open]);
  const cur = path[path.length - 1];
  const list = q.trim()
    ? searchable.filter((x) => x.name.toLowerCase().indexOf(q.trim().toLowerCase()) > -1).slice(0, 60)
    : cur
      ? childrenOf(cur.id)
      : roots;
  return (
    <Sheet open={open} onClose={onClose} title={cur ? cur.name : title} tall>
      {searchable ? <Input icon="search" placeholder={placeholder} value={q} onChangeText={setQ} style={{ marginBottom: 8 }} autoCorrect={false} /> : null}
      {cur && !q ? (
        <Pressable style={s.row} onPress={() => setPath(path.slice(0, -1))}>
          <Icon name="back" size={18} color={C.g} />
          <T w="m" color={C.g} style={{ flex: 1 }}>{t('Back')}</T>
        </Pressable>
      ) : null}
      {!q ? (
        <Pressable style={s.row} onPress={() => onPick(cur || null)}>
          <T w="s" style={{ flex: 1 }}>{cur ? t('All of %s', cur.name) : all}</T>
          {(cur ? +value === +cur.id : !value) ? <Icon name="check" size={20} width={2.2} /> : null}
        </Pressable>
      ) : null}
      {list.map((x) => {
        const kids = childrenOf(x.id).length;
        return (
          <Pressable key={x.id} style={s.row} onPress={() => (kids && !q ? setPath(path.concat([x])) : onPick(x))}>
            {x.icon ? <Icon name={x.icon} size={20} /> : null}
            <T w="m" style={{ flex: 1 }} lines={1}>{x.name}</T>
            {+value === +x.id ? <Icon name="check" size={20} width={2.2} /> : null}
            {kids && !q ? <Icon name="next" size={18} color={C.g} /> : null}
          </Pressable>
        );
      })}
    </Sheet>
  );
}

export default function Search({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const W = Math.min(width, 760);
  const cols = W >= 600 ? 3 : 2;
  const cardW = Math.floor((W - 36 - (cols - 1) * 12) / cols);
  const { lang, isSaved, toggleSaved, place } = useApp();
  const cats = useCategories();
  const p = route.params || {};

  const [q, setQ] = useState('');
  const [f, setF] = useState({ q: '', cat: '', loc: '', sort: 'new', pmin: '', pmax: '', cond: '', feat: '' });
  const [res, setRes] = useState(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const [err, setErr] = useState('');
  const [sheet, setSheet] = useState('');
  const [draft, setDraft] = useState({});
  const [banner, setBanner] = useState(null);
  const input = useRef(null);
  const reqId = useRef(0);

  // Opened from Home / a link with a category, place, featured or "search" focus.
  useEffect(() => {
    if (p.cat !== undefined || p.loc !== undefined || p.feat !== undefined || p.q !== undefined) {
      setF((x) => ({ ...x, cat: p.cat !== undefined ? p.cat : '', loc: p.loc !== undefined ? p.loc : '', feat: p.feat ? 1 : '', q: p.q || '' }));
      setQ(p.q || '');
    }
    if (p.focus) setTimeout(() => input.current && input.current.focus && input.current.focus(), 350);
  }, [p.key, p.focus]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    get('/banners')
      .then((b) => setBanner(b && b.placements && b.placements.listings_banner && b.placements.listings_banner.items[0]))
      .catch(() => {});
  }, [lang]);

  const run = useCallback(
    async (pg = 1) => {
      const id = ++reqId.current;
      pg === 1 ? setBusy(true) : setMore(true);
      setErr('');
      try {
        const r = await get('/listings', { ...f, per_page: 20, page: pg });
        if (id !== reqId.current) return;
        setRes((old) => (pg === 1 || !old ? r : { ...r, items: old.items.concat(r.items.filter((a) => !old.items.some((b) => b.id === a.id))) }));
        setPage(pg);
      } catch (e) {
        if (id !== reqId.current) return;
        setErr(e.message);
        if (pg === 1) setRes(null);
      }
      if (id === reqId.current) {
        setBusy(false);
        setMore(false);
      }
    },
    [f, lang] // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    run(1);
  }, [run]);

  const submit = () => setF((x) => ({ ...x, q: q.trim() }));

  const catName = f.cat && cats.byId && cats.byId[f.cat] ? cats.byId[f.cat].name : t('Category');
  const locName = f.loc && cats.locById && cats.locById[f.loc] ? cats.locById[f.loc].name : t('All Nepal');
  const sortName = t((SORTS.find((x) => x[0] === f.sort) || SORTS[0])[1]);
  const nFilters = (f.pmin ? 1 : 0) + (f.pmax ? 1 : 0) + (f.cond ? 1 : 0) + (f.feat ? 1 : 0);
  const anything = f.q || f.cat || f.loc || nFilters || f.sort !== 'new';

  const nepal = (cats.locs || []).find((l) => !+l.parent);
  const locRoots = nepal ? cats.locChildren(nepal.id) : (cats.locs || []).filter((l) => !+l.parent);

  const rows = useMemo(() => {
    if (!res) return [];
    const r = [];
    for (let i = 0; i < res.items.length; i += cols) r.push({ k: 'r' + i, ads: res.items.slice(i, i + cols) });
    return r;
  }, [res, cols]);

  const save = async (id) => {
    const on = await toggleSaved(id);
    toast(on ? t('Saved to your favourites') : t('Removed from saved'));
  };

  const head = (
    <View>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 18 }}>
      <StackBack route={route} navigation={navigation} />
        <T w="b" size={26} style={{ marginBottom: 12, letterSpacing: lang === 'ne' ? 0 : -0.5 }}>{t('Search')}</T>
        <Input
          icon="search"
          value={q}
          onChangeText={setQ}
          placeholder={t('Search cars, homes, phones…')}
          returnKeyType="search"
          onSubmitEditing={submit}
          autoCorrect={false}
          inputRef={input}
          right={
            q ? (
              <Pressable onPress={() => { setQ(''); setF((x) => ({ ...x, q: '' })); }} hitSlop={10} accessibilityLabel={t('Clear all')}>
                <Icon name="close" size={18} color={C.g} />
              </Pressable>
            ) : null
          }
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, gap: 8, paddingVertical: 12 }} keyboardShouldPersistTaps="handled">
        <Chip icon="filter" label={nFilters ? t('Filters') + ' · ' + nFilters : t('Filters')} on={!!nFilters} onPress={() => { setDraft(f); setSheet('filters'); }} />
        <Chip icon="grid" label={catName} on={!!f.cat} onPress={() => setSheet('cat')} />
        <Chip icon="pin" label={locName} on={!!f.loc} onPress={() => setSheet('loc')} />
        <Chip icon="sort" label={sortName} on={f.sort !== 'new'} onPress={() => setSheet('sort')} />
        {anything ? <Chip label={t('Clear all')} onPress={() => { setQ(''); setF({ q: '', cat: '', loc: '', sort: 'new', pmin: '', pmax: '', cond: '', feat: '' }); }} /> : null}
      </ScrollView>
      {res && !busy ? (
        <T size={13.5} color={C.g} style={{ paddingHorizontal: 18, marginBottom: 10 }}>
          {t('%s ads found', String(res.total))}
        </T>
      ) : null}
      {banner && res && res.items.length ? (
        <View style={{ paddingHorizontal: 18, marginBottom: 14 }}>
          <BannerCard item={banner} height={110} onPress={() => follow(navigation, banner.link, banner.app)} />
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <FlatList
        data={busy && !more ? [] : rows}
        keyExtractor={(r) => r.k}
        ListHeaderComponent={head}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: 110, width: W, alignSelf: 'center' }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => run(1)} tintColor={C.k} />}
        onEndReached={() => res && !busy && !more && page < res.pages && run(page + 1)}
        onEndReachedThreshold={0.6}
        renderItem={({ item: r }) => (
          <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 18, marginBottom: 12 }}>
            {r.ads.map((ad) => (
              <AdCard key={ad.id} ad={ad} width={cardW} onPress={() => navigation.navigate('Ad', { id: ad.id, card: ad })} saved={isSaved(ad.id)} onSave={() => save(ad.id)} />
            ))}
          </View>
        )}
        ListEmptyComponent={
          busy ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 18 }}>
              {Array.from({ length: cols * 2 }).map((_, k) => <CardSkel key={k} width={cardW} />)}
            </View>
          ) : err ? (
            <Empty icon="globe" title={err} button={t('Try again')} onPress={() => run(1)} />
          ) : (
            <Empty title={t('No ads found')} text={t('Try changing your search or clearing some filters.')} button={anything ? t('Clear all') : null} onPress={() => { setQ(''); setF({ q: '', cat: '', loc: '', sort: 'new', pmin: '', pmax: '', cond: '', feat: '' }); }} />
          )
        }
        ListFooterComponent={
          more ? (
            <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 18 }}>
              {Array.from({ length: cols }).map((_, k) => <CardSkel key={k} width={cardW} />)}
            </View>
          ) : null
        }
      />

      <TreePicker
        open={sheet === 'cat'}
        onClose={() => setSheet('')}
        title={t('Category')}
        all={t('All categories')}
        roots={(cats.list || []).filter((c) => !+c.parent)}
        childrenOf={(id) => (cats.children ? cats.children(id) : [])}
        searchable={cats.list || []}
        placeholder={t('Search categories…')}
        value={f.cat}
        onPick={(c) => { setF((x) => ({ ...x, cat: c ? c.id : '' })); setSheet(''); }}
      />
      <TreePicker
        open={sheet === 'loc'}
        onClose={() => setSheet('')}
        title={t('Location')}
        all={t('All Nepal')}
        roots={locRoots}
        childrenOf={(id) => (cats.locChildren ? cats.locChildren(id) : [])}
        searchable={(cats.locs || []).filter((l) => +l.parent)}
        placeholder={t('Search places…')}
        value={f.loc}
        onPick={(l) => { setF((x) => ({ ...x, loc: l ? l.id : '' })); setSheet(''); }}
      />
      <Sheet open={sheet === 'sort'} onClose={() => setSheet('')} title={t('Sort')}>
        {SORTS.map(([k, label]) => (
          <Pressable key={k} style={s.row} onPress={() => { setF((x) => ({ ...x, sort: k })); setSheet(''); }}>
            <T w="m" style={{ flex: 1 }}>{t(label)}</T>
            {f.sort === k ? <Icon name="check" size={20} width={2.2} /> : null}
          </Pressable>
        ))}
      </Sheet>
      <Sheet
        open={sheet === 'filters'}
        onClose={() => setSheet('')}
        title={t('Filters')}
        footer={
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button kind="o" title={t('Clear all')} full={false} style={{ flex: 1 }} onPress={() => setDraft({ ...draft, pmin: '', pmax: '', cond: '', feat: '' })} />
            <Button title={t('Show results')} full={false} style={{ flex: 1.4 }} onPress={() => { setF((x) => ({ ...x, pmin: draft.pmin || '', pmax: draft.pmax || '', cond: draft.cond || '', feat: draft.feat || '' })); setSheet(''); }} />
          </View>
        }
      >
        <T w="s" style={s.lbl}>{t('Price from')} (Rs)</T>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input style={{ flex: 1 }} keyboardType="number-pad" placeholder="0" value={String(draft.pmin || '')} onChangeText={(v) => setDraft({ ...draft, pmin: v.replace(/[^\d]/g, '') })} />
          <Input style={{ flex: 1 }} keyboardType="number-pad" placeholder={t('Price up to')} value={String(draft.pmax || '')} onChangeText={(v) => setDraft({ ...draft, pmax: v.replace(/[^\d]/g, '') })} />
        </View>
        <T w="s" style={s.lbl}>{t('Condition')}</T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[['', 'Any'], ['New', 'New'], ['Used', 'Used']].map(([k, l]) => (
            <Chip key={l} label={t(l)} on={(draft.cond || '') === k} onPress={() => setDraft({ ...draft, cond: k })} />
          ))}
        </View>
        <T w="s" style={s.lbl}>{t('Featured ads')}</T>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          <Chip label={t('Any')} on={!draft.feat} onPress={() => setDraft({ ...draft, feat: '' })} />
          <Chip label={t('Featured only')} on={!!draft.feat} onPress={() => setDraft({ ...draft, feat: 1 })} />
        </View>
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderBottomWidth: 1, borderBottomColor: C.line },
  lbl: { marginTop: 16, marginBottom: 8 },
});
