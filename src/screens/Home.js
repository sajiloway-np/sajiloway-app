// Home: glass header · banner slides · search (rolling words) · live listings · the website's categories ·
// New on SajiloWay (3×2) · Find ads where you are · Seller of the Week · pull down to refresh.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, FlatList, PanResponder, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { C, shadow } from '../theme';
import { getLang, t } from '../i18n';
import { get } from '../api';
import { useData, fetchShared } from '../cache';
import { useApp } from '../state';
import { goTab } from '../nav';
import { useNavigation } from '../navigator';
import { follow } from '../links';
import { locate } from '../device';
import { useCategories } from '../data';
import { AdCard, AdPhoto, BannerCard, Button, Chip, Glass, Icon, IconButton, LOGO, Section, Skel, T, toast, useBottomGap } from '../ui';
import TopBar, { useTopGap } from '../ui/TopBar';
import CategoryTiles from '../ui/CategoryTiles';

const ND = Platform.OS !== 'web';

/* ------------------------------------------------------------------ announcement */
export function Announcement() {
  const { config } = useApp();
  const nav = useNavigation();
  const a = config && config.announcement;
  if (!a || !a.text) return null;
  const pal = { yellow: [C.y, '#141414'], dark: [C.dk, '#fff'], red: [C.red, '#fff'], green: [C.green, '#fff'], blue: [C.blue, '#fff'], light: [C.card, C.k] }[a.color] || [C.y, '#141414'];
  return (
    <Pressable onPress={a.link ? () => follow(nav, a.link, a.app) : undefined} style={[s0.ann, { backgroundColor: pal[0] }]} accessibilityRole={a.link ? 'link' : 'text'}>
      <T w="s" size={13.5} color={pal[1]} center style={{ flex: 1 }}>{a.text}</T>
      {a.link ? <Icon name="arrow" size={15} color={pal[1]} width={2} /> : null}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ banner slides (website: 16:9 in a white card) */
export function Slides({ placement, width }) {
  const nav = useNavigation();
  const items = (placement && placement.items) || [];
  const [i, setI] = useState(0);
  const ref = useRef(null);
  const touching = useRef(false);
  const inner = width - 36 - 16;
  useEffect(() => {
    if (items.length < 2) return;
    const ms = Math.max(3, (placement && placement.interval) || 7) * 1000;
    const id = setInterval(() => {
      if (touching.current) return;
      setI((x) => {
        const n = (x + 1) % items.length;
        try {
          ref.current && ref.current.scrollTo({ x: n * (inner + 8), animated: true });
        } catch (e) {
          // Not needed: carry on quietly.
        }
        return n;
      });
    }, ms);
    return () => clearInterval(id);
  }, [items.length, inner, placement]);
  if (!items.length) return null;
  return (
    <View style={[s0.banWrap, { backgroundColor: C.card }, shadow()]}>
      <ScrollView
        ref={ref}
        horizontal
        decelerationRate="fast"
        snapToInterval={inner + 8}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
        onScrollBeginDrag={() => (touching.current = true)}
        onScrollEndDrag={() => (touching.current = false)}
        onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / (inner + 8)))}
        style={{ borderRadius: 20 }}
      >
        {items.map((it, k) => (
          <BannerCard key={k} item={it} style={{ width: inner }} onPress={() => follow(nav, it.link, it.app)} />
        ))}
      </ScrollView>
      {items.length > 1 ? (
        <View style={s0.bdots}>
          {items.map((_, k) => (
            <View key={k} style={[s0.bdot, { backgroundColor: k === i ? C.k : C.line2 }, k === i && { width: 36 }]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ search bar with rolling words */
const ROLL = ['Search cars, homes, phones…', 'Find a flat in Kathmandu…', 'Search scooters and bikes…', 'Search jobs near you…', 'Find furniture and more…'];
function RollingSearch({ onPress }) {
  const [i, setI] = useState(0);
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const id = setInterval(() => {
      Animated.timing(a, { toValue: 1, duration: 420, useNativeDriver: ND }).start(() => {
        setI((x) => (x + 1) % ROLL.length);
        a.setValue(0);
      });
    }, 2800);
    return () => clearInterval(id);
  }, [a]);
  const cur = t(ROLL[i]);
  const next = t(ROLL[(i + 1) % ROLL.length]);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s0.search, { backgroundColor: C.card, borderColor: C.line }, shadow(), pressed && { opacity: 0.9 }]} accessibilityRole="search" accessibilityLabel={t('Search')}>
      <Icon name="search" size={19} color={C.g2} />
      <View style={{ flex: 1, height: 24, overflow: 'hidden' }}>
        <Animated.View style={{ transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -24] }) }] }}>
          <T size={15} color={C.g2} lines={1} style={{ height: 24, lineHeight: 24 }}>{cur}</T>
          <T size={15} color={C.g2} lines={1} style={{ height: 24, lineHeight: 24 }}>{next}</T>
        </Animated.View>
      </View>
      <View style={[s0.sbtn, { backgroundColor: C.y }]}>
        <Icon name="search" size={20} color={C.yInk} width={2.1} />
      </View>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ live listings: stacked cards you swipe */
function LiveStack({ ads, loading, width, onOpen }) {
  const n = ads.length;
  const cw = Math.min(width * 0.74, 330);
  const ch = cw * 1.22;
  const off = cw * 0.3;
  const pos = useRef(new Animated.Value(0)).current;
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);
  const dragging = useRef(false);
  const goTo = useCallback(
    (v) => {
      idxRef.current = v;
      setIdx(v);
      Animated.spring(pos, { toValue: v, useNativeDriver: ND, speed: 14, bounciness: 4 }).start();
    },
    [pos]
  );
  useEffect(() => {
    if (n < 2) return;
    const id = setInterval(() => !dragging.current && goTo(idxRef.current + 1), 4500);
    return () => clearInterval(id);
  }, [n, goTo]);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (e, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => (dragging.current = true),
        onPanResponderMove: (e, g) => pos.setValue(idxRef.current - g.dx / (off * 2)),
        onPanResponderRelease: (e, g) => {
          dragging.current = false;
          goTo(idxRef.current + (g.dx < -40 || g.vx < -0.4 ? 1 : g.dx > 40 || g.vx > 0.4 ? -1 : 0));
        },
        onPanResponderTerminate: () => {
          dragging.current = false;
          goTo(idxRef.current);
        },
      }),
    [goTo, off, pos]
  );
  if (!n && loading) return <View style={{ height: ch, alignItems: 'center' }}><Skel w={cw} h={ch} r={28} /></View>;
  if (!n) return <View style={{ marginHorizontal: 18, padding: 22, borderRadius: 22, borderWidth: 1, borderColor: C.line, backgroundColor: C.card }}><T size={14} color={C.g} center>{t('No ads found')}</T></View>;
  const vs = [idx - 2, idx - 1, idx, idx + 1, idx + 2];
  return (
    <View style={{ height: ch + 8, alignItems: 'center' }} {...pan.panHandlers}>
      {vs
        .slice()
        .sort((a, b) => Math.abs(b - idx) - Math.abs(a - idx))
        .map((v) => {
          const ad = ads[((v % n) + n) % n];
          const tx = pos.interpolate({ inputRange: [v - 2, v - 1, v, v + 1, v + 2], outputRange: [off * 2, off, 0, -off, -off * 2], extrapolate: 'clamp' });
          const sc = pos.interpolate({ inputRange: [v - 2, v - 1, v, v + 1, v + 2], outputRange: [0.78, 0.88, 1, 0.88, 0.78], extrapolate: 'clamp' });
          const op = pos.interpolate({ inputRange: [v - 2, v - 1.4, v, v + 1.4, v + 2], outputRange: [0, 1, 1, 1, 0], extrapolate: 'clamp' });
          const front = v === idx;
          return (
            <Animated.View key={v} style={[s0.live, { width: cw, height: ch, opacity: op, transform: [{ translateX: tx }, { scale: sc }] }, shadow()]}>
              <Pressable disabled={!front} onPress={() => onOpen(ad)} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={ad.t}>
                <AdPhoto uri={ad.img} rk={'live' + ad.id} style={StyleSheet.absoluteFill} />
                <LinearGradient colors={['rgba(0,0,0,.55)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.72)']} locations={[0, 0.34, 0.55, 1]} style={StyleSheet.absoluteFill} />
                <View style={{ alignItems: 'center', paddingTop: 16, paddingHorizontal: 16 }}>
                  <Glass style={s0.place} intensity={40}>
                    <Icon name="pin" size={13} color={C.k} />
                    <T w="s" size={12} lines={1}>{ad.l || 'Nepal'}</T>
                  </Glass>
                  <T w="b" size={20} color="#fff" center lines={2} style={{ marginTop: 10, letterSpacing: getLang() === 'ne' ? 0 : -0.4 }}>{ad.t}</T>
                </View>
                <View style={s0.liveFoot}>
                  <View style={{ flex: 1 }}>
                    <T w="b" size={18} color="#fff" lines={1}>{(ad.pf || ad.p) + (ad.pu ? ' ' + ad.pu : '')}</T>
                    <T size={12} color="rgba(255,255,255,.8)" lines={1}>{[ad.cn, ad.w].filter(Boolean).join(' · ')}</T>
                  </View>
                  <View style={s0.explore}><T w="s" size={13} color="#141414">{t('View')}</T></View>
                </View>
              </Pressable>
            </Animated.View>
          );
        })}
    </View>
  );
}

/* ------------------------------------------------------------------ "find ads where you are" slider cards */
function PlaceCard({ ad, width, onPress, saved, onSave }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ width, aspectRatio: 0.8, borderRadius: 24, overflow: 'hidden', backgroundColor: C.soft }, pressed && { opacity: 0.92 }]} accessibilityRole="button" accessibilityLabel={ad.t}>
      <AdPhoto uri={ad.img} rk={'pl' + ad.id} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,.7)']} locations={[0.45, 1]} style={StyleSheet.absoluteFill} />
      <Pressable onPress={onSave} hitSlop={8} style={[s0.heart, { backgroundColor: '#fff' }]} accessibilityRole="button" accessibilityLabel={t('Save')}>
        <Icon name="heart" size={16} color={saved ? '#e5484d' : '#141414'} fill={saved} width={1.9} />
      </Pressable>
      <View style={{ position: 'absolute', left: 12, right: 54, bottom: 12 }}>
        <T w="b" size={15} color="#fff" lines={1}>{ad.pf || ad.p}</T>
        <T size={11.5} color="rgba(255,255,255,.85)" lines={1}>{ad.t}</T>
      </View>
      <View style={[s0.cardGo, { backgroundColor: '#141414' }]}>
        <Icon name="arrow" size={16} color="#fff" width={2} />
      </View>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ the page */
export default function Home({ navigation }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width, 760);
  const inner = W - 36;
  const app = useApp();
  const { lang, place, savePlace, isSaved, toggleSaved, me, config } = app;
  const cats = useCategories();
  const top = useTopGap(8);
  const bottom = useBottomGap(10);
  const [where, setWhere] = useState(place ? 'near' : '');
  const [seller, setSeller] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [locating, setLocating] = useState(false);

  // Shown at once from the phone's memory, refreshed quietly (one request shared by every screen).
  const B = useData('/banners', null, { ttl: 5 * 60 * 1000 });
  const N = useData('/listings', { per_page: 14, sort: 'new' }, { ttl: 60 * 1000 });
  const FE = useData('/listings', { feat: 1, per_page: 1 }, { ttl: 5 * 60 * 1000 });
  const banners = B.data || null;
  const latest = N.data ? N.data.items || [] : N.error ? [] : null;
  const err = N.error && !N.data ? N.error : '';

  // Cities for "Find ads where you are" (the website's popular cities when it sends them).
  const cities = useMemo(() => {
    const home = config && config.home;
    if (home && Array.isArray(home.cities) && home.cities.length) return home.cities;
    return (cats.locs || []).filter((l) => l.type === 'city').slice(0, 6);
  }, [cats.locs, config]);

  useEffect(() => {
    if (!where && cities.length) setWhere(String(cities[0].id));
  }, [cities]); // eslint-disable-line react-hooks/exhaustive-deps

  const whereLoc = where === 'near' ? (place ? place.id : '') : where;
  const WH = useData('/listings', { loc: whereLoc, per_page: 10, sort: 'new' }, { ttl: 2 * 60 * 1000, skip: !where });
  const whereAds = WH.data ? WH.data.items || [] : WH.error ? [] : null;

  // Seller of the Week – from the website when it sends one, otherwise the seller of the newest featured ad.
  useEffect(() => {
    const home = config && config.home;
    if (home && home.seller) return setSeller(home.seller);
    const first = (FE.data && FE.data.items && FE.data.items[0]) || (latest || [])[0];
    if (!first) return;
    let gone = false;
    (async () => {
      const it = await fetchShared('/items/' + first.id).catch(() => null);
      const sel = it && it.seller;
      if (!sel || !sel.id || gone) return;
      const ads = await fetchShared('/listings', { advertiser: sel.id, per_page: 3, sort: 'new' }).catch(() => null);
      if (!gone) setSeller({ ...sel, items: (ads && ads.items) || [] });
    })();
    return () => {
      gone = true;
    };
  }, [FE.data, N.data, config]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = () => Promise.all([B.reload(true), N.reload(true), FE.reload(true), where ? WH.reload(true) : null]);

  const onRefresh = async () => {
    setRefreshing(true);
    app.loadConfig(true);
    await load();
    setRefreshing(false);
  };

  const nearMe = async () => {
    if (place) return setWhere('near');
    setLocating(true);
    const r = await locate(true);
    setLocating(false);
    if (r.status === 'on') {
      savePlace(r.place);
      setWhere('near');
    } else if (r.status === 'denied') toast(t('Location is turned off for this app. You can allow it later in your phone settings.'));
    else if (r.status === 'out') toast(t('You seem to be outside Nepal, so we will show ads from all over Nepal.'));
    else toast(t('Something went wrong. Please try again.'));
  };

  const save = async (id) => {
    const on = await toggleSaved(id);
    toast(on ? t('Saved to your favourites') : t('Removed from saved'));
  };
  const open = (ad) => navigation.navigate('Ad', { id: ad.id, card: ad });

  const tops = (cats.list || []).filter((c) => !+c.parent);
  const homeCats = tops.some((c) => c.home) ? tops.filter((c) => c.home) : tops;
  const live = latest ? latest.slice(0, 8) : [];
  const fresh = latest ? (latest.length >= 14 ? latest.slice(8, 14) : latest.slice(0, 6)) : null;
  const miniW = Math.floor((inner - 20) / 3);
  const name = me && me.me && me.me.name ? me.me.name.split(' ')[0] : '';
  const placeName = place && cats.locById && cats.locById[place.id] ? cats.locById[place.id].name : t('Near me');

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: top, paddingBottom: bottom, width: W, alignSelf: 'center' }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.k} progressViewOffset={top} />}
      >
        <Announcement />
        {banners && banners.placements ? <Slides placement={banners.placements.home_slides} width={W} /> : B.loading ? <View style={{ marginHorizontal: 18 }}><Skel h={(inner - 16) * 0.5625 + 16} r={28} /></View> : null}

        <RollingSearch onPress={() => goTab('listings', { focus: Date.now() })} />

        <Section title={t('Live listings')} live action={t('See all')} onAction={() => goTab('listings', { key: Date.now() })}>
          <LiveStack ads={live} loading={latest === null} width={W} onOpen={open} />
        </Section>

        <Section title={t('Explore SajiloWay')} sub={t("Find what you're looking for.")} action={t('See all')} onAction={() => navigation.navigate('Categories')}>
          <View style={{ paddingHorizontal: 18 }}>
            {tops.length ? (
              <CategoryTiles cats={homeCats} width={inner} onCat={(c) => goTab('listings', { cat: c.id, key: Date.now() })} onAll={() => navigation.navigate('Categories')} />
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {[0, 1, 2, 3].map((k) => <Skel key={k} w={(inner - 10) / 2} h={170} r={24} />)}
              </View>
            )}
          </View>
        </Section>

        <Section title={t('New on SajiloWay')} sub={t('Fresh ads from sellers around Nepal.')} action={t('See all')} onAction={() => goTab('listings', { key: Date.now() })}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 18, rowGap: 16 }}>
            {fresh && !fresh.length ? <T size={14} color={C.g}>{t('No ads found')}</T> : fresh ? fresh.map((ad) => <AdCard key={ad.id} ad={ad} look="mini" width={miniW} onPress={() => open(ad)} />) : [0, 1, 2, 3, 4, 5].map((k) => <Skel key={k} w={miniW} h={miniW + 34} r={16} />)}
          </View>
        </Section>

        <Section title={t('Find ads where you are')} sub={t('Popular places across Nepal.')}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, gap: 8, paddingBottom: 14 }}>
            <Chip icon="locate" label={locating ? t('Loading…') : placeName} on={where === 'near'} onPress={nearMe} />
            {cities.map((c) => (
              <Chip key={c.id} label={c.name} on={where === String(c.id)} onPress={() => setWhere(String(c.id))} />
            ))}
          </ScrollView>
          {whereAds && !whereAds.length ? (
            <View style={[s0.none, { backgroundColor: C.card, borderColor: C.line }]}>
              <T size={14} color={C.g} center>{t('No ads here yet. Try another place.')}</T>
            </View>
          ) : (
            <FlatList
              horizontal
              data={whereAds || (where ? [1, 2, 3] : [])}
              keyExtractor={(x, k) => String(x.id || k)}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 18, gap: 12 }}
              renderItem={({ item }) => (whereAds ? <PlaceCard ad={item} width={Math.min(190, W * 0.46)} onPress={() => open(item)} saved={isSaved(item.id)} onSave={() => save(item.id)} /> : <Skel w={Math.min(190, W * 0.46)} h={Math.min(190, W * 0.46) / 0.8} r={24} />)}
            />
          )}
          {where ? (
            <Pressable onPress={() => goTab('listings', { loc: where === 'near' ? (place ? place.id : '') : where, key: Date.now() })} style={{ alignSelf: 'center', marginTop: 12 }} hitSlop={8}>
              <T w="s" size={13.5} color={C.g}>{t('See all ads in this place')} ↗</T>
            </Pressable>
          ) : null}
        </Section>

        {seller ? (
          <Section title={t('Seller of the Week')} sub={t('Community spotlight')}>
            <View style={[s0.sow, { backgroundColor: C.card, borderColor: C.line }, shadow()]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={[s0.av, { backgroundColor: C.y }]}>
                  {seller.avatar ? <Image source={{ uri: seller.avatar }} style={{ width: 54, height: 54 }} /> : <T w="b" size={22} color="#141414">{(seller.name || '?').slice(0, 1).toUpperCase()}</T>}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <T w="b" size={17} lines={1} style={{ flexShrink: 1 }}>{seller.name}</T>
                    {seller.verified ? <Icon name="verified" size={18} color={C.blue} /> : null}
                  </View>
                  {seller.since ? <T size={12.5} color={C.g} lines={1}>{t('Selling on SajiloWay since %s', seller.since)}</T> : null}
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
                {seller.verified ? <View style={[s0.pchip, { backgroundColor: C.ySoft }]}><T w="s" size={12}>{t('Verified seller')}</T></View> : null}
                {seller.ads ? <View style={[s0.pchip, { backgroundColor: C.soft }]}><T w="s" size={12}>{t('%s active ads', seller.ads)}</T></View> : null}
                {seller.location ? <View style={[s0.pchip, { backgroundColor: C.soft }]}><T w="s" size={12}>{seller.location}</T></View> : null}
              </View>
              {seller.items && seller.items.length ? (
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  {seller.items.slice(0, 3).map((it) => (
                    <AdCard key={it.id} ad={it} look="mini" width={(inner - 34 - 20) / 3} onPress={() => open(it)} />
                  ))}
                </View>
              ) : null}
              <Button kind="dk" iconRight="arr" title={t('View seller listings')} onPress={() => goTab('listings', { advertiser: seller.id, advName: seller.name, key: Date.now() })} style={{ marginTop: 16 }} />
            </View>
          </Section>
        ) : null}

        {err && latest && !latest.length ? (
          <View style={{ alignItems: 'center', marginTop: 24 }}>
            <T size={14} color={C.g} center>{err}</T>
            <Button small title={t('Try again')} onPress={load} full={false} style={{ marginTop: 10, alignSelf: 'center' }} />
          </View>
        ) : null}
      </ScrollView>

      <TopBar>
        <Image source={LOGO} style={{ width: 40, height: 40 }} contentFit="contain" accessibilityLabel="SajiloWay" />
        <View style={{ flex: 1 }}>
          <T size={12.5} color={C.g} lines={1}>{name ? t('Namaste, %s', name) : t('Namaste')}</T>
          <T w="b" size={18} lines={1} style={{ letterSpacing: -0.3 }}>SajiloWay</T>
        </View>
        <IconButton name="bell" bg="soft" onPress={() => goTab('settings', { open: 'notif', key: Date.now() })} label={t('Notifications')} />
        <IconButton name="search" bg="soft" onPress={() => goTab('listings', { focus: Date.now() })} label={t('Search')} />
      </TopBar>
    </View>
  );
}

const s0 = StyleSheet.create({
  ann: { marginHorizontal: 18, marginBottom: 12, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  banWrap: { marginHorizontal: 18, padding: 8, paddingBottom: 12, borderRadius: 28 },
  bdots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 12 },
  bdot: { width: 24, height: 4, borderRadius: 4 },
  search: { marginHorizontal: 18, marginTop: 16, height: 60, borderRadius: 999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 6, gap: 10 },
  sbtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  live: { position: 'absolute', borderRadius: 30, overflow: 'hidden', backgroundColor: '#222' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, height: 28, borderRadius: 14 },
  liveFoot: { position: 'absolute', left: 16, right: 16, bottom: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  explore: { height: 40, paddingHorizontal: 18, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  heart: { position: 'absolute', top: 10, right: 10, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  cardGo: { position: 'absolute', right: 10, bottom: 10, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  none: { marginHorizontal: 18, borderRadius: 22, borderWidth: 1, padding: 22 },
  sow: { marginHorizontal: 18, borderRadius: 26, borderWidth: 1, padding: 16 },
  av: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pchip: { height: 28, borderRadius: 14, paddingHorizontal: 11, justifyContent: 'center' },
});
