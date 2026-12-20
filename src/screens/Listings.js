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
import { openWeb } from '../links';
import { locate } from '../device';
import { AdCard, Button, CardSkel, Chip, Choices, ClearIcon, Empty, Icon, Input, Loading, StackBack, T, toast, useBottomGap } from '../ui';
import BusinessAd, { openBusinessAd } from '../ui/BusinessAd';
import { listingRows } from '../businessAds';
import Sheet from '../ui/Sheet';
import VideoSheet from '../ui/VideoSheet';
import { tutorialSource } from '../ui/tutorialSource';
import ChoiceSheet from '../ui/ChoiceSheet';
import { showIOSChoices } from '../ui/systemDialogs';
import TreePicker from '../ui/TreePicker';
import TopBar, { TopBtn, useTopGap } from '../ui/TopBar';
import { SceneBody } from '../navigator';
import { MapPreview } from './ListingMap';
import RecentAds from '../ui/RecentAds';
import { GlassLayer } from '../ui/GlassLayer';
import { useGlassSelection } from '../haptics';
import useSegmentSwipe from '../ui/useSegmentSwipe';

const SORTS = [
  ['new', 'Newest'],
  ['plh', 'Price: Low to High'],
  ['phl', 'Price: High to Low'],
  ['az', 'Name: A to Z'],
  ['za', 'Name: Z to A'],
];
const PER = 20;
/** @type {('grid' | 'list')[]} */
const LOOKS = ['grid', 'list'];
/** @type {{q: string, cat: string | number, loc: string | number, sort: string, pmin: string, pmax: string, cond: string, feat: '' | 1, advertiser: string | number}} */
const EMPTY = { q: '', cat: '', loc: '', sort: 'new', pmin: '', pmax: '', cond: '', feat: '', advertiser: '' };

// Site links use slugs. The API accepts either form, while the pickers use IDs.
function selection(list, value) {
  return value ? list?.find(item => item.slug === value || String(item.id) === String(value)) : null;
}

// Browser FlatList spacers can cover an entire appended page. Keep fetched rows
// mounted on web, bounding each additional render with the Load more button.
function ListingRows(props) {
  // Each row contains up to three cards, and the header fills most of a phone.
  if (Platform.OS !== 'web') return <FlatList {...props} initialNumToRender={4} maxToRenderPerBatch={4}
    removeClippedSubviews={false} automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'} />;
  const { data, renderItem, keyExtractor, ListHeaderComponent, ListEmptyComponent,
    ListFooterComponent, onEndReached, onEndReachedThreshold, ...scroll } = props;
  return <ScrollView {...scroll}>
    {ListHeaderComponent}
    {data.length ? data.map(item => <React.Fragment key={keyExtractor(item)}>{renderItem({item})}</React.Fragment>) : ListEmptyComponent}
    {ListFooterComponent}
  </ScrollView>;
}

// Keep the per-card callbacks inside the memo boundary. A tap on the menu
// or a keystroke in search should not redraw every loaded image.
function ResultCard(props) {
  const { ad, look, width, navigation, saved, save } = props;
  return <AdCard ad={ad} look={look} width={width} saved={saved}
    onPress={() => navigation.navigate('Ad', { id: ad.id, card: ad })} onSave={() => save(ad.id)} />;
}
const ListingCard = React.memo(ResultCard);

export default function Listings({ navigation, route, active = true }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width, 760);
  const inner = W - 36;
  const { lang, isSaved, toggleSaved, place, savePlace, config, token, adsVersion, loadConfig, syncSaved } = useApp();
  const cats = useCategories();
  const top = useTopGap(6);
  const bottom = useBottomGap(10);
  const p = route.params || {};

  const [lastRoute, setLastRoute] = useState(null);
  const [q, setQ] = useState('');
  const [f, setF] = useState(EMPTY);
  const [advName, setAdvName] = useState('');
  const [look, setLook] = useState(LOOKS[0]);
  const chooseLook = useGlassSelection(look, setLook);
  const lookSwipe = useSegmentSwipe(LOOKS.indexOf(look), LOOKS.length, i => chooseLook(LOOKS[i]));
  const [res, setRes] = useState(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(true);
  // Loading and retry state belong to the current query, not the previous account or language.
  const query = useMemo(() => ({ filters: f, lang, token, adsVersion }), [f, lang, token, adsVersion]);
  const [status, setStatus] = useState(null);
  const more = status?.query === query && status.more === true;
  const err = status?.query === query && status.error ? status.error : '';
  // Skip hidden pickers until first use. Keep each one mounted once opened
  // so its exit animation and UIKit's onDismiss handoff can finish.
  const [sheet, setCurrentSheet] = useState('');
  const [opened, setOpened] = useState(/** @type {Record<string, boolean>} */ ({}));
  const setSheet = name => {
    if (name && !opened[name]) setOpened(previous => ({ ...previous, [name]: true }));
    setCurrentSheet(name);
  };
  const nextSheet = useRef('');
  const [draft, setDraft] = useState(EMPTY);
  const input = useRef(null);
  const [focused, setFocused] = useState(false);
  const [locating, setLocating] = useState(false);
  const locationRead = useRef(0);
  const lastSession = useRef(token);
  const pending = useRef({ id: 0, loading: false });

  const cols = look === 'list' ? 1 : W >= 600 ? 3 : 2;
  const cardW = look === 'list' ? inner : Math.floor((inner - (cols - 1) * 12) / cols);

  // Apply incoming filters before issuing a request so a deep link never loads the old query first.
  if (!lastRoute || lastRoute.key !== p.key || lastRoute.focus !== p.focus) {
    setLastRoute({ key: p.key, focus: p.focus });
    if (p.key || Object.keys(EMPTY).some(key => p[key] !== undefined)) {
      setF({
        cat: p.cat || '', loc: p.loc || '', q: p.q || '', advertiser: p.advertiser || '',
        feat: p.feat && p.feat !== '0' ? 1 : '',
        pmin: String(p.pmin ?? ''), pmax: String(p.pmax ?? ''),
        cond: ['New', 'Used'].find(value => value.toLowerCase() === String(p.cond).toLowerCase()) || '',
        sort: SORTS.some(([key]) => key === p.sort) ? p.sort : EMPTY.sort,
      });
      setAdvName(p.advName || '');
      setQ(p.q || '');
    }
  }
  useEffect(() => {
    if (!p.focus) return;
    const timer = setTimeout(() => input.current?.focus?.(), 350);
    return () => clearTimeout(timer);
  }, [p.key, p.focus]);

  const B = useData('/banners', null, { ttl: 5 * 60 * 1000 });
  const banner = B.data?.placements?.listings_banner;
  const hasBanner = !!banner?.items?.length;
  const filterAd = useRef(null);
  const [filterWidth, setFilterWidth] = useState(Math.min(W, 640) - 40);

  const load = useCallback(
    (pg, fresh, supersede = false) => {
      const current = pending.current;
      current.loading = true;
      const id = ++current.id;
      const params = { ...query.filters, per_page: PER, page: pg, offset:(pg-1)*PER };
      const fetchPage = () => fetchShared('/listings', params, { persist: pg === 1, fresh, supersede });
      // Normal navigation can show cached results straight away. Keep the
      // current cards visible during pull-to-refresh and account changes.
      const request = pg === 1 && !fresh
        ? remembered('/listings', params).then(old => {
            if (id !== current.id) return;
            setBusy(!old);
            setRes(old?.data || null);
            setPage(1);
            return fetchPage();
          })
        : fetchPage();

      return request.then(r => {
        if (id !== current.id) return;
        setRes((old) => {
          if (pg === 1 || !old) return r;
          const seen = new Set(old.items.map(ad => String(ad.id)));
          return { ...r, items: old.items.concat(r.items.filter(ad => !seen.has(String(ad.id)))) };
        });
        setPage(pg);
        setStatus(null);
      }).catch(e => {
        if (id !== current.id) return;
        setStatus({ query, error: e.message, failedPage: pg });
        if (fresh) toast(e.message);
      }).finally(() => {
        if (id !== current.id) return;
        current.loading = false;
        setBusy(false);
      });
    },
    [query]
  );

  useEffect(() => {
    // Tabs remain mounted while the user signs in or switches accounts.
    const changed = token !== lastSession.current;
    lastSession.current = token;
    const current = pending.current;
    load(1, changed, changed);
    return () => { current.id++; };
  }, [load, token]);

  const run = (pg, fresh = false) => {
    if (pg > 1 && pending.current.loading) return;
    setStatus(pg > 1 ? { query, more: true } : null);
    return load(pg, fresh);
  };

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
    if (filterAd.current) {
      const item = filterAd.current;
      filterAd.current = null;
      openBusinessAd(navigation, item);
    }
    if (nextSheet.current) setSheet(nextSheet.current);
    nextSheet.current = '';
  };
  const openFilterAd = item => {
    if (Platform.OS === 'ios') filterAd.current = item;
    setSheet('');
    if (Platform.OS !== 'ios') openBusinessAd(navigation, item);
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

  const catName = selection(cats.list, f.cat)?.name;
  const draftCat = selection(cats.list, draft.cat);
  const location = selection(cats.locs, f.loc);
  const locName = location?.name || t('All Nepal');
  const sortName = t((SORTS.find((x) => x[0] === f.sort) || SORTS[0])[1]);
  const nFilters = (f.pmin ? 1 : 0) + (f.pmax ? 1 : 0) + (f.cond ? 1 : 0) + (f.feat ? 1 : 0) + (f.cat ? 1 : 0);
  const locs = cats.locs || [];
  const roots = opened.loc ? locs.filter(l => !+l.parent) : [];
  const regions = roots.length === 1 ? cats.locChildren(roots[0].id) : [];
  const locRoots = regions.length ? regions : roots;
  const total = res ? res.total : 0;
  const pages = res ? Math.max(1, res.pages || 1) : 1;
  const shown = res ? res.items.length : 0;

  const rows = useMemo(() => listingRows(res?.items || [], cols, total, hasBanner), [res, cols, total, hasBanner]);
  const wide = <BusinessAd name="listings_banner" placement={banner} width={inner} active={active && !sheet} />;

  const save = useCallback(async (id) => {
    const on = await toggleSaved(id);
    toast(on === null ? t('Something went wrong. Please try again.') : on ? t('Saved to your favourites') : t('Removed from saved'));
  }, [toggleSaved]);

  // Newer website settings send the localized tutorial with the Home page.
  const tutorialLink = (lang === 'ne' && config?.tutorial_ne) || config?.tutorial;
  const tutorial = tutorialLink ? { url: tutorialLink } : config?.home?.video;
  const tutorialUrl = tutorial?.embed || tutorial?.url;

  const head = (
    <View style={{ paddingHorizontal: 18 }}>
      <StackBack route={route} navigation={navigation} />
      {/* Post your ad now */}
      <View style={[s.hero, shadow()]}>
        <View style={s.glow} />
        <View style={s.rings} />
        <T w="b" size={25} color="#fff" style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.5 }}>{t('Post your ad now')}</T>
        <T size={13.5} color="rgba(255,255,255,.75)" style={{ marginTop: 6, maxWidth: '92%' }}>
          {t("Do you have any extra products lying around your home that you're not using? Why not sell them to make some extra cash?")}
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
          <Button small icon="plus" title={t('Post a free ad')} onPress={() => goTab('post')} full={false} />
          {tutorialUrl ? <Button small kind="link" icon="play" title={t('Play tutorial')} color="#fff" onPress={() => {
            if (tutorialSource(tutorialUrl)) setSheet('tutorial');
            else openWeb(tutorialUrl);
          }} full={false} style={s.ghost} /> : null}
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
          style={[s.searchInput, { color: C.k, fontFamily: ff('r') }, Platform.OS === 'web' && { outlineWidth: 0 }]}
        />
        {q ? (
          <Pressable onPress={() => { setQ(''); setF((x) => ({ ...x, q: '' })); }}
            style={s.clear} accessibilityRole="button" accessibilityLabel={t('Clear all')}>
            <ClearIcon size={17} />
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
        {!!(config?.map?.on ?? true) && !!(config?.map?.in_header ?? true) && <>
          <View style={{ width: 1, backgroundColor: C.line }} />
          <Pressable accessibilityRole="button" accessibilityLabel={t('Map')} testID="listings-map"
            onPress={() => { Keyboard.dismiss(); goTab('map'); }} style={s.map}>
            <Icon name="map" size={19} color={C.k} />
            <T size={11.5} color={C.g}>{t('Map')}</T>
          </Pressable>
        </>}
      </View>

      {/* filters · sort · grid/list */}
      <View style={s.controls}>
        <Chip icon="filter" label={nFilters ? t('Filters') + ' · ' + nFilters : t('Filters')} on={!!nFilters} onPress={() => { Keyboard.dismiss(); setDraft(f); setSheet('filters'); }} />
        <Chip icon="sort" label={sortName} onPress={openSort} />
        <View style={{ flex: 1 }} />
        <View {...lookSwipe} style={[s.toggle, { borderColor: C.line }]}>
          <GlassLayer radius={20} color={C.card} />
          {LOOKS.map(k => (
            <Pressable key={k} onPress={() => chooseLook(k)} style={[s.tgl, look === k && { backgroundColor: C.y }]} accessibilityRole="button" accessibilityState={{ selected: look === k }} accessibilityLabel={k === 'grid' ? t('Grid view') : t('List view')}>
              <Icon name={k} size={18} color={look === k ? C.yInk : C.g} width={1.9} />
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
        renderItem={({ item: r }) => r.banner ? wide : (
          <View testID="listing-row" style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 18, marginBottom: 12 }}>
            {r.ads.map((ad) => (
              <ListingCard key={ad.id} ad={ad} look={look} width={cardW} navigation={navigation}
                saved={isSaved(ad.id)} save={save} lang={lang} scheme={getScheme()} />
            ))}
          </View>
        )}
        ListEmptyComponent={
          busy ? (
            <>
              {active && <Loading compact />}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 18 }}>
                {Array.from({ length: 4 }).map((_, k) => <CardSkel key={k} width={look === 'list' ? inner : cardW} />)}
              </View>
            </>
          ) : err ? (
            <Empty icon="globe" title={err} button={t('Try again')} onPress={() => run(1, true)} />
          ) : (
            <>
              <Empty title={t('No ads found')} text={t('Try changing your search or clearing some filters.')} button={t('Clear all')} onPress={clearAll} />
              {res && wide}
            </>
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
                onPress={() => err ? run(status.failedPage, true) : run(page + 1)} />
            </View>
          ) : !busy && !err ? (
            <>
              <View style={{ paddingHorizontal: 18 }}><MapPreview /></View>
              <RecentAds navigation={navigation} listings active={active} />
            </>
          ) : null
        }
      />
      </SceneBody>
      {pull.indicator}

      <TopBar twoLines heading={
        <View style={{ flexShrink: 1, alignItems: Platform.OS === 'ios' ? 'center' : 'flex-start' }}>
          <T w="b" size={17} lines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flexShrink: 1, letterSpacing: getLang() === 'ne' ? 0 : -0.4 }}>{t('All listings')}</T>
          <T size={11.5} color={C.g} lines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{t('%s ads available', res && !busy ? String(total) : '–')}</T>
        </View>
      }>
        <TopBtn name="heart" onPress={() => goTab('saved')} label={t('Saved ads')} />
      </TopBar>

      {opened.tutorial && tutorialUrl && <VideoSheet open={sheet === 'tutorial'} video={tutorial} onClose={() => setSheet('')} />}
      {opened.cat && <TreePicker
        open={sheet === 'cat'}
        onClose={() => switchFilterSheet('filters')}
        onDismiss={afterDismiss}
        title={t('Category')}
        all={t('All categories')}
        roots={(cats.list || []).filter((c) => !+c.parent)}
        childrenOf={(id) => (cats.children ? cats.children(id) : [])}
        searchable={cats.list || []}
        placeholder={t('Search categories…')}
        value={draftCat?.id || draft.cat}
        onPick={(c) => { setDraft((d) => ({ ...d, cat: c ? c.id : '' })); switchFilterSheet('filters'); }}
      />}
      {opened.loc && <TreePicker
        open={sheet === 'loc'}
        onClose={() => setSheet('')}
        title={t('Location')}
        all={t('All Nepal')}
        roots={locRoots}
        childrenOf={(id) => (cats.locChildren ? cats.locChildren(id) : [])}
        searchable={regions.length ? locs.filter(l => +l.parent) : locs}
        placeholder={t('Search places…')}
        value={location?.id || f.loc}
        onPick={(l) => { selectPlace(l ? l.id : ''); setSheet(''); }}
      />}
      {opened.sort && <ChoiceSheet open={sheet === 'sort'} onClose={() => setSheet('')} title={t('Sort')}>
        {SORTS.map(([k, label]) => (
          <Pressable key={k} style={[s.row, { borderBottomColor: C.line }]} onPress={() => setSort(k)}
            accessibilityRole="button" accessibilityState={{ selected: f.sort === k }}>
            <T w="m" style={{ flex: 1 }}>{t(label)}</T>
            {f.sort === k ? <Icon name="check" size={20} width={2.2} /> : null}
          </Pressable>
        ))}
      </ChoiceSheet>}
      {opened.filters && <Sheet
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
          <T w="m" style={{ flex: 1 }} lines={1}>{draftCat?.name || t('All categories')}</T>
          <Icon name="next" size={17} color={C.g} />
        </Pressable>
        <T w="s" style={s.lbl}>{t('Price (Rs)')}</T>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input style={{ flex: 1 }} inputStyle={{ minWidth: 0 }} keyboardType="number-pad" placeholder={t('Price from')} value={String(draft.pmin || '')} onChangeText={(v) => setDraft({ ...draft, pmin: v.replace(/[^\d]/g, '') })} />
          <Input style={{ flex: 1 }} inputStyle={{ minWidth: 0 }} keyboardType="number-pad" placeholder={t('Price up to')} value={String(draft.pmax || '')} onChangeText={(v) => setDraft({ ...draft, pmax: v.replace(/[^\d]/g, '') })} />
        </View>
        <T w="s" style={s.lbl}>{t('Condition')}</T>
        <Choices gap={8} value={draft.cond || ''} onChange={cond => setDraft(d => ({ ...d, cond }))}
          items={[{ value: '', label: t('Any') }, { value: 'New', label: t('New') }, { value: 'Used', label: t('Used') }]} />
        <T w="s" style={s.lbl}>{t('Featured ads')}</T>
        <View style={{ marginBottom: 6 }}>
          <Choices gap={8} value={draft.feat ? 1 : ''} onChange={feat => setDraft(d => ({ ...d, feat }))}
            items={[{ value: '', label: t('Any') }, { value: 1, label: t('Featured only') }]} />
        </View>
        <View onLayout={e => setFilterWidth(e.nativeEvent.layout.width)}>
          <BusinessAd name="listings_square" placement={B.data?.placements?.listings_square}
            width={filterWidth} active={active && sheet === 'filters'} onOpen={openFilterAd} />
        </View>
      </Sheet>}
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
  map: { minWidth: 58, borderRadius: 19, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', gap: 3 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 14 },
  toggle: { flexDirection: 'row', borderWidth: 1, borderRadius: 999, padding: 3, gap: 2 },
  tgl: { width: 38, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderBottomWidth: 1 },
  lbl: { marginTop: 16, marginBottom: 8 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderRadius: 999, borderWidth: 1.5, paddingHorizontal: 18 },
});
