import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Linking, PixelRatio, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { C, R } from '../theme';
import { t } from '../i18n';
import { SITE } from '../config';
import { useApp } from '../state';
import { useData } from '../cache';
import { goTab } from '../nav';
import { useNavigation, useHorizontalSwipe } from '../navigator';
import { Button, Chip, Icon, IconButton, Loading, Skel, T, toast, useBottomGap } from '../ui';
import Pressable from '../ui/Pressable';
import TopBar, { TopBtn, useTopGap } from '../ui/TopBar';
import MapCanvas from '../mapCanvas';
import { adPoint, clusters, directions, inNepal, limit, MAP_CARD_LIMIT, mapData, mapPageSettings, mapSelection, NEPAL, tileSource } from '../mapData';

const OSM_CREDIT = 'https://www.openstreetmap.org/copyright';
const CARTO_CREDIT = 'https://carto.com/attribution/';

function words(lang) {
  const l = (en, ne) => lang === 'ne' ? ne : en;
  return {
    title: l('Ads on the map', 'नक्सामा विज्ञापन'),
    across: l('Ads across Nepal', 'नेपालभरका विज्ञापन'),
    list: l('See as a list', 'सूचीमा हेर्नुहोस्'),
    all: l('All ads', 'सबै विज्ञापन'),
    reset: l('Show all of Nepal', 'पूरा नेपाल देखाउनुहोस्'),
    locate: l('Show my location', 'मेरो स्थान देखाउनुहोस्'),
    zoomIn: l('Zoom in', 'ठूलो बनाउनुहोस्'), zoomOut: l('Zoom out', 'सानो बनाउनुहोस्'),
    full: l('Open the full map', 'पूरा नक्सा खोल्नुहोस्'),
    google: l('Open in Google Maps', 'गुगल म्यापमा खोल्नुहोस्'),
    credits: l('Map credits', 'नक्सा स्रोत'),
    note: l('Pins can show an approximate area when the seller hasn’t provided an exact location.',
      'ठ्याक्कै नक्सा लिंक नभएका विज्ञापन तिनको क्षेत्रमा देखाइन्छन्, त्यसैले पिन वास्तविक ठाउँबाट अलिकति टाढा हुन सक्छ।'),
    view: l('View ad', 'विज्ञापन हेर्नुहोस्'),
    here: n => l(n + ' ads here', 'यहाँ ' + n + ' विज्ञापन'),
    none: l('No ads on the map yet.', 'नक्सामा अझै विज्ञापन छैनन्।'),
    unavailable: l('Map unavailable', 'नक्सा उपलब्ध छैन'),
  };
}

function usePoints(enabled) {
  const { data, error, loading, reload } = useData('/map/points', null, { skip: !enabled, ttl: 60000, persist: false });
  const parsed = useMemo(() => mapData(data), [data]);
  return { ...parsed, loading, retry: () => reload(true), failed: !Array.isArray(data?.p) || (!!error && !parsed.points.length) };
}

// Older sites expose the same public provider in the WordPress Map page.
// Share this read between previews, without sending the member session.
let pageRequest;
function readMapPage() {
  if (!pageRequest) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    pageRequest = fetch(SITE + '/wp-json/wp/v2/pages?slug=map&_fields=content',
      { credentials: 'omit', signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(mapPageSettings)
      .catch(() => null)
      .finally(() => clearTimeout(timer));
  }
  return pageRequest;
}

function useTiles() {
  const { config } = useApp();
  const [legacy, setLegacy] = useState(undefined);
  const map = config?.map;
  useEffect(() => {
    if (map) return;
    let live = true;
    readMapPage().then(result => {
      if (!result) pageRequest = null;
      if (live) setLegacy(result);
    });
    return () => { live = false; };
  }, [map]);
  if (!map && legacy === undefined) return null;
  return tileSource(map || legacy, PixelRatio.get());
}

function regionFor(point) {
  // Convert the website's zoom level to a span for a typical phone width.
  return point ? { latitude: point.latitude, longitude: point.longitude,
    longitudeDelta: point.zoom ? 360 * 384 / (256 * 2 ** point.zoom) : 0.021 } : NEPAL;
}

function visit(url) {
  if (url) Linking.openURL(url).catch(() => toast(t('Something went wrong. Please try again.')));
}

function CreditLinks({ source, expanded }) {
  const size = expanded ? 11 : 10.5;
  const color = expanded ? C.k : C.g;
  const style = expanded && s.creditLink;
  return source.attr ? <T size={size} color={color}>{source.attr}</T> : <>
    <T size={size} color={color} style={[s.creditText, style]} accessibilityRole="link"
      onPress={() => visit(OSM_CREDIT)}>© OpenStreetMap contributors</T>
    {source.carto && <T size={size} color={color} style={style} accessibilityRole="link"
      onPress={() => visit(CARTO_CREDIT)}>© CARTO</T>}
  </>;
}

function MapCredits({ source, labels, reduced, width }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [slide] = useState(() => new Animated.Value(0));
  const toggle = () => {
    const next = !open;
    const toValue = next ? 1 : 0;
    setOpen(next);
    if (reduced.current) {
      slide.setValue(toValue);
      setMounted(next);
      return;
    }
    if (next) setMounted(true);
    Animated.timing(slide, { toValue, duration: 220, useNativeDriver: Platform.OS !== 'web' })
      .start(({ finished }) => { if (finished && !next) setMounted(false); });
  };
  // At rest, keep mandatory attribution flush with the map frame. The
  // floating disclosure retracts completely without intercepting map taps.
  return <>
    {!mounted && <View testID="map-credit-edge" style={[s.creditLine, s.creditEdge, { backgroundColor: C.card }]}>
      <CreditLinks source={source} expanded={false} />
    </View>}
    {mounted && <View style={s.creditClip} pointerEvents="box-none">
      <Animated.View testID="map-credits" pointerEvents={open ? 'auto' : 'none'}
        style={[s.creditLine, s.creditPill, { backgroundColor: C.glassSolid, maxWidth: Math.min(width - 18, 340),
          transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [Math.min(width, 340), 0] }) }] }]}>
        <CreditLinks source={source} expanded />
      </Animated.View>
    </View>}
    <Pressable accessibilityRole="button" accessibilityLabel={labels.credits} aria-expanded={open}
      testID="map-credits-toggle" style={s.infoTarget} onPress={toggle}>
      <View style={[s.infoDot, { backgroundColor: C.glassSolid }]}>
        <T size={11} w="b" color={C.g} style={s.infoLetter} allowFontScaling={false}>i</T>
      </View>
    </Pressable>
  </>;
}

// Animate at the tap position, even when zooming replaces a cluster with
// smaller groups immediately. No extra work for the individual markers.
function PinPulse({ point }) {
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    progress.setValue(0);
    const pulse = Animated.timing(progress, { toValue: 1, duration: 330, useNativeDriver: Platform.OS !== 'web' });
    pulse.start();
    return () => pulse.stop();
  }, [point, progress]);
  return <Animated.View pointerEvents="none" accessible={false} style={[s.pulse, {
    left: point.x - 18, top: point.y - 18, borderColor: C.y, backgroundColor: C.ySoft,
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.75, 0] }),
    transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1.85] }) }],
  }]} />;
}

function Canvas({ points, target, region = target, preview = false, onMove = undefined,
  select = undefined, clear = undefined, here = undefined, google = '', full = undefined, labels }) {
  const [size, setSize] = useState(null);
  const [pulse, setPulse] = useState(null);
  const reduced = useRef(false);
  useEffect(() => {
    const update = value => { reduced.current = value; };
    AccessibilityInfo.isReduceMotionEnabled().then(update).catch(() => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    return () => listener.remove();
  }, []);
  const source = useTiles();
  // A wide, shallow preview needs more east-west span to keep the northern
  // and southern edges in frame. Preserve a user's pan or zoom.
  const fit = useMemo(() => {
    if (!size || target.latitude !== NEPAL.latitude || target.longitude !== NEPAL.longitude ||
      target.longitudeDelta !== NEPAL.longitudeDelta) return target;
    const span = Math.max(NEPAL.longitudeDelta, 6.4 * size.width / Math.max(90, size.height - 38));
    return span === NEPAL.longitudeDelta ? target : { ...target, longitudeDelta: span };
  }, [size, target]);
  const viewport = region === target ? fit : region;
  const groups = useMemo(() => size ? clusters(points, viewport, size.width) : [], [points, viewport, size]);
  const tap = group => {
    if (!select || !size) return;
    if (!reduced.current) setPulse({ x: size.width / 2 + group.x, y: size.height / 2 + group.y });
    select(group, viewport, size.width);
  };
  return <View testID="ad-map" style={[s.map, { backgroundColor: C.soft, borderColor: C.line2 }]}
    onLayout={({ nativeEvent: { layout } }) => {
      if (layout.width && layout.height && (size?.width !== layout.width || size?.height !== layout.height)) setSize(layout);
    }}>
    {size && source ? <>
      <View style={StyleSheet.absoluteFill} pointerEvents={preview ? 'none' : 'auto'}>
        <MapCanvas camera={viewport} target={fit} tiles={source.tiles}
          groups={groups} size={size} preview={preview} onMove={onMove} here={here}
          select={tap} clear={clear} label={g => g.ids.length === 1 ? labels.view : labels.here(g.ids.length)} />
      </View>
      {pulse && <PinPulse point={pulse} />}
    </> : <Loading />}
    {full && <Pressable accessibilityRole="button" accessibilityLabel={labels.full} onPress={full}
      style={[StyleSheet.absoluteFill, { borderRadius: R.card, alignItems: 'flex-end', padding: 10 }]}>
      <View style={[s.round, { backgroundColor: C.y }]}><Icon name="expand" color={C.yInk} size={18} /></View>
    </Pressable>}
    {!!google && <View pointerEvents="box-none" style={s.google}>
      <Button title={labels.google} kind="o" small full={false} icon="pin" style={{ maxWidth: '100%', paddingHorizontal: 10 }}
        onPress={() => visit(google)} />
    </View>}
    {source && <MapCredits source={source} labels={labels} reduced={reduced} width={size?.width || 340} />}
  </View>;
}

// Keep inline maps passive, so dragging an ad or scrolling Listings still
// works over the map. The full screen owns all map gestures.
export function MapPreview({ ad = undefined }) {
  const { lang, config } = useApp();
  const labels = words(lang);
  const nav = useNavigation();
  const enabled = (config?.map?.on ?? true) && (config?.map?.[ad ? 'on_ad' : 'on_list'] ?? true) && ad?.map !== null;
  const detail = adPoint(ad, [], null);
  const { points, loading, failed } = usePoints(enabled && !detail);
  const marker = detail || adPoint(ad, points, null);
  const area = useData('/map/places', null, { skip: !enabled || !ad?.location || loading || !!marker, ttl: 3600000 });
  if (!enabled) return null;
  const point = marker || adPoint(ad, points, area.data);
  const google = directions(ad, point);
  if ((!detail && loading) || (ad?.location && !point && area.loading)) return <Skel w="100%" h={174} r={R.card} />;
  if (ad && !point && !google) return null;
  const full = () => point ? nav.push('S_map', { stacked: 1, point, google }) : goTab('map');
  const show = ad ? !!point : !failed || points.length > 0;
  return <View style={{ gap: 10, marginVertical: 14 }}>
    <T accessibilityRole="header" w="b" size={17}>{ad ? t('Location') : labels.across}</T>
    {show && <View style={{ height: 178 }}>
      <Canvas points={point ? [point] : points} target={regionFor(point)} preview labels={labels} full={full} google={google} />
    </View>}
    {!show && (google ? <Button title={labels.google} kind="o" small icon="pin" onPress={() => visit(google)} />
      : <Button title={labels.full} kind="o" small icon="map" onPress={full} />)}
  </View>;
}

function CardStrip({ ids, labels, navigation, width, height }) {
  const { data, loading, reload, error } = useData('/map/cards', { ids: ids.join(',') }, { persist: false, ttl: 30000 });
  const touch = useHorizontalSwipe();
  const rows = Array.isArray(data?.rows) ? data.rows : [];
  const ads = ids.map(id => rows.find(row => +row?.id === id)).filter(Boolean);
  if (!ads.length) return <View style={{ flex: 1 }}>
    {loading ? <Skel w="100%" h={height} r={R.tile} />
      : error || !data?.rows ? <Button small title={t('Try again')} onPress={() => reload(true)} />
        : <T size={14}>{t('This ad is no longer available.')}</T>}
  </View>;
  const cardWidth = Math.min(310, width - (ads.length > 1 ? 20 : 0));
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} onTouchStart={touch}
    snapToInterval={cardWidth + 8} decelerationRate="fast" contentContainerStyle={{ gap: 8 }} style={{ flex: 1 }}>
    {ads.map(ad => <Pressable key={ad.id} accessibilityRole="button" accessibilityLabel={labels.view}
      accessibilityHint={ad.t} style={[s.row, s.card, { borderColor: C.line, backgroundColor: C.card, width: cardWidth, height }]}
      onPress={() => navigation.push('Ad', { id: +ad.id, card: ad })}>
      {!!ad.img && <Image source={{ uri: ad.img }} style={{ width: 54, height: 54, borderRadius: 12 }} contentFit="cover" />}
      <View style={{ flex: 1 }}>
        <T w="s" size={14} lines={2}>{ad.t}</T>
        {!!ad.p && <T w="b" size={13} lines={1}>{ad.p}</T>}
        {!!ad.l && <T size={12} color={C.g} lines={1}>{ad.l}</T>}
      </View>
      {cardWidth > 220 && <Icon name="next" size={16} />}
    </Pressable>)}
  </ScrollView>;
}

function Cards({ ids, labels, close, navigation, lang, gutter }) {
  const [offset, setOffset] = useState(0);
  const batch = ids.slice(offset, offset + MAP_CARD_LIMIT);
  const paged = ids.length > MAP_CARD_LIMIT;
  const next = offset + MAP_CARD_LIMIT < ids.length ? offset + MAP_CARD_LIMIT : 0;
  const { width, fontScale = 1 } = useWindowDimensions();
  const space = Math.min(width, 980) - gutter * 2 - (paged ? 100 : 50);
  // Reserve exactly one card row before the response, so the map never
  // collapses into a full-height loader or bounces when the ads arrive.
  const height = Math.ceil((lang === 'ne' ? 83 : 72) * Math.min(1.4, Math.max(1, fontScale))) + 18;
  return <View style={[s.row, { height }]} testID="map-results">
    <CardStrip key={batch.join('-')} ids={batch} labels={labels} navigation={navigation} width={space} height={height} />
    {paged && <IconButton name={next ? 'next' : 'back'} label={next ? t('Next') : t('Back')} onPress={() => setOffset(next)} />}
    <IconButton name="close" bg="glass" label={t('Close')} onPress={close} />
  </View>;
}

export default function ListingMap({ navigation, route }) {
  const { lang, config } = useApp();
  const enabled = config?.map?.on ?? true;
  const labels = words(lang);
  const { points, categories, loading, failed, retry } = usePoints(enabled);
  const focus = route.params?.point;
  const [single, setSingle] = useState(!!focus);
  const [category, setCategory] = useState(0);
  const [ids, setIds] = useState(null);
  const [target, setTarget] = useState(() => regionFor(focus));
  const [region, setRegion] = useState(target);
  const [here, setHere] = useState(null);
  const [busy, setBusy] = useState(false);
  const requestId = useRef(0);
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const short = height - insets.top - insets.bottom < 520 && (!single || width > 510);
  const gutter = Math.max(insets.left, insets.right, 14);
  const gap = useBottomGap(6);
  const top = useTopGap(6);
  const touch = useHorizontalSwipe();
  const stacked = route.params?.stacked;
  const selected = categories.some(c => c.id === category) ? category : 0;
  const filtered = useMemo(() => single ? [focus] : !selected ? points : points.filter(p => p.category === selected),
    [points, selected, single, focus]);
  const move = target => {
    setTarget(target);
    setRegion(target);
    setIds(null);
  };
  const all = (id = 0) => {
    requestId.current++;
    setBusy(false);
    setSingle(false);
    setCategory(id);
    move({ ...NEPAL });
  };
  const locate = async () => {
    const id = ++requestId.current;
    setBusy(true);
    try {
      const access = await Location.requestForegroundPermissionsAsync();
      if (id !== requestId.current) return;
      if (access.status !== 'granted') return toast(t('Location is turned off for this app. You can allow it later in your phone settings.'));
      const pos = await Location.getLastKnownPositionAsync({ maxAge: 600000 }) ||
        await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (id !== requestId.current) return;
      const { latitude, longitude } = pos.coords;
      if (!inNepal(latitude, longitude)) {
        setHere(null);
        move({ ...NEPAL });
        return toast(t('You seem to be outside Nepal, so we will show ads from all over Nepal.'));
      }
      setHere({ latitude, longitude });
      move({ latitude, longitude, longitudeDelta: 0.1 });
    } catch {
      if (id === requestId.current) toast(t('Something went wrong. Please try again.'));
    } finally {
      if (id === requestId.current) setBusy(false);
    }
  };
  const zoom = factor => move({ ...region, longitudeDelta: limit(region.longitudeDelta * factor, 0.002, 24) });
  const select = (group, camera, width) => {
    if (single) return;
    requestId.current++;
    setBusy(false);
    const next = mapSelection(group, camera, width);
    if (next.camera) move(next.camera);
    setIds(next.ids);
  };
  return <View style={{ flex: 1, backgroundColor: C.bg }}>
    <View style={{ flex: 1, paddingHorizontal: gutter, paddingTop: top,
      paddingBottom: stacked ? Math.max(12, insets.bottom) : gap, gap: 10, width: '100%', maxWidth: 980, alignSelf: 'center' }}>
      {!!enabled && !single && points.length > 0 && <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} onTouchStart={touch} contentContainerStyle={{ gap: 8 }}>
          {[{ id: 0, name: labels.all, count: points.length }, ...categories].map(item =>
            <Chip key={item.id} on={selected === item.id} label={item.name + ' (' + item.count + ')'} onPress={() => all(item.id)} />)}
        </ScrollView>
      </View>}
      {!enabled ? <View style={s.center}><T w="s" center>{labels.unavailable}</T></View>
        : single || filtered.length || (!loading && !failed) ? <View style={{ flex: 1 }}>
        <Canvas points={filtered} region={region} target={target} onMove={setRegion} here={here} select={select}
          labels={labels} clear={() => setIds(null)} google={single ? route.params?.google : ''} />
        <View style={[s.controls, short && { flexDirection: 'row' }]}>
          {[[labels.zoomIn, 0.5, '+'], [labels.zoomOut, 2, '−']].map(([name, factor, sign]) =>
            <Pressable key={name} accessibilityRole="button" accessibilityLabel={String(name)} onPress={() => zoom(factor)}
              style={[s.round, { backgroundColor: C.card }]}><T size={21} w="s">{sign}</T></Pressable>)}
          <IconButton name="map" label={labels.reset} onPress={() => all(selected)} />
          {!single && <IconButton name="locate" label={labels.locate} bg={busy ? 'y' : 'card'} onPress={() => !busy && locate()} />}
        </View>
      </View> : <View style={s.center}>
        {loading ? <Loading /> : <>
          <T w="s" center>{labels.unavailable}</T>
          <Button small full={false} title={t('Try again')} onPress={retry} />
          <Button small full={false} kind="o" title={t('Open on the website')} onPress={() => visit(SITE + '/map/')} />
        </>}
      </View>}
      {!!enabled && (ids ? <Cards key={lang + ids.join('-')} ids={ids} navigation={navigation} close={() => setIds(null)}
        labels={labels} lang={lang} gutter={gutter} />
        : <T size={12.5} color={C.g}>{!loading && !failed && !filtered.length ? labels.none : labels.note}</T>)}
    </View>
    <TopBar onBack={stacked ? navigation.goBack : undefined} heading={
      <T w="b" size={18} lines={2} adjustsFontSizeToFit minimumFontScale={0.72} style={{ flexShrink: 1 }}>{single ? t('Location') : labels.title}</T>}>
      <TopBtn name="list" label={labels.list} onPress={() => goTab('listings', { key: Date.now(), cat: selected || '' })} />
      <TopBtn name="plus" label={t('Post a free ad')} onPress={() => goTab('post')} />
    </TopBar>
  </View>;
}

const s = StyleSheet.create({
  map: { flex: 1, borderRadius: R.card, borderWidth: 1, overflow: 'hidden' },
  google: { position: 'absolute', top: 10, left: 10, right: 64 },
  pulse: { position: 'absolute', borderRadius: 18, borderWidth: 3, width: 36, height: 36 },
  creditLine: { flexDirection: 'row', columnGap: 6, flexWrap: 'wrap', alignItems: 'center' },
  creditEdge: { position: 'absolute', bottom: 0, left: 0, maxWidth: '85%', paddingLeft: 16, paddingRight: 7,
    paddingVertical: 2, borderTopRightRadius: 8 },
  creditClip: { position: 'absolute', left: 8, right: 8, bottom: 8, overflow: 'hidden', alignItems: 'flex-end', borderRadius: 10 },
  creditPill: { minHeight: 20, paddingLeft: 9, paddingRight: 30, paddingVertical: 3, borderRadius: 10 },
  creditText: { flexShrink: 1 },
  creditLink: { textDecorationLine: 'underline' },
  infoTarget: { position: 'absolute', right: 0, bottom: 0, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  infoDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  infoLetter: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontStyle: 'italic', fontWeight: '700', includeFontPadding: false },
  card: { padding: 8, borderWidth: 1, borderRadius: R.tile },
  controls: { position: 'absolute', top: 12, right: 10, gap: 7 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
