// Home: glass header · banner slides · search (rolling words) · live listings · the website's categories ·
// New on SajiloWay (3×2) · Popular places · Seller of the Week · pull down to refresh.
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
import { follow, openWeb } from '../links';
import { locate } from '../device';
import { useCategories } from '../data';
import { AdCard, AdPhoto, BannerCard, Button, Chip, Glass, Icon, IconButton, LOGO, Section, Skel, T, toast, useBottomGap } from '../ui';
import TopBar, { useTopGap } from '../ui/TopBar';
import CategoryTiles from '../ui/CategoryTiles';
import { NotifSheet } from '../ui/forms';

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

/* ------------------------------------------------------------------ live listings (like the reference) */
// A big card in the middle; the cards before and after peek out on both sides, slightly turned (3D). Swipe them.
function LiveStack({ ads, loading, width, onOpen }) {
  const n = ads.length;
  const cw = Math.min(width * 0.74, 330);
  const ch = cw * 1.2;
  const pos = useRef(new Animated.Value(0)).current;
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);
  const dragging = useRef(false);
  const goTo = useCallback(
    (v) => {
      idxRef.current = v;
      setIdx(v);
      Animated.spring(pos, { toValue: v, useNativeDriver: ND, speed: 13, bounciness: 3 }).start();
    },
    [pos]
  );
  useEffect(() => {
    idxRef.current = 0;
    setIdx(0);
    pos.setValue(0);
  }, [ads]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (n < 2) return;
    const id = setInterval(() => !dragging.current && goTo(idxRef.current + 1), 5000);
    return () => clearInterval(id);
  }, [n, goTo]);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (e, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => (dragging.current = true),
        onPanResponderMove: (e, g) => pos.setValue(idxRef.current - g.dx / cw),
        onPanResponderRelease: (e, g) => {
          dragging.current = false;
          goTo(idxRef.current + (g.dx < -40 || g.vx < -0.4 ? 1 : g.dx > 40 || g.vx > 0.4 ? -1 : 0));
        },
        onPanResponderTerminate: () => {
          dragging.current = false;
          goTo(idxRef.current);
        },
      }),
    [goTo, cw, pos]
  );
  if (!n && loading) return <View style={{ height: ch + 20, alignItems: 'center' }}><Skel w={cw} h={ch} r={30} /></View>;
  if (!n) return <View style={{ marginHorizontal: 18, padding: 22, borderRadius: 22, borderWidth: 1, borderColor: C.line, backgroundColor: C.card }}><T size={14} color={C.g} center>{t('No ads found')}</T></View>;
  const peek = (width - cw) / 2 - 8; // how far the side cards stick out
  const vs = [idx - 1, idx, idx + 1, idx + 2, idx - 2];
  return (
    <View style={{ height: ch + 20, alignItems: 'center', justifyContent: 'center' }} {...pan.panHandlers}>
      {vs
        .slice()
        .sort((a, b) => Math.abs(b - idx) - Math.abs(a - idx))
        .map((v) => {
          const ad = ads[((v % n) + n) % n];
          const r = [v - 2, v - 1, v, v + 1, v + 2];
          const tx = pos.interpolate({ inputRange: r, outputRange: [peek * 2, peek + 22, 0, -(peek + 22), -peek * 2], extrapolate: 'clamp' });
          const sc = pos.interpolate({ inputRange: r, outputRange: [0.82, 0.9, 1, 0.9, 0.82], extrapolate: 'clamp' });
          const ry = pos.interpolate({ inputRange: r, outputRange: ['-30deg', '-22deg', '0deg', '22deg', '30deg'], extrapolate: 'clamp' });
          const op = pos.interpolate({ inputRange: r, outputRange: [0, 0.95, 1, 0.95, 0], extrapolate: 'clamp' });
          const front = v === idx;
          return (
            <Animated.View key={v} style={[s0.live, { width: cw, height: ch, opacity: op, transform: [{ perspective: 900 }, { translateX: tx }, { rotateY: ry }, { scale: sc }] }, shadow()]}>
              <Pressable disabled={!front} onPress={() => onOpen(ad)} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={ad.t}>
                <AdPhoto uri={ad.img} rk={'live' + ad.id} style={StyleSheet.absoluteFill} />
                <LinearGradient colors={['rgba(0,0,0,.68)', 'rgba(0,0,0,.3)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.72)']} locations={[0, 0.3, 0.5, 1]} style={StyleSheet.absoluteFill} />
                <View style={{ alignItems: 'center', paddingTop: 18, paddingHorizontal: 18 }}>
                  <Glass style={s0.place} intensity={30}>
                    <Icon name="pin" size={13} color="#141414" />
                    <T w="s" size={12.5} color="#141414" lines={1}>{ad.l || 'Nepal'}</T>
                  </Glass>
                  <T w="b" size={22} color="#fff" center lines={2} style={[s0.liveTitle, { letterSpacing: getLang() === 'ne' ? 0 : -0.5 }]}>{ad.t}</T>
                </View>
                <View style={s0.liveFoot}>
                  <View style={{ flex: 1 }}>
                    <T w="b" size={20} color="#fff" lines={1}>{ad.pf || ad.p}</T>
                    <T size={12.5} color="rgba(255,255,255,.85)" lines={1}>{[ad.pu ? ad.pu.replace(/^\/\s*/, '') : '', ad.cn, ad.w].filter(Boolean).join(' · ')}</T>
                  </View>
                  <View style={s0.explore}><T w="s" size={14} color="#141414">{t('View')}</T></View>
                </View>
              </Pressable>
            </Animated.View>
          );
        })}
    </View>
  );
}

/* ------------------------------------------------------------------ popular places (cities, no ads) */
const PLACE_TONES = [
  ['#ffdd00', '#ff9f1c'],
  ['#2b2b28', '#0a0a0a'],
  ['#fff1a8', '#ffd84d'],
  ['#3b3a35', '#191917'],
  ['#ffe58a', '#f5b700'],
  ['#4a4945', '#22221f'],
];
function PlaceCard({ place, region, index, width, onPress }) {
  const tone = PLACE_TONES[index % PLACE_TONES.length];
  const dark = index % 2 === 1;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ width, aspectRatio: 0.78, borderRadius: 26, overflow: 'hidden' }, pressed && { transform: [{ scale: 0.98 }] }]} accessibilityRole="button" accessibilityLabel={place.name}>
      {place.img ? <Image source={{ uri: place.img }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <LinearGradient colors={tone} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
      {!place.img ? (
        <View style={s0.placeArt} pointerEvents="none">
          <Icon name="pin" size={width * 0.62} color={dark ? 'rgba(255,221,0,.16)' : 'rgba(20,20,20,.08)'} width={1.2} />
        </View>
      ) : null}
      <Glass style={s0.placeFoot} intensity={40}>
        <View style={{ flex: 1 }}>
          <T w="b" size={15} color="#141414" lines={1}>{place.name}</T>
          {region ? <T size={11.5} color="rgba(20,20,20,.7)" lines={1}>{region}</T> : null}
        </View>
        <View style={s0.placeGo}>
          <Icon name="arrow" size={15} color="#141414" width={2} />
        </View>
      </Glass>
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
  const [seller, setSeller] = useState(null);
  const [liveCat, setLiveCat] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [locating, setLocating] = useState(false);

  // Shown at once from the phone's memory, refreshed quietly (one request shared by every screen).
  const B = useData('/banners', null, { ttl: 5 * 60 * 1000 });
  const N = useData('/listings', { per_page: 14, sort: 'new' }, { ttl: 60 * 1000 });
  const FE = useData('/listings', { feat: 1, per_page: 1 }, { ttl: 5 * 60 * 1000 });
  const banners = B.data || null;
  const latest = N.data ? N.data.items || [] : N.error ? [] : null;
  const err = N.error && !N.data ? N.error : '';

  // Cities for "Popular places" (the website's popular cities when it sends them).
  const cities = useMemo(() => {
    const home = config && config.home;
    if (home && Array.isArray(home.cities) && home.cities.length) return home.cities;
    return (cats.locs || []).filter((l) => l.type === 'city').slice(0, 10);
  }, [cats.locs, config]);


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

  const load = () => Promise.all([B.reload(true), N.reload(true), FE.reload(true)]);

  const onRefresh = async () => {
    setRefreshing(true);
    app.loadConfig(true);
    await load();
    setRefreshing(false);
  };

  const nearMe = async () => {
    if (place) return goTab('listings', { loc: place.id, key: Date.now() });
    setLocating(true);
    const r = await locate(true);
    setLocating(false);
    if (r.status === 'on') {
      savePlace(r.place);
      goTab('listings', { loc: r.place.id, key: Date.now() });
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
  // The website's "Show on homepage" categories (sent by the website since 1.9.58); otherwise the first main categories.
  const siteCats = config && config.home && Array.isArray(config.home.cats) ? config.home.cats : [];
  const homeCats = siteCats.length ? siteCats : tops.some((c) => c.home) ? tops.filter((c) => c.home) : tops;
  const video = config && config.home && config.home.video && config.home.video.url ? config.home.video : null;
  const LC = useData('/listings', { cat: liveCat, per_page: 8, sort: 'new' }, { ttl: 60 * 1000, skip: !liveCat });
  const liveAds = liveCat ? (LC.data ? LC.data.items || [] : []) : latest ? latest.slice(0, 8) : [];
  const liveLoading = liveCat ? LC.loading : latest === null;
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

        <Section title={t('Live listings')} live action={t('See all')} onAction={() => goTab('listings', { cat: liveCat || '', key: Date.now() })}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, gap: 8, paddingBottom: 14 }}>
            <Chip label={t('All')} on={!liveCat} kind="soft" onPress={() => setLiveCat(0)} />
            {tops.slice(0, 8).map((c) => (
              <Chip key={c.id} label={c.name} on={liveCat === c.id} kind="soft" onPress={() => setLiveCat(c.id)} />
            ))}
          </ScrollView>
          <LiveStack ads={liveAds} loading={liveLoading} width={W} onOpen={open} />
        </Section>

        <Section title={t('Explore SajiloWay')} sub={t("Find what you're looking for.")} action={t('See all')} onAction={() => navigation.navigate('Categories')}>
          <View style={{ paddingHorizontal: 18 }}>
            {homeCats.length ? (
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

        <Section title={t('Popular places')} sub={t('Find ads where you are.')} action={t('See all')} onAction={() => goTab('listings', { key: Date.now() })}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, gap: 12 }}>
            {place ? (
              <PlaceCard place={{ name: placeName }} region={t('Near me')} index={0} width={Math.min(168, W * 0.42)} onPress={() => goTab('listings', { loc: place.id, key: Date.now() })} />
            ) : (
              <Pressable onPress={nearMe} style={[s0.nearCard, { width: Math.min(168, W * 0.42), borderColor: C.line2, backgroundColor: C.card }]} accessibilityRole="button">
                <View style={[s0.nearIc, { backgroundColor: C.y }]}><Icon name="locate" size={26} color="#141414" /></View>
                <T w="b" size={15} center style={{ marginTop: 12 }}>{locating ? t('Loading…') : t('Near me')}</T>
                <T size={12} color={C.g} center style={{ marginTop: 2 }}>{t('Ads around you')}</T>
              </Pressable>
            )}
            {cities.map((c, k) => (
              <PlaceCard key={c.id} place={c} region={c.region || (cats.locById && cats.locById[c.parent] ? cats.locById[c.parent].name : '')} index={k + 1} width={Math.min(168, W * 0.42)} onPress={() => goTab('listings', { loc: c.id, key: Date.now() })} />
            ))}
          </ScrollView>
        </Section>

        {video ? (
          <View style={{ paddingHorizontal: 18, marginTop: 26 }}>
            <Pressable onPress={() => openWeb(video.url)} style={({ pressed }) => [s0.video, shadow(), pressed && { transform: [{ scale: 0.985 }] }]} accessibilityRole="button" accessibilityLabel={t('How SajiloWay works')}>
              <View style={s0.videoRing} />
              <View style={s0.videoPlay}>
                <Icon name="play" size={22} color="#141414" />
              </View>
              <View style={{ flex: 1 }}>
                <T w="b" size={17} color="#fff">{t('How SajiloWay works')}</T>
                <T size={13} color="rgba(255,255,255,.72)" style={{ marginTop: 2 }}>{t('Watch a short video on buying and selling.')}</T>
              </View>
            </Pressable>
          </View>
        ) : null}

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
        <IconButton name="bell" bg="soft" onPress={() => setNotifOpen(true)} label={t('Notifications')} />
        <IconButton name="search" bg="soft" onPress={() => navigation.navigate('Search')} label={t('Search')} />
      </TopBar>
      <NotifSheet open={notifOpen} onClose={() => setNotifOpen(false)} />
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
  live: { position: 'absolute', borderRadius: 32, overflow: 'hidden', backgroundColor: '#222' },
  liveTitle: { marginTop: 8, textShadowColor: 'rgba(0,0,0,.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 },
  video: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 26, backgroundColor: '#141414', overflow: 'hidden' },
  videoRing: { position: 'absolute', right: -40, top: -50, width: 170, height: 170, borderRadius: 85, borderWidth: 26, borderColor: 'rgba(255,221,0,.12)' },
  videoPlay: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#ffdd00', alignItems: 'center', justifyContent: 'center' },
  placeArt: { position: 'absolute', right: -24, top: -10 },
  placeFoot: { position: 'absolute', left: 8, right: 8, bottom: 8, borderRadius: 20, flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 6, paddingVertical: 8, gap: 8 },
  placeGo: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.7)', alignItems: 'center', justifyContent: 'center' },
  nearCard: { aspectRatio: 0.78, borderRadius: 26, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', padding: 12 },
  nearIc: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, height: 28, borderRadius: 14 },
  liveFoot: { position: 'absolute', left: 16, right: 16, bottom: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  explore: { height: 44, paddingHorizontal: 22, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  heart: { position: 'absolute', top: 10, right: 10, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  cardGo: { position: 'absolute', right: 10, bottom: 10, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  none: { marginHorizontal: 18, borderRadius: 22, borderWidth: 1, padding: 22 },
  sow: { marginHorizontal: 18, borderRadius: 26, borderWidth: 1, padding: 16 },
  av: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pchip: { height: 28, borderRadius: 14, paddingHorizontal: 11, justifyContent: 'center' },
});
