// Home: announcement, search, near me, categories, banners, featured and newest ads.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { C, R } from '../theme';
import { t } from '../i18n';
import { get } from '../api';
import { useApp } from '../state';
import { goTab } from '../nav';
import { follow } from '../links';
import { locate } from '../device';
import { AdCard, BannerCard, CardSkel, Chip, Empty, Icon, IconButton, Section, Skel, T, toast } from '../ui';
import { useCategories } from '../data';

export function Announcement() {
  const { config } = useApp();
  const nav = useNavigation();
  const a = config && config.announcement;
  if (!a || !a.text) return null;
  const pal = { yellow: [C.y, C.k], dark: [C.k, '#fff'], red: [C.red, '#fff'], green: [C.green, '#fff'], blue: [C.blue, '#fff'], light: [C.card, C.k] }[a.color] || [C.y, C.k];
  return (
    <Pressable onPress={a.link ? () => follow(nav, a.link, a.app) : undefined} style={[s.ann, { backgroundColor: pal[0] }]} accessibilityRole={a.link ? 'link' : 'text'}>
      <T w="s" size={13.5} color={pal[1]} center style={{ flex: 1 }}>
        {a.text}
      </T>
      {a.link ? <Icon name="next" size={16} color={pal[1]} width={2} /> : null}
    </Pressable>
  );
}


/** Home slides: swipe, and they move by themselves every few seconds. */
export function Slides({ placement, width, height = 160, style }) {
  const nav = useNavigation();
  const items = (placement && placement.items) || [];
  const [i, setI] = useState(0);
  const ref = useRef(null);
  const touching = useRef(false);
  useEffect(() => {
    if (items.length < 2) return;
    const ms = Math.max(3, (placement && placement.interval) || 7) * 1000;
    const id = setInterval(() => {
      if (touching.current) return;
      setI((x) => {
        const n = (x + 1) % items.length;
        try {
          ref.current && ref.current.scrollTo({ x: n * width, animated: true });
        } catch (e) {
          // Not needed: carry on quietly.
        }
        return n;
      });
    }, ms);
    return () => clearInterval(id);
  }, [items.length, width, placement]);
  if (!items.length) return null;
  return (
    <View style={style}>
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => (touching.current = true)}
        onScrollEndDrag={() => (touching.current = false)}
        onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={16}
      >
        {items.map((it, k) => (
          <View key={k} style={{ width, paddingHorizontal: 18 }}>
            <BannerCard item={it} height={height} onPress={() => follow(nav, it.link, it.app)} />
          </View>
        ))}
      </ScrollView>
      {items.length > 1 ? (
        <View style={s.dots}>
          {items.map((_, k) => (
            <View key={k} style={[s.dot, k === i && { width: 18, backgroundColor: C.k }]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export default function Home({ navigation }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const W = Math.min(width, 760);
  const app = useApp();
  const { lang, place, savePlace, isSaved, toggleSaved } = app;
  const cats = useCategories();
  const [banners, setBanners] = useState(null);
  const [featured, setFeatured] = useState(null);
  const [items, setItems] = useState(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [more, setMore] = useState(false);
  const [err, setErr] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [locating, setLocating] = useState(false);

  const cols = W >= 600 ? 3 : 2;
  const cardW = Math.floor((W - 36 - (cols - 1) * 12) / cols);

  const load = useCallback(async () => {
    setErr('');
    try {
      const [b, f, n] = await Promise.all([
        get('/banners').catch(() => null),
        get('/listings', { feat: 1, per_page: 10, sort: 'new' }).catch(() => null),
        get('/listings', { per_page: 12, sort: 'new', loc: place ? place.id : '' }),
      ]);
      setBanners(b);
      setFeatured(f ? f.items : []);
      setItems(n.items);
      setPage(1);
      setPages(n.pages || 1);
    } catch (e) {
      setErr(e.message);
      setItems((x) => x || []);
    }
  }, [place, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    app.loadConfig(true);
    await load();
    setRefreshing(false);
  };

  const loadMore = async () => {
    if (more || page >= pages || !items) return;
    setMore(true);
    try {
      const n = await get('/listings', { per_page: 12, sort: 'new', page: page + 1, loc: place ? place.id : '' });
      setItems((x) => x.concat(n.items.filter((a) => !x.some((b) => b.id === a.id))));
      setPage(page + 1);
      setPages(n.pages || 1);
    } catch (e) {
      // Not needed: carry on quietly.
    }
    setMore(false);
  };

  const nearMe = async () => {
    if (place) {
      savePlace(null);
      return;
    }
    setLocating(true);
    const r = await locate(true);
    setLocating(false);
    if (r.status === 'on') savePlace(r.place);
    else if (r.status === 'denied') toast(t('Location is turned off for this app. You can allow it later in your phone settings.'));
    else if (r.status === 'out') toast(t('You seem to be outside Nepal, so we will show ads from all over Nepal.'));
    else toast(t('Something went wrong. Please try again.'));
  };

  const placeName = useMemo(() => {
    if (!place) return '';
    const l = cats.locById && cats.locById[place.id];
    return l ? l.name : place.slug;
  }, [place, cats.locById]);

  const save = async (id) => {
    const on = await toggleSaved(id);
    toast(on ? t('Saved to your favourites') : t('Removed from saved'));
  };
  const open = (ad) => navigation.navigate('Ad', { id: ad.id, card: ad });

  const tops = (cats.list || []).filter((c) => !c.parent);

  const header = (
    <View>
      <View style={[s.top, { paddingTop: insets.top + 8 }]}>
        <T w="b" size={24} style={{ flex: 1, letterSpacing: -0.6 }}>
          SajiloWay
        </T>
        <IconButton name="heart" onPress={() => navigation.navigate('Saved')} label={t('Saved ads')} />
        <Pressable onPress={() => app.changeLang(lang === 'ne' ? 'en' : 'ne')} style={s.lang} accessibilityRole="button" accessibilityLabel={t('Language')}>
          <T w="s" size={13}>{lang === 'ne' ? 'EN' : 'नेपाली'}</T>
        </Pressable>
      </View>
      <Announcement />
      <Pressable onPress={() => goTab('search', { focus: Date.now() })} style={s.search} accessibilityRole="search">
        <Icon name="search" size={20} color={C.g} />
        <T size={15} color={C.g2} lines={1} style={{ flex: 1 }}>
          {t('Search cars, homes, phones…')}
        </T>
      </Pressable>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, gap: 8, paddingTop: 12 }}>
        <Chip icon="locate" label={place ? placeName : locating ? t('Loading…') : t('Near me')} on={!!place} onPress={nearMe} onClear />
        {tops.slice(0, 6).map((c) => (
          <Chip key={c.id} label={c.name} onPress={() => goTab('search', { cat: c.id, key: Date.now() })} />
        ))}
      </ScrollView>

      <Section title={t('Browse categories')} action={t('See all')} onAction={() => navigation.navigate('Categories')}>
        {tops.length ? (
          <View style={s.cats}>
            {tops.slice(0, 8).map((c) => (
              <Pressable key={c.id} style={({ pressed }) => [s.cat, { width: (W - 36 - 30) / 4 }, pressed && { opacity: 0.7 }]} onPress={() => goTab('search', { cat: c.id, key: Date.now() })} accessibilityRole="button">
                <View style={s.catIc}>
                  <Icon name={c.icon || 'grid'} size={26} />
                </View>
                <T w="m" size={12} center lines={2} style={{ marginTop: 6 }}>
                  {c.name}
                </T>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={s.cats}>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
              <View key={k} style={[s.cat, { width: (W - 36 - 30) / 4 }]}>
                <Skel w={60} h={60} r={18} />
                <Skel w={50} h={10} style={{ marginTop: 8 }} />
              </View>
            ))}
          </View>
        )}
      </Section>

      {banners && banners.placements ? <Slides placement={banners.placements.home_slides} width={W} style={{ marginTop: 26 }} /> : null}

      {featured === null || featured.length ? (
        <Section title={t('Featured ads')} action={t('See all')} onAction={() => goTab('search', { feat: 1, key: Date.now() })}>
          <FlatList
            horizontal
            data={featured || [1, 2, 3]}
            keyExtractor={(x, k) => String(x.id || k)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 18, gap: 12 }}
            renderItem={({ item }) =>
              featured ? <AdCard ad={item} width={Math.min(190, cardW)} onPress={() => open(item)} saved={isSaved(item.id)} onSave={() => save(item.id)} /> : <CardSkel width={Math.min(190, cardW)} />
            }
          />
        </Section>
      ) : null}

      <Section title={place ? t('Newest ads') + ' · ' + placeName : t('Newest ads')} action={t('See all')} onAction={() => goTab('search', { loc: place ? place.id : '', key: Date.now() })} style={{ marginBottom: 0 }} />
    </View>
  );

  const rows = useMemo(() => {
    if (!items) return [0, 1, 2].map((k) => ({ k: 'sk' + k, skel: true }));
    const r = [];
    for (let i = 0; i < items.length; i += cols) r.push({ k: 'r' + i, ads: items.slice(i, i + cols) });
    return r;
  }, [items, cols]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.k}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingBottom: 110, width: W, alignSelf: 'center' }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.k} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        renderItem={({ item: r }) => (
          <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 18, marginBottom: 12 }}>
            {r.skel
              ? Array.from({ length: cols }).map((_, k) => <CardSkel key={k} width={cardW} />)
              : r.ads.map((ad) => <AdCard key={ad.id} ad={ad} width={cardW} onPress={() => open(ad)} saved={isSaved(ad.id)} onSave={() => save(ad.id)} />)}
          </View>
        )}
        ListEmptyComponent={null}
        ListFooterComponent={
          err && items && !items.length ? (
            <Empty icon="globe" title={err} button={t('Try again')} onPress={load} />
          ) : items && !items.length ? (
            <Empty title={t('No ads found')} text={t('Try changing your search or clearing some filters.')} />
          ) : more ? (
            <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 18 }}>
              {Array.from({ length: cols }).map((_, k) => <CardSkel key={k} width={cardW} />)}
            </View>
          ) : null
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingBottom: 10 },
  lang: { height: 42, paddingHorizontal: 14, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  ann: { marginHorizontal: 18, marginBottom: 10, borderRadius: R.pill, paddingVertical: 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  search: { marginHorizontal: 18, height: 54, borderRadius: R.pill, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line2, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 10 },
  cats: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 18, gap: 10, rowGap: 16 },
  cat: { alignItems: 'center' },
  catIc: { width: 62, height: 62, borderRadius: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.line2 },
});
