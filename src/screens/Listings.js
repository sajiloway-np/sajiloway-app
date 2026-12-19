// All listings – like the website's listings page: "Post your ad now", search with place and Near me,
// ads available / page, Filters · Newest · grid or list, "Showing 1–12 of 12 ads", cards that load as you scroll.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Keyboard, ScrollView, Platform, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import Pressable from '../ui/Pressable';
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
import { AdCard, BannerCard, Button, CardSkel, Chip, Empty, Icon, Input, StackBack, T, toast, useBottomGap } from '../ui';
import Sheet from '../ui/Sheet';
import ChoiceSheet from '../ui/ChoiceSheet';
import { showIOSChoices } from '../ui/systemDialogs';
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
  if (Platform.OS !== 'web') return <FlatList {...props} removeClippedSubviews={false} automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'} />;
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
  const { lang, isSaved, toggleSaved, place, savePlace, config, token, adsVersion, loadConfig, syncSaved } = useApp();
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
  const nextSheet = useRef('');
  const [draft, setDraft] = useState({});
  const input = useRef(null);
  const [focused, setFocused] = useState(false);
  const [locating, setLocating] = useState(false);
  const locationRead = useRef(0);
  const lastSession = useRef(token);
  const failedPage = useRef(1);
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
  const banner = B.data?.placements?.listings_banner?.items?.[0];

  const run = useCallback(
    async (pg = 1, fresh = false, supersede = false) => {
      if (pg > 1 && loading.current) return;
      loading.current = true;
      const id = ++reqId.current;
      const params = { ...f, per_page: PER, page: pg, offset:(pg-1)*PER };
      setErr('');
      setMore(pg > 1);
      try {
        // Normal navigation can show cached results straight away. Keep the
        // current cards visible during pull-to-refresh and account changes.
        if (pg === 1 && !fresh) {
          const old = await remembered('/listings', params);
          if (id !== reqId.current) return;
          setBusy(!old);
          setRes(old?.data || null);
          setPage(1);
        }
        const r = await fetchShared('/listings', params, { persist: pg === 1, fresh, supersede });
        if (id !== reqId.current) return;
        setRes((old) => {
          if (pg === 1 || !old) return r;
          const seen = new Set(old.items.map(ad => String(ad.id)));
          return { ...r, items: old.items.concat(r.items.filter(ad => !seen.has(String(ad.id)))) };
        });
        setPage(pg);
      } catch (e) {
        if (id !== reqId.current) return;
        failedPage.current = pg;
        setErr(e.message);
        if (fresh) toast(e.message);
      } finally {
        if (id === reqId.current) {
          loading.current = false;
          setBusy(false);
          setMore(false);
        }
      }
    },
    [f, lang] // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    // Tabs remain mounted while the user signs in or switches accounts.
    const changed = token !== lastSession.current;
    lastSession.current = token;
    run(1, changed, changed);
    return () => { reqId.current++; };
  }, [run, adsVersion, token]);

  const pull = usePullRefresh(() => Promise.all([
    run(1, true), B.reload(true), cats.reload(), loadConfig(true), syncSaved(null, true),
  ]), top, !sheet);

  const submit = () => {
    Keyboard.dismiss();
    setF((x) => ({ ...x, q: q.trim() }));
  };
  const setSort = sort => {
    setF(current => current.sort === sort ? current : { ...current, sort });
    setSheet('');
  };
  const openSort = () => {
    const choices = SORTS.map(([key, label]) => [key, t(label)]);
    if (!showIOSChoices({ title: t('Sort'), choices, value: f.sort, onSelect: setSort })) {
      Keyboard.dismiss();
      setSheet('sort');
    }
  };
  // UIKit cannot present the category picker while its previous modal is
  // still dismissing. Wait for the actual dismissal in both directions.
  const switchFilterSheet = target => {
    Keyboard.dismiss();
    if (Platform.OS !== 'ios') return setSheet(target);
    nextSheet.current = target;
    setSheet('');
  };
  const afterDismiss = () => {
    if (nextSheet.current) setSheet(nextSheet.current);
    nextSheet.current = '';
  };
  const selectPlace = (loc) => {
    locationRead.current++;
    setLocating(false);
    setF((x) => ({ ...x, loc }));
  };
  const clearAll = () => {
    locationRead.current++;
    setLocating(false);
    setQ('');
    setAdvName('');
    setF(EMPTY);
  };

  const nearMe = async () => {
    if (place?.id) return selectPlace(place.id);
    const id = ++locationRead.current;
    setLocating(true);
    const r = await locate(true);
    if (id !== locationRead.current) return;
    setLocating(false);
    if (r.status === 'on') {
      savePlace(r.place);
      selectPlace(r.place.id);
    } else if (r.status === 'denied') toast(t('Location is turned off for this app. You can allow it later in your phone settings.'));
    else if (r.status === 'out') {
      selectPlace('');
      toast(t('You seem to be outside Nepal, so we will show ads from all over Nepal.'));
    } else toast(t('Something went wrong. Please try again.'));
  };

  const catName = f.cat && cats.byId && cats.byId[f.cat] ? cats.byId[f.cat].name : '';
  const locName = f.loc && cats.locById && cats.locById[f.loc] ? cats.locById[f.loc].name : t('All Nepal');
  const sortName = t((SORTS.find((x) => x[0] === f.sort) || SORTS[0])[1]);
  const nFilters = (f.pmin ? 1 : 0) + (f.pmax ? 1 : 0) + (f.cond ? 1 : 0) + (f.feat ? 1 : 0) + (f.cat ? 1 : 0);
  const locs = cats.locs || [];
  const roots = locs.filter(l => !+l.parent);
  const regions = roots.length === 1 ? cats.locChildren(roots[0].id) : [];
  const locRoots = regions.length ? regions : roots;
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

      {/* Search and location */}
      <View style={[s.searchRow, { backgroundColor: C.card, borderColor: focused ? C.y : C.line }, shadow()]}>
        <TextInput
          ref={input}
          testID="listings-search"
          accessibilityLabel={t('Search')}
          value={q}
          onChangeText={setQ}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={t('What are you looking for?')}
          placeholderTextColor={C.g}
          returnKeyType="search"
          onSubmitEditing={submit}
          autoCorrect={false}
          keyboardAppearance={getScheme()}
          selectionColor={C.k}
          style={[s.searchInput, { color: C.k, fontFamily: ff('r') }, Platform.OS === 'web' && { outlineStyle: 'none' }]}
        />
        {q ? (
          <Pressable onPress={() => { setQ(''); setF((x) => ({ ...x, q: '' })); }}
            style={s.clear} accessibilityRole="button" accessibilityLabel={t('Clear all')}>
            <Icon name="close" size={17} color={C.g} />
          </Pressable>
        ) : null}
        <Pressable testID="listings-submit" onPress={submit} accessibilityRole="button" accessibilityLabel={t('Search')}
          style={({ pressed }) => [s.sbtn, { backgroundColor: C.y }, pressed && s.pressed]}>
          <Icon name="search" size={20} color={C.yInk} width={2.1} />
        </Pressable>
      </View>
      <View style={s.placeRow}>
        <Pressable testID="listings-location" onPress={() => { Keyboard.dismiss(); setSheet('loc'); }} accessibilityRole="button"
          accessibilityLabel={t('Location') + ', ' + locName}
          style={({ pressed }) => [s.placeBtn, { backgroundColor: C.card, borderColor: C.line }, pressed && s.pressed]}>
          <View style={[s.pin, { backgroundColor: C.ySoft }]}>
            <Icon name="pin" size={16} color={C.scheme === 'dark' ? C.y : C.k} />
          </View>
          <T w="s" size={14} lines={1} style={{ flex: 1 }}>{locName}</T>
          <Icon name="down" size={16} color={C.g} />
        </Pressable>
        <Pressable testID="listings-near" onPress={nearMe} accessibilityRole="button" accessibilityLabel={t('Near me')}
          disabled={locating} accessibilityState={{ busy: locating }}
          style={({ pressed }) => [s.nearBtn, { backgroundColor: C.dk }, (pressed || locating) && s.pressed]}>
          <Icon name="locate" size={17} color={C.y} />
          <T w="s" size={14} color={C.onDk} lines={1} style={{ flexShrink: 1 }}>{t('Near me')}</T>
        </Pressable>
      </View>

      {/* ads available / page */}
      <View style={[s.stats, { backgroundColor: C.card, borderColor: C.line }, shadow()]}>
        <View style={s.stat}>
          <T w="b" size={18}>{res && !busy ? String(total) : '–'}</T>
          <T size={11.5} color={C.g}>{t('ads available')}</T>
        </View>
        <View style={{ width: 1, backgroundColor: C.line }} />
        <View style={s.stat}>
          <T w="b" size={18}>{res && !busy ? t('Page %1$s of %2$s', Math.min(page, pages), pages) : '–'}</T>
          <T size={11.5} color={C.g}>{t('current page')}</T>
        </View>
      </View>

      {/* filters · sort · grid/list */}
      <View style={s.controls}>
        <Chip icon="filter" label={nFilters ? t('Filters') + ' · ' + nFilters : t('Filters')} on={!!nFilters} onPress={() => { Keyboard.dismiss(); setDraft(f); setSheet('filters'); }} />
        <Chip icon="sort" label={sortName} onPress={openSort} />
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
            <Empty icon="globe" title={err} button={t('Try again')} onPress={() => run(1, true)} />
          ) : (
            <Empty title={t('No ads found')} text={t('Try changing your search or clearing some filters.')} button={t('Clear all')} onPress={clearAll} />
          )
        }
        ListFooterComponent={
          more ? (
            <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 18 }}>
              {Array.from({ length: cols }).map((_, k) => <CardSkel key={k} width={cardW} />)}
            </View>
          ) : shown > 0 && !busy && (page < pages || err) ? (
            <View style={{padding:18,gap:10}}>
              {!!err && <T color={C.red}>{err}</T>}
              <Button title={err ? t('Try again') : lang === 'ne' ? 'थप विज्ञापन हेर्नुहोस्' : 'Load more ads'}
                onPress={() => err ? run(failedPage.current, true) : run(page + 1)} />
            </View>
          ) : null
        }
      />
      </SceneBody>
      {pull.indicator}

      <TopBar>
        <TopPill style={{ paddingLeft: 16, paddingVertical: 4 }}>
          <View style={{ flexShrink: 1, alignItems: Platform.OS === 'ios' ? 'center' : 'flex-start' }}>
            <T w="b" size={17} lines={1} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.4 }}>{t('All listings')}</T>
            <T size={11.5} color={C.g} lines={1}>{t('%s ads available', res && !busy ? String(total) : '–')}</T>
          </View>
        </TopPill>
        <View style={{ flex: 1 }} />
        <TopBtn name="heart" onPress={() => goTab('saved')} label={t('Saved ads')} />
      </TopBar>

      <TreePicker
        open={sheet === 'cat'}
        onClose={() => switchFilterSheet('filters')}
        onDismiss={afterDismiss}
        title={t('Category')}
        all={t('All categories')}
        roots={(cats.list || []).filter((c) => !+c.parent)}
        childrenOf={(id) => (cats.children ? cats.children(id) : [])}
        searchable={cats.list || []}
        placeholder={t('Search categories…')}
        value={draft.cat}
        onPick={(c) => { setDraft((d) => ({ ...d, cat: c ? c.id : '' })); switchFilterSheet('filters'); }}
      />
      <TreePicker
        open={sheet === 'loc'}
        onClose={() => setSheet('')}
        title={t('Location')}
        all={t('All Nepal')}
        roots={locRoots}
        childrenOf={(id) => (cats.locChildren ? cats.locChildren(id) : [])}
        searchable={regions.length ? locs.filter(l => +l.parent) : locs}
        placeholder={t('Search places…')}
        value={f.loc}
        onPick={(l) => { selectPlace(l ? l.id : ''); setSheet(''); }}
      />
      <ChoiceSheet open={sheet === 'sort'} onClose={() => setSheet('')} title={t('Sort')}>
        {SORTS.map(([k, label]) => (
          <Pressable key={k} style={[s.row, { borderBottomColor: C.line }]} onPress={() => setSort(k)}
            accessibilityRole="button" accessibilityState={{ selected: f.sort === k }}>
            <T w="m" style={{ flex: 1 }}>{t(label)}</T>
            {f.sort === k ? <Icon name="check" size={20} width={2.2} /> : null}
          </Pressable>
        ))}
      </ChoiceSheet>
      <Sheet
        open={sheet === 'filters'}
        onDismiss={afterDismiss}
        onClose={() => setSheet('')}
        title={t('Filters')}
        left={<Button kind="o" small title={t('Clear all')} onPress={() => setDraft({ ...draft, cat: '', pmin: '', pmax: '', cond: '', feat: '' })} />}
        right={<Button small title={t('Show results')} onPress={() => { setF((x) => ({ ...x, cat: draft.cat || '', pmin: draft.pmin || '', pmax: draft.pmax || '', cond: draft.cond || '', feat: draft.feat || '' })); setSheet(''); }} />}
      >
        <T w="s" style={s.lbl}>{t('Category')}</T>
        <Pressable onPress={() => switchFilterSheet('cat')} style={[s.pick, { backgroundColor: C.card, borderColor: C.line2 }]} accessibilityRole="button">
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
  searchRow: { marginTop: 14, flexDirection: 'row', alignItems: 'center', height: 56, borderRadius: 28, borderWidth: 1.5, paddingLeft: 18, paddingRight: 5 },
  searchInput: { flex: 1, minWidth: 0, height: '100%', fontSize: 15, marginRight: 4 },
  clear: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  sbtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  placeRow: { flexDirection: 'row', gap: 9, marginTop: 9 },
  placeBtn: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 9, paddingLeft: 7, paddingRight: 14, minHeight: 46, borderRadius: 23, borderWidth: 1 },
  pin: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  nearBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, maxWidth: '45%', borderRadius: 23 },
  pressed: { opacity: 0.76 },
  stats: { marginTop: 12, flexDirection: 'row', borderRadius: 20, borderWidth: 1 },
  stat: { flex: 1, paddingVertical: 10, paddingHorizontal: 16 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  toggle: { flexDirection: 'row', borderWidth: 1, borderRadius: 999, padding: 3, gap: 2 },
  tgl: { width: 38, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderBottomWidth: 1 },
  lbl: { marginTop: 16, marginBottom: 8 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderRadius: 999, borderWidth: 1.5, paddingHorizontal: 18 },
});
