// Home: glass header · banner slides · search (rolling words) · live listings · the website's categories ·
// New on SajiloWay (3×2) · Popular places · Seller of the Week · pull down to refresh.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Pressable from '../ui/Pressable';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { usePullRefresh } from '../ui/usePullRefresh';
import { C, shadow } from '../theme';
import { getLang, t } from '../i18n';
import { useData, fetchShared } from '../cache';
import { useApp } from '../state';
import { goTab } from '../nav';
import { useNavigation, SceneBody } from '../navigator';
import { follow } from '../links';
import { locate } from '../device';
import { useCategories } from '../data';
import { AdCard, AdPhoto, BannerCard, Button, Glass, GoArrow, Icon, Section, Skel, T, toast, useBottomGap } from '../ui';
import TopBar, { TopBtn, TopPill, useTopGap } from '../ui/TopBar';
import CategoryTiles from '../ui/CategoryTiles';
import LiveStack from '../ui/LiveStack';
import { NotifSheet } from '../ui/forms';
import VideoSheet from '../ui/VideoSheet';
import RecentAds from '../ui/RecentAds';

function LiveCategory({ label, selected, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }}
      style={({ pressed }) => [s0.category, { backgroundColor: selected ? C.y : C.ySoft, opacity: pressed ? 0.8 : 1 }]}>
      <T w={selected ? 'b' : 'm'} size={13.5} color={selected ? C.yInk : C.k} lines={1} style={{ maxWidth: 200 }}>{label}</T>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ announcement */
export function Announcement() {
  const { config } = useApp();
  const nav = useNavigation();
  const a = config && config.announcement;
  if (!a || !a.text) return null;
  const pal = { yellow: [C.y, '#141414'], dark: [C.dk, '#fff'], red: [C.red, '#fff'], green: [C.green, '#fff'], blue: [C.blue, '#fff'], light: [C.card, C.k] }[a.color] || [C.y, '#141414'];
  return (
    <Pressable onPress={(a.link || a.app) ? () => follow(nav, a.link, a.app) : undefined} style={[s0.ann, { backgroundColor: pal[0] }]} accessibilityRole={a.link ? 'link' : 'text'}>
      {({ pressed }) => (
        <>
      <T w="s" size={13.5} color={pal[1]} center style={{ flex: 1 }}>{a.text}</T>
      {a.link ? <GoArrow pressed={pressed} size={15} color={pal[1]} /> : null}
        </>
      )}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ banner slides (website: 16:9 in a white card) */
/** @satisfies {Pick<React.CSSProperties, 'scrollSnapType' | 'overscrollBehaviorX'>} */
const webSlides = { scrollSnapType: 'x mandatory', overscrollBehaviorX: 'contain' };
/** @satisfies {Pick<React.CSSProperties, 'scrollSnapAlign' | 'scrollSnapStop'>} */
const webSlide = { scrollSnapAlign: 'start', scrollSnapStop: 'always' };

export function Slides({ placement, width }) {
  const nav = useNavigation();
  const items = (placement && placement.items) || [];
  const [i, setI] = useState(0);
  const ref = useRef(null);
  const pressed = useRef(false);
  const last = useRef(0);
  const index = useRef(0);
  const inner = width - 52;
  const step = inner + 8;
  const count = items.length;
  const move = useCallback((k, animated = true) => {
    if (!count) return;
    index.current = Math.max(0, Math.min(count - 1, k));
    setI(index.current);
    ref.current?.scrollTo({ x: index.current * step, animated });
    last.current = Date.now();
  }, [count, step]);
  useEffect(() => {
    if (count < 2) return;
    move(index.current, false);
    const ms = Math.max(3, Number(placement.interval) || 7) * 1000;
    const id = setInterval(() => {
      if (pressed.current || Date.now() - last.current < ms) return;
      move((index.current + 1) % count);
    }, 400);
    return () => clearInterval(id);
  }, [count, move, placement?.interval]);
  const sync = e => {
    last.current = Date.now();
    const next = Math.max(0, Math.min(count - 1, Math.round(e.nativeEvent.contentOffset.x / step)));
    if (next !== index.current) { index.current = next; setI(next); }
  };
  const release = () => { pressed.current = false; last.current = Date.now(); };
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
        onTouchStart={() => { pressed.current = true; }}
        onTouchEnd={release}
        onTouchCancel={release}
        onScrollBeginDrag={() => { pressed.current = true; }}
        onScrollEndDrag={release}
        onMomentumScrollEnd={sync}
        scrollEventThrottle={16}
        onScroll={sync}
        style={{ borderRadius: 20, ...(Platform.OS === 'web' && webSlides) }}
      >
        {items.map((it, k) => (
          <BannerCard key={k} item={it} style={{ width: inner, flexShrink: 0, ...(Platform.OS === 'web' && webSlide) }} onPress={() => follow(nav, it.link, it.app)} />
        ))}
      </ScrollView>
      {items.length > 1 ? (
        <View style={s0.bdots}>
          {items.map((_, k) => (
            <Pressable key={k} accessibilityRole="button" accessibilityLabel={String(k + 1) + ' / ' + count} accessibilityState={{ selected: k === i }} hitSlop={4} onPress={() => move(k)} style={[s0.bdot, { backgroundColor: k === i ? C.k : C.line2 }, k === i && { width: 36 }]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ popular places (cities, no ads) */
/** @type {[string, string][]} */
const PLACE_TONES = [
  ['#ffdd00', '#ff9f1c'],
  ['#2b2b28', '#0a0a0a'],
  ['#fff1a8', '#ffd84d'],
  ['#3b3a35', '#191917'],
  ['#ffe58a', '#f5b700'],
  ['#4a4945', '#22221f'],
];
/** A tall photo card with a glass panel at the bottom (white text) and a round arrow. Popular places and featured ads. */
function PhotoTile({ img = undefined, title, sub, index, width, onPress, star = false }) {
  const tone = PLACE_TONES[index % PLACE_TONES.length];
  const dark = index % 2 === 1;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ width, aspectRatio: 0.78, borderRadius: 26, overflow: 'hidden' }, pressed && { transform: [{ scale: 0.98 }] }]} accessibilityRole="button" accessibilityLabel={title}>
      {({ pressed }) => (
        <>
          {img ? <AdPhoto uri={img} style={StyleSheet.absoluteFill} rk={img} /> : <LinearGradient colors={tone} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
          {!img ? (
            <View style={s0.placeArt} pointerEvents="none">
              <Icon name="pin" size={width * 0.62} color={dark ? 'rgba(255,221,0,.16)' : 'rgba(20,20,20,.08)'} width={1.2} />
            </View>
          ) : null}
          {star ? (
            <View style={s0.star}>
              <Icon name="star" size={13} color="#141414" fill />
            </View>
          ) : null}
          <Glass style={s0.placeFoot} intensity={34} tint="dark">
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(20,20,20,.34)' }]} />
            <View style={{ flex: 1 }}>
              <T w="b" size={14.5} color="#ffffff" lines={1}>{title}</T>
              {sub ? <T size={11.5} color="rgba(255,255,255,.85)" lines={1}>{sub}</T> : null}
            </View>
            <View style={s0.placeGo}>
              <GoArrow pressed={pressed} size={15} color="#141414" />
            </View>
          </Glass>
        </>
      )}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ the page */
export default function Home({ navigation, active }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width, 760);
  const inner = W - 36;
  const app = useApp();
  const { lang, changeLang, place, savePlace, toggleSaved, me, config } = app;
  const mine = me && me.me ? me.me : null; // the signed-in person (name, photo)
  const cats = useCategories();
  const top = useTopGap(8);
  const bottom = useBottomGap(10);
  const [fallback, setFallback] = useState(null);
  const [liveCat, setLiveCat] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [locating, setLocating] = useState(false);

  // Shown at once from the phone's memory, refreshed quietly (one request shared by every screen).
  const B = useData('/banners', null, { ttl: 5 * 60 * 1000 });
  const N = useData('/listings', { per_page: 14, sort: 'new' }, { ttl: 60 * 1000 });
  const FE = useData('/listings', { feat: 1, per_page: 10 }, { ttl: 5 * 60 * 1000 });
  const featured = FE.data ? FE.data.items || [] : null;
  const [playing, setPlaying] = useState(false); // the "How SajiloWay works" video pop-up
  const { loginAfterSkip, setLoginAfterSkip, token } = app;
  useEffect(() => {
    if (!loginAfterSkip) return;
    // Do not interrupt another page, permission request, or an open sheet.
    if (!active || token || notifOpen || playing || locating) {
      setLoginAfterSkip(false);
      return;
    }
    const timer = setTimeout(() => {
      setLoginAfterSkip(false);
      navigation.navigate('SettingsLogin', { mode: 'in' });
    }, 3000);
    return () => clearTimeout(timer);
  }, [active, token, notifOpen, playing, locating, loginAfterSkip, setLoginAfterSkip, navigation]);

  const banners = B.data || null;
  const latest = useMemo(() => N.data ? N.data.items || [] : N.loading ? null : [], [N.data, N.loading]);
  const err = N.error && !N.data ? N.error : '';

  // Cities for "Popular places" (the website's popular cities when it sends them).
  const cities = useMemo(() => {
    const home = config && config.home;
    if (home && Array.isArray(home.cities) && home.cities.length) return home.cities;
    return (cats.locs || []).filter((l) => l.type === 'city').slice(0, 10);
  }, [cats.locs, config]);


  // Seller of the Week – from the website when it sends one, otherwise the seller of the newest featured ad.
  const featuredSeller = config?.home?.seller;
  const source = !featuredSeller && (featured?.[0] || latest?.[0]);
  const seller = featuredSeller || (source && fallback?.id === source.id ? fallback.seller : null);
  const sellerLoading = source && source.id !== fallback?.id;
  useEffect(() => {
    if (!source) return;
    let gone = false;
    (async () => {
      const it = await fetchShared('/items/' + source.id).catch(() => null);
      if (gone) return;
      const sel = it?.seller;
      const ads = sel?.id && await fetchShared('/listings', { advertiser: sel.id, per_page: 3, sort: 'new' }).catch(() => null);
      if (!gone) setFallback({ id: source.id, seller: sel?.id ? { ...sel, items: ads?.items || [] } : null });
    })();
    return () => { gone = true; };
  }, [source]);

  const load = () => Promise.all([B.reload(true), N.reload(true), FE.reload(true)]);

  const nearMe = async () => {
    if (place) return goTab('listings', { loc: place.id, key: Date.now() });
    setLocating(true);
    const r = await locate(true);
    setLocating(false);
    if (r.status === 'on') {
      savePlace(r.place);
      goTab('listings', { loc: r.place.id, key: Date.now() });
    } else if (r.status === 'denied') toast(t('Location is turned off for this app. You can allow it later in your phone settings.'));
    else if (r.status === 'out') {
      goTab('listings', { key: Date.now() });
      toast(t('You seem to be outside Nepal, so we will show ads from all over Nepal.'));
    } else toast(t('Something went wrong. Please try again.'));
  };

  const save = async (id) => {
    const on = await toggleSaved(id);
    toast(on === null ? t('Something went wrong. Please try again.') : on ? t('Saved to your favourites') : t('Removed from saved'));
  };
  const open = (ad) => navigation.navigate('Ad', { id: ad.id, card: ad });
  // "Promote your ad": the website's promote page when it sends one, otherwise My ads (where an ad is promoted).
  const promote = () => {
    const l = (config && config.pages && config.pages.promote) || (config && config.links && config.links.promote);
    follow(navigation, l && l !== '#' ? l : '/advertise/');
  };

  const tops = (cats.list || []).filter((c) => !+c.parent);
  // The website's "Show on homepage" categories (sent by the website since 1.9.58); otherwise the first main categories.
  const siteCats = config && config.home && Array.isArray(config.home.cats) ? config.home.cats : [];
  const homeCats = siteCats.length ? siteCats : tops.some((c) => c.home) ? tops.filter((c) => c.home) : tops;
  const video = config?.home?.video;
  const LC = useData('/listings', { cat: liveCat, per_page: 8, sort: 'new' }, { ttl: 60 * 1000, skip: !liveCat });
  const refreshedVersion = useRef(0);
  const { reload: reloadLatest } = N;
  const { reload: reloadFeatured } = FE;
  const { reload: reloadCategory } = LC;
  useEffect(() => {
    if (!app.adsVersion || refreshedVersion.current === app.adsVersion) return;
    refreshedVersion.current = app.adsVersion;
    reloadLatest(true);
    reloadFeatured(true);
    if (liveCat) reloadCategory(true);
  }, [app.adsVersion, liveCat, reloadLatest, reloadFeatured, reloadCategory]);
  const pull = usePullRefresh(async () => {
    const [[, latestAds], selected] = await Promise.all([
      load(), LC.reload(true), cats.reload(), app.loadConfig(true),
      app.token && app.refreshAccount(),
    ]);
    if (!latestAds || (liveCat && !selected)) throw new Error(t('Something went wrong. Please try again.'));
  }, top, !playing && !notifOpen);
  const liveAds = useMemo(() => (liveCat ? (LC.data ? LC.data.items || [] : []) : latest ? latest.slice(0, 8) : []), [liveCat, LC.data, latest]);
  const liveLoading = liveCat ? LC.loading : latest === null;
  const fresh = latest ? (latest.length >= 14 ? latest.slice(8, 14) : latest.slice(0, 6)) : null;
  const miniW = Math.floor((inner - 20) / 3);
  const placeName = place && cats.locById && cats.locById[place.id] ? cats.locById[place.id].name : t('Near me');

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SceneBody>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: top, paddingBottom: bottom, width: W, alignSelf: 'center' }}
        {...pull.props}
      >
        <Announcement />
        {banners && banners.placements ? <Slides placement={banners.placements.home_slides} width={W} /> : B.loading ? <View style={{ marginHorizontal: 18 }}><Skel h={(inner - 16) * 0.5625 + 16} r={28} /></View> : null}

        <Section title={t('Live listings')} live action={t('See all')} onAction={() => goTab('listings', { cat: liveCat || '', key: Date.now() })}>
          <ScrollView horizontal directionalLockEnabled showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, gap: 8, paddingBottom: 14 }}>
            <LiveCategory label={t('All')} selected={!liveCat} onPress={() => setLiveCat(0)} />
            {tops.map((c) => (
              <LiveCategory key={c.id} label={c.name} selected={liveCat === c.id} onPress={() => setLiveCat(c.id)} />
            ))}
          </ScrollView>
          <LiveStack ads={liveAds} loading={liveLoading} width={W} onOpen={open} onSave={save} active={active} />
        </Section>

        <Section title={t('Explore SajiloWay')} sub={t("Find what you're looking for.")} action={t('See all')} onAction={() => navigation.navigate('Categories')}>
          <View style={{ paddingHorizontal: 18 }}>
            {homeCats.length ? (
              <CategoryTiles cats={homeCats} width={inner} onCat={(c) => goTab('listings', { cat: c.id, key: Date.now() })} onAll={() => navigation.navigate('Categories')} />
            ) : !cats.list ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {[0, 1, 2, 3].map((k) => <Skel key={k} w={(inner - 10) / 2} h={170} r={24} />)}
              </View>
            ) : <T color={C.g}>{t('Something went wrong. Please try again.')}</T>}
          </View>
        </Section>

        {video?.url || video?.embed ? (
          <View style={{ paddingHorizontal: 18, marginTop: 26 }}>
            <Pressable onPress={() => setPlaying(true)} style={({ pressed }) => [s0.video, shadow(), pressed && { transform: [{ scale: 0.985 }] }]} accessibilityRole="button" accessibilityLabel={t('How SajiloWay works')}>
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

        {FE.loading ? (
          <View style={{ marginTop: 26, paddingHorizontal: 18, gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {[0, 1].map(k => <Skel key={k} w={Math.min(168, W * 0.42)} h={Math.min(168, W * 0.42) / 0.78} r={26} />)}
            </View>
          </View>
        ) : featured && featured.length ? (
          <Section title={t('Featured ads')} sub={t('Ads that stand out on SajiloWay.')} action={t('See all')} onAction={() => goTab('listings', { feat: 1, key: Date.now() })}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, gap: 12 }}>
              {featured.map((ad, k) => (
                <PhotoTile key={ad.id} img={ad.img} title={ad.t} sub={ad.pf || ad.p} index={k} width={Math.min(168, W * 0.42)} star onPress={() => open(ad)} />
              ))}
            </ScrollView>
            <View style={{ paddingHorizontal: 18, marginTop: 14 }}>
              <Button kind="y" icon="star" iconRight="arrow" title={t('Promote your ad')} onPress={promote} />
            </View>
          </Section>
        ) : null}

        <Section title={t('New on SajiloWay')} sub={t('Fresh ads from sellers around Nepal.')} action={t('See all')} onAction={() => goTab('listings', { key: Date.now() })}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 18, rowGap: 16 }}>
            {fresh && !fresh.length ? <T size={14} color={C.g}>{t('No ads found')}</T> : fresh ? fresh.map((ad) => <AdCard key={ad.id} ad={ad} look="mini" width={miniW} onPress={() => open(ad)} />) : [0, 1, 2, 3, 4, 5].map((k) => <Skel key={k} w={miniW} h={miniW + 34} r={16} />)}
          </View>
        </Section>

        <Section title={t('Popular places')} sub={t('Find ads where you are.')} action={t('See all')} onAction={() => goTab('listings', { key: Date.now() })}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, gap: 12 }}>
            {place ? (
              <PhotoTile title={placeName} sub={t('Near me')} index={0} width={Math.min(168, W * 0.42)} onPress={() => goTab('listings', { loc: place.id, key: Date.now() })} />
            ) : (
              <Pressable onPress={nearMe} disabled={locating} accessibilityState={{busy:locating}} style={[s0.nearCard, { width: Math.min(168, W * 0.42), borderColor: C.line2, backgroundColor: C.card }]} accessibilityRole="button">
                <View style={[s0.nearIc, { backgroundColor: C.y }]}><Icon name="locate" size={26} color="#141414" /></View>
                <T w="b" size={15} center style={{ marginTop: 12 }}>{t('Near me')}</T>
                <T size={12} color={C.g} center style={{ marginTop: 2 }}>{t('Ads around you')}</T>
              </Pressable>
            )}
            {!cities.length && !cats.locs && <Skel w={Math.min(168, W * 0.42)} h={Math.min(168, W * 0.42) / 0.78} r={26} />}
            {cities.map((c, k) => (
              <PhotoTile key={c.id} img={c.img} title={c.name} sub={c.region || (cats.locById && cats.locById[c.parent] ? cats.locById[c.parent].name : '')} index={k + 1} width={Math.min(168, W * 0.42)} onPress={() => goTab('listings', { loc: c.id, key: Date.now() })} />
            ))}
          </ScrollView>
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
                    {seller.verified ? <Icon name="vbadge" size={18} color={C.y} /> : null}
                  </View>
                  {seller.since ? <T size={12.5} color={C.g} lines={1}>{t('Selling on SajiloWay since %s', seller.since)}</T> : null}
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
                {seller.verified ? <View style={s0.pchip}><T w="s" size={12} color={C.yInk}>{t('Verified seller')}</T></View> : null}
                {seller.ads ? <View style={s0.pchip}><T w="s" size={12} color={C.yInk}>{t('%s active ads', seller.ads)}</T></View> : null}
                {seller.location ? <View style={s0.pchip}><T w="s" size={12} color={C.yInk}>{seller.location}</T></View> : null}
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
        ) : sellerLoading ? (
          <View style={[s0.sow, { backgroundColor: C.card, borderColor: C.line, marginTop: 26, gap: 14 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Skel w={54} h={54} r={27} />
              <View style={{ flex: 1, gap: 8 }}><Skel w="65%" h={18} /><Skel w="82%" h={12} /></View>
            </View>
          </View>
        ) : null}

        <RecentAds navigation={navigation} active={active} />

        {err && latest && !latest.length ? (
          <View style={{ alignItems: 'center', marginTop: 24 }}>
            <T size={14} color={C.g} center>{err}</T>
            <Button small title={t('Try again')} onPress={load} full={false} style={{ marginTop: 10, alignSelf: 'center' }} />
          </View>
        ) : null}
      </ScrollView>
      </SceneBody>
      {pull.indicator}

      <TopBar>
        <TopPill onPress={() => mine ? navigation.push('Account',{section:'overview'}) : goTab('settings')} label={mine ? t('Your account') : t('Settings')}>
          <View style={[s0.profilePhoto, { backgroundColor: mine ? '#141414' : C.y }]}>
            {mine && mine.avatar ? <Image source={{ uri: mine.avatar }} contentFit="cover" style={StyleSheet.absoluteFill} /> : mine ? <T w="b" size={14} color="#fff">{mine.initials || (mine.name || '?').slice(0, 1).toUpperCase()}</T> : <Icon name="user" size={16} color="#141414" width={1.9} />}
          </View>
          <View style={{ flexShrink: 1 }}>
            <T size={11.5} color={C.g} lines={1}>{t('Namaste')}</T>
            <T w="b" size={15.5} lines={1} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.3 }}>{mine && mine.name ? mine.name : app.token ? t('Your account') : t('Guest')}</T>
          </View>
        </TopPill>
        <View style={{ flex: 1 }} />
        <TopBtn text={lang === 'ne' ? 'EN' : 'ने'} onPress={() => changeLang(lang === 'ne' ? 'en' : 'ne')} label={lang === 'ne' ? 'English' : 'नेपाली'} />
        <TopBtn name="bell" onPress={() => setNotifOpen(true)} label={t('Notifications')} />
        <TopBtn name="search" onPress={() => navigation.navigate('Search')} label={t('Search')} />
      </TopBar>
      <NotifSheet open={notifOpen} onClose={() => setNotifOpen(false)} />
      <VideoSheet open={playing} video={video} onClose={() => setPlaying(false)} />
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
  profilePhoto: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  liveTitle: { marginTop: 8, textShadowColor: 'rgba(0,0,0,.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 },
  video: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 26, backgroundColor: '#141414', overflow: 'hidden' },
  videoRing: { position: 'absolute', right: -40, top: -50, width: 170, height: 170, borderRadius: 85, borderWidth: 26, borderColor: 'rgba(255,221,0,.12)' },
  videoPlay: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#ffdd00', alignItems: 'center', justifyContent: 'center' },
  placeArt: { position: 'absolute', right: -24, top: -10 },
  star: { position: 'absolute', top: 10, left: 10, width: 26, height: 26, borderRadius: 13, backgroundColor: '#ffdd00', alignItems: 'center', justifyContent: 'center' },
  placeFoot: { position: 'absolute', left: 8, right: 8, bottom: 8, borderRadius: 20, flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 6, paddingVertical: 8, gap: 8, backgroundColor: 'rgba(20,20,20,.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', overflow: 'hidden' },
  placeGo: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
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
  category: { height: 38, borderRadius: 19, paddingHorizontal: 16, justifyContent: 'center' },
  pchip: { height: 28, borderRadius: 14, paddingHorizontal: 11, justifyContent: 'center', backgroundColor: C.y },
});
