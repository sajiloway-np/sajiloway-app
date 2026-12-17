// All listings – like the website's listings page: "Post your ad now", search with place and Near me,
// ads available / page, Filters · Newest · grid or list, "Showing 1–12 of 12 ads", cards that load as you scroll.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, Platform, Pressable, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { usePullRefresh } from '../ui/usePullRefresh';
import { C, getScheme, shadow } from '../theme';
import { ff } from '../fonts';
import { getLang, t } from '../i18n';
import { useData, fetchShared, remembered } from '../cache';
import { useApp } from '../state';
import { goTab } from '../nav';
import { useCategories } from '../data';
import { follow, openWeb } from '../links';
import { locate } from '../device';
import { AdCard, BannerCard, Button, CardSkel, Chip, Empty, Icon, IconButton, Input, Skel, StackBack, T, toast, useBottomGap } from '../ui';
import Sheet from '../ui/Sheet';
import TreePicker from '../ui/TreePicker';
import TopBar, { TopBtn, TopPill, useTopGap } from '../ui/TopBar';
import { SceneBody } from '../navigator';

const SORTS = [
  ['new', 'Newest'],
  ['plh', 'Price: Low to High'],
  ['phl', 'Price: High to Low'],
];
const PER = 20;
const EMPTY = { q: '', cat: '', loc: '', sort: 'new', pmin: '', pmax: '', cond: '', feat: '', advertiser: '' };

// Browser FlatList spacers can cover an entire appended page. Keep fetched rows
// mounted on web, bounding each additional render with the Load more button.
function ListingRows(props) {
  if (Platform.OS !== 'web') return <FlatList {...props} removeClippedSubviews={false} />;
  const { data, renderItem, keyExtractor, ListHeaderComponent, ListEmptyComponent,
    ListFooterComponent, onEndReached, onEndReachedThreshold, ...scroll } = props;
  return <ScrollView {...scroll}>
    {ListHeaderComponent}
    {data.length ? data.map(item => <React.Fragment key={keyExtractor(item)}>{renderItem({item})}</React.Fragment>) : ListEmptyComponent}
    {ListFooterComponent}
  </ScrollView>;
}

export default function Listings({ navigation, route }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width, 760);
  const inner = W - 36;
  const { lang, isSaved, toggleSaved, place, savePlace, config } = useApp();
  const cats = useCategories();
  const top = useTopGap(6);
  const bottom = useBottomGap(10);
  const p = route.params || {};

  const [q, setQ] = useState('');
  const [f, setF] = useState(EMPTY);
  const [advName, setAdvName] = useState('');
  const [look, setLook] = useState('grid');
  const [res, setRes] = useState(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(true);
  const [more, setMore] = useState(false);
  const [err, setErr] = useState('');
  const [sheet, setSheet] = useState('');
  const [draft, setDraft] = useState({});
  const input = useRef(null);
  const { adsVersion, loadConfig, syncSaved } = useApp();
  const loading = useRef(false);
  const reqId = useRef(0);

  const cols = look === 'list' ? 1 : W >= 600 ? 3 : 2;
  const cardW = look === 'list' ? inner : Math.floor((inner - (cols - 1) * 12) / cols);

  // Opened from Home / a link with a category, place, seller, featured or "search".
  useEffect(() => {
    if (p.cat !== undefined || p.loc !== undefined || p.feat !== undefined || p.q !== undefined || p.advertiser !== undefined || p.key) {
      setF({ ...EMPTY, cat: p.cat || '', loc: p.loc || '', feat: p.feat ? 1 : '', q: p.q || '', advertiser: p.advertiser || '' });
      setAdvName(p.advName || '');
      setQ(p.q || '');
    }
    if (p.focus) setTimeout(() => input.current && input.current.focus && input.current.focus(), 350);
  }, [p.key, p.focus]); // eslint-disable-line react-hooks/exhaustive-deps

  const B = useData('/banners', null, { ttl: 5 * 60 * 1000 });
  const banner = B.data && B.data.placements && B.data.placements.listings_banner ? B.data.placements.listings_banner.items[0] : null;

  const run = useCallback(
    async (pg = 1, fresh = false) => {
      if (pg > 1 && loading.current) return;
      loading.current = true;
      const id = ++reqId.current;
      const params = { ...f, per_page: PER, page: pg, offset:(pg-1)*PER };
      setErr('');
      // First page: show the remembered copy at once, then the fresh one.
      const old = pg === 1 && !fresh ? await remembered('/listings', params) : null;
      if (id !== reqId.current) return;
      if (old) {
        setBusy(false);
        setRes(old.data);
        setPage(1);
      } else if (!fresh) pg === 1 ? setBusy(true) : setMore(true);
      try {
        const r = await fetchShared('/listings', params, { persist: pg === 1, fresh });
        if (id !== reqId.current) return;
        if (!Array.isArray(r?.items)) throw new Error(t('Something went wrong. Please try again.'));
        setRes((old) => (pg === 1 || !old ? r : { ...r, items: old.items.concat(r.items.filter((a) => !old.items.some((b) => b.id === a.id))) }));
        setPage(pg);
      } catch (e) {
        if (id !== reqId.current) return;
        setErr(e.message);
        if (fresh) toast(e.message);
        else if (pg === 1 && !old) setRes(null);
      }
      if (id === reqId.current) {
        loading.current = false;
        setBusy(false);
        setMore(false);
      }
    },
    [f, lang] // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    run(1);
  }, [run, adsVersion]);

  const pull = usePullRefresh(() => Promise.all([
    run(1, true), B.reload(true), cats.reload(), loadConfig(true), syncSaved(null, true),
  ]), top, !sheet);

  const submit = () => setF((x) => ({ ...x, q: q.trim() }));
  const clearAll = () => {
    setQ('');
    setAdvName('');
    setF(EMPTY);
  };

  const nearMe = async () => {
    if (place) return setF((x) => ({ ...x, loc: place.id }));
    const r = await locate(true);
    if (r.status === 'on') {
      savePlace(r.place);
      setF((x) => ({ ...x, loc: r.place.id }));
    } else if (r.status === 'denied') toast(t('Location is turned off for this app. You can allow it later in your phone settings.'));
    else if (r.status === 'out') toast(t('You seem to be outside Nepal, so we will show ads from all over Nepal.'));
  };

  const catName = f.cat && cats.byId && cats.byId[f.cat] ? cats.byId[f.cat].name : '';
  const locName = f.loc && cats.locById && cats.locById[f.loc] ? cats.locById[f.loc].name : t('All Nepal');
  const sortName = t((SORTS.find((x) => x[0] === f.sort) || SORTS[0])[1]);
  const nFilters = (f.pmin ? 1 : 0) + (f.pmax ? 1 : 0) + (f.cond ? 1 : 0) + (f.feat ? 1 : 0) + (f.cat ? 1 : 0);
  const nepal = (cats.locs || []).find((l) => !+l.parent);
  const locRoots = nepal ? cats.locChildren(nepal.id) : (cats.locs || []).filter((l) => !+l.parent);
  const total = res ? res.total : 0;
  const pages = res ? Math.max(1, res.pages || 1) : 1;
  const shown = res ? res.items.length : 0;

  const rows = useMemo(() => {
    if (!res) return [];
    const r = [];
    for (let i = 0; i < res.items.length; i += cols) r.push({ k: look + i, ads: res.items.slice(i, i + cols) });
    return r;
  }, [res, cols, look]);

  const save = async (id) => {
    const on = await toggleSaved(id);
    toast(on === null ? t('Something went wrong. Please try again.') : on ? t('Saved to your favourites') : t('Removed from saved'));
  };

  const tutorial = config && (getLang() === 'ne' && config.tutorial_ne ? config.tutorial_ne : config.tutorial);

  const head = (
    <View style={{ paddingHorizontal: 18 }}>
      <StackBack route={route} navigation={navigation} />
      {/* Post your ad now */}
      <View style={[s.hero, shadow()]}>
        <View style={s.glow} />
        <View style={s.rings} />
        <T w="b" size={25} color="#fff" style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.5 }}>{t('Post your ad now')}</T>
        <T size={13.5} color="rgba(255,255,255,.75)" lines={2} style={{ marginTop: 6, maxWidth: '92%' }}>
          {t("Do you have any extra products lying around your home that you're not using? Why not sell them to make some extra cash?")}
        </T>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          <Button small icon="plus" title={t('Post a free ad')} onPress={() => goTab('post')} full={false} />
          {tutorial ? <Button small kind="link" icon="play" title={t('Play tutorial')} color="#fff" onPress={() => openWeb(tutorial)} full={false} style={s.ghost} /> : null}
        </View>
      </View>

      {/* search + place */}
      <View style={[s.searchCard, { backgroundColor: C.card, borderColor: C.line }, shadow()]}>
        <View style={s.searchRow}>
          <Icon name="search" size={19} color={C.g2} />
          <TextInput
            ref={input}
            value={q}
            onChangeText={setQ}
            placeholder={t('What are you looking for?')}
            placeholderTextColor={C.g3}
            returnKeyType="search"
            onSubmitEditing={submit}
            autoCorrect={false}
            keyboardAppearance={getScheme()}
            selectionColor={C.k}
            style={[s.searchInput, { color: C.k, fontFamily: ff('r') }, Platform.OS === 'web' && { outlineStyle: 'none' }]}
          />
          {q ? (
            <Pressable onPress={() => { setQ(''); setF((x) => ({ ...x, q: '' })); }} hitSlop={10} accessibilityLabel={t('Clear all')}>
              <Icon name="close" size={17} color={C.g} />
            </Pressable>
          ) : null}
          <Pressable onPress={submit} style={[s.sbtn, { backgroundColor: C.y }]} accessibilityRole="button" accessibilityLabel={t('Search')}>
            <Icon name="search" size={19} color={C.yInk} width={2.1} />
          </Pressable>
        </View>
        <View style={[s.placeRow, { borderTopColor: C.line }]}>
          <Pressable onPress={() => setSheet('loc')} style={s.placeBtn} accessibilityRole="button">
            <Icon name="pin" size={17} color={C.k} />
            <T w="m" size={14} lines={1} style={{ flex: 1 }}>{locName}</T>
            <Icon name="down" size={16} color={C.g} />
          </Pressable>
          <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: C.line }} />
          <Pressable onPress={nearMe} style={s.nearBtn} accessibilityRole="button" accessibilityLabel={t('Near me')}>
            <Icon name="locate" size={17} color={C.k} />
            <T w="m" size={14} lines={1}>{t('Near me')}</T>
          </Pressable>
        </View>
      </View>

      {/* ads available / page */}
      <View style={[s.stats, { backgroundColor: C.card, borderColor: C.line }, shadow()]}>
        <View style={s.stat}>
          {busy ? <Skel w={48} h={18} /> : <T w="b" size={18}>{res ? String(total) : '–'}</T>}
          <T size={11.5} color={C.g}>{t('ads available')}</T>
        </View>
        <View style={{ width: 1, backgroundColor: C.line }} />
        <View style={s.stat}>
          {busy ? <Skel w="65%" h={18} /> : <T w="b" size={18}>{t('Page %1$s of %2$s', Math.min(page, pages), pages)}</T>}
          <T size={11.5} color={C.g}>{t('current page')}</T>
        </View>
      </View>

      {/* filters · sort · grid/list */}
      <View style={s.controls}>
        <Chip icon="filter" label={nFilters ? t('Filters') + ' · ' + nFilters : t('Filters')} on={!!nFilters} onPress={() => { setDraft(f); setSheet('filters'); }} />
        <Chip icon="sort" label={sortName} onPress={() => setSheet('sort')} />
        <View style={{ flex: 1 }} />
        <View style={[s.toggle, { backgroundColor: C.card, borderColor: C.line }]}>
          {[['grid', 'grid'], ['list', 'list']].map(([k, ic]) => (
            <Pressable key={k} onPress={() => setLook(k)} style={[s.tgl, look === k && { backgroundColor: C.y }]} accessibilityRole="button" accessibilityState={{ selected: look === k }} accessibilityLabel={k === 'grid' ? t('Grid view') : t('List view')}>
              <Icon name={ic} size={18} color={look === k ? C.yInk : C.g} width={1.9} />
            </Pressable>
          ))}
        </View>
      </View>

      {f.cat || f.advertiser || f.q ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {f.q ? <Chip label={'“' + f.q + '”'} on onClear onPress={() => { setQ(''); setF((x) => ({ ...x, q: '' })); }} /> : null}
          {f.cat ? <Chip label={catName || t('Category')} on onClear onPress={() => setF((x) => ({ ...x, cat: '' }))} /> : null}
          {f.advertiser ? <Chip label={advName || t('Seller')} on onClear onPress={() => { setAdvName(''); setF((x) => ({ ...x, advertiser: '' })); }} /> : null}
        </View>
      ) : null}

      {res && !busy && total ? (
        <T size={12.5} color={C.y} w="s" style={{ marginTop: 12, marginBottom: 10, alignSelf: 'flex-start', backgroundColor: '#191919', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
          {t('Showing %1$s–%2$s of %3$s ads', 1, shown, total)}
        </T>
      ) : (
        <View style={{ height: 14 }} />
      )}
      {banner && res && res.items.length ? <BannerCard item={banner} ratio={16 / 10} style={{ marginBottom: 14 }} onPress={() => follow(navigation, banner.link, banner.app)} /> : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SceneBody>
      <ListingRows
        data={busy && !more ? [] : rows}
        keyExtractor={(r) => r.k}
        ListHeaderComponent={head}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: top, paddingBottom: bottom, width: W, alignSelf: 'center' }}
        {...pull.props}
        onEndReached={() => res && !err && !busy && !more && page < pages && run(page + 1)}
        onEndReachedThreshold={0.6}
        renderItem={({ item: r }) => (
          <View testID="listing-row" style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 18, marginBottom: 12 }}>
            {r.ads.map((ad) => (
              <AdCard key={ad.id} ad={ad} look={look} width={cardW} onPress={() => navigation.navigate('Ad', { id: ad.id, card: ad })} saved={isSaved(ad.id)} onSave={() => save(ad.id)} />
            ))}
          </View>
        )}
        ListEmptyComponent={
          busy ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 18 }}>
              {Array.from({ length: 4 }).map((_, k) => <CardSkel key={k} width={look === 'list' ? inner : cardW} />)}
            </View>
          ) : err ? (
            <Empty icon="globe" title={err} button={t('Try again')} onPress={() => run(1)} />
          ) : (
            <Empty title={t('No ads found')} text={t('Try changing your search or clearing some filters.')} button={t('Clear all')} onPress={clearAll} />
          )
        }
        ListFooterComponent={
          more ? (
            <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 18 }}>
              {Array.from({ length: cols }).map((_, k) => <CardSkel key={k} width={cardW} />)}
            </View>
          ) : res && !busy && (page < pages || err) ? (
            <View style={{padding:18,gap:10}}>
              {!!err && <T color={C.red}>{err}</T>}
              <Button title={err ? t('Try again') : lang === 'ne' ? 'थप विज्ञापन हेर्नुहोस्' : 'Load more ads'}
                onPress={() => run(page < pages ? page + 1 : 1)} />
            </View>
          ) : null
        }
      />
      </SceneBody>
      {pull.indicator}

      <TopBar>
        <TopPill style={{ paddingLeft: 16, paddingVertical: 4 }}>
          <View style={{ flexShrink: 1 }}>
            <T w="b" size={17} lines={1} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.4 }}>{t('All listings')}</T>
            {busy ? <Skel w={82} h={12} /> : res ? <T size={11.5} color={C.g} lines={1}>{t('%s ads available', String(total))}</T> : null}
          </View>
        </TopPill>
        <View style={{ flex: 1 }} />
        <TopBtn name="heart" onPress={() => goTab('saved')} label={t('Saved ads')} />
      </TopBar>

      <TreePicker
        open={sheet === 'cat'}
        onClose={() => setSheet('filters')}
        title={t('Category')}
        all={t('All categories')}
        roots={(cats.list || []).filter((c) => !+c.parent)}
        childrenOf={(id) => (cats.children ? cats.children(id) : [])}
        searchable={cats.list || []}
        placeholder={t('Search categories…')}
        value={draft.cat}
        onPick={(c) => { setDraft((d) => ({ ...d, cat: c ? c.id : '' })); setSheet('filters'); }}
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
          <Pressable key={k} style={[s.row, { borderBottomColor: C.line }]} onPress={() => { setF((x) => ({ ...x, sort: k })); setSheet(''); }}>
            <T w="m" style={{ flex: 1 }}>{t(label)}</T>
            {f.sort === k ? <Icon name="check" size={20} width={2.2} /> : null}
          </Pressable>
        ))}
      </Sheet>
      <Sheet
        open={sheet === 'filters'}
        onClose={() => setSheet('')}
        title={t('Filters')}
        left={<Button kind="o" small title={t('Clear all')} onPress={() => setDraft({ ...draft, cat: '', pmin: '', pmax: '', cond: '', feat: '' })} />}
        right={<Button small title={t('Show results')} onPress={() => { setF((x) => ({ ...x, cat: draft.cat || '', pmin: draft.pmin || '', pmax: draft.pmax || '', cond: draft.cond || '', feat: draft.feat || '' })); setSheet(''); }} />}
      >
        <T w="s" style={s.lbl}>{t('Category')}</T>
        <Pressable onPress={() => setSheet('cat')} style={[s.pick, { backgroundColor: C.card, borderColor: C.line2 }]} accessibilityRole="button">
          <Icon name="grid" size={18} />
          <T w="m" style={{ flex: 1 }} lines={1}>{draft.cat && cats.byId && cats.byId[draft.cat] ? cats.byId[draft.cat].name : t('All categories')}</T>
          <Icon name="next" size={17} color={C.g} />
        </Pressable>
        <T w="s" style={s.lbl}>{t('Price (Rs)')}</T>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input style={{ flex: 1 }} keyboardType="number-pad" placeholder={t('Price from')} value={String(draft.pmin || '')} onChangeText={(v) => setDraft({ ...draft, pmin: v.replace(/[^\d]/g, '') })} />
          <Input style={{ flex: 1 }} keyboardType="number-pad" placeholder={t('Price up to')} value={String(draft.pmax || '')} onChangeText={(v) => setDraft({ ...draft, pmax: v.replace(/[^\d]/g, '') })} />
        </View>
        <T w="s" style={s.lbl}>{t('Condition')}</T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[['', 'Any'], ['New', 'New'], ['Used', 'Used']].map(([k, l]) => (
            <Chip key={l} label={t(l)} on={(draft.cond || '') === k} onPress={() => setDraft({ ...draft, cond: k })} />
          ))}
        </View>
        <T w="s" style={s.lbl}>{t('Featured ads')}</T>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
          <Chip label={t('Any')} on={!draft.feat} onPress={() => setDraft({ ...draft, feat: '' })} />
          <Chip label={t('Featured only')} on={!!draft.feat} onPress={() => setDraft({ ...draft, feat: 1 })} />
        </View>
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: '#0a0a0a', borderRadius: 28, padding: 20, overflow: 'hidden' },
  glow: { position: 'absolute', right: -60, bottom: -80, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,221,0,.16)' },
  rings: { position: 'absolute', right: -40, top: -60, width: 170, height: 170, borderRadius: 85, borderWidth: 26, borderColor: 'rgba(255,221,0,.07)' },
  ghost: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,.35)', paddingHorizontal: 14 },
  searchCard: { marginTop: 14, borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 18, paddingRight: 6, height: 60 },
  searchInput: { flex: 1, height: '100%', fontSize: 15.5 },
  sbtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  placeRow: { flexDirection: 'row', borderTopWidth: 1, height: 52 },
  placeBtn: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18 },
  nearBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 },
  stats: { marginTop: 12, flexDirection: 'row', borderRadius: 20, borderWidth: 1 },
  stat: { flex: 1, paddingVertical: 10, paddingHorizontal: 16 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  toggle: { flexDirection: 'row', borderWidth: 1, borderRadius: 999, padding: 3, gap: 2 },
  tgl: { width: 38, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderBottomWidth: 1 },
  lbl: { marginTop: 16, marginBottom: 8 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderRadius: 999, borderWidth: 1.5, paddingHorizontal: 18 },
});
