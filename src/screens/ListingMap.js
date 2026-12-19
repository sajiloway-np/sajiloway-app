import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, PixelRatio, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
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
import { adPoint, clusters, directions, inNepal, limit, mapData, mapPageSettings, NEPAL, tileSource } from '../mapData';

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

function Canvas({ points, target, region = target, preview = false, onMove = undefined,
  select = undefined, clear = undefined, here = undefined, labels }) {
  const [size, setSize] = useState(null);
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
  return <View testID="ad-map" style={[s.map, { backgroundColor: C.soft }]}
    onLayout={({ nativeEvent: { layout } }) => {
      if (layout.width && layout.height && (size?.width !== layout.width || size?.height !== layout.height)) setSize(layout);
    }}>
    {size && source ? <>
      <View style={StyleSheet.absoluteFill} pointerEvents={preview ? 'none' : 'auto'}>
        <MapCanvas camera={viewport} target={fit} tiles={source.tiles}
          groups={groups} size={size} preview={preview} onMove={onMove} here={here}
          select={select} clear={clear} label={g => g.ids.length === 1 ? labels.view : labels.here(g.ids.length)} />
      </View>
      <View style={[s.credits, { backgroundColor: C.card }]}>
        {source.attr ? <T size={11}>{source.attr}</T> : <>
          <T size={11} accessibilityRole="link" onPress={() => visit('https://www.openstreetmap.org/copyright')}>© OpenStreetMap</T>
          {source.carto && <T size={11} accessibilityRole="link" onPress={() => visit('https://carto.com/attributions')}> · © CARTO</T>}
        </>}
      </View>
    </> : <Loading />}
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
      <Canvas points={point ? [point] : points} target={regionFor(point)} preview labels={labels} />
      <Pressable accessibilityRole="button" accessibilityLabel={labels.full} onPress={full}
        style={[StyleSheet.absoluteFill, { bottom: 26, borderRadius: R.card, alignItems: 'flex-end', padding: 10 }]}>
        <View style={[s.round, { backgroundColor: C.card }]}><Icon name="expand" size={18} /></View>
      </Pressable>
    </View>}
    {ad && show && <T color={C.g} size={12.5}>{labels.note}</T>}
    {google ? <Button title={labels.google} kind="o" small icon="pin" onPress={() => visit(google)} />
      : <Button title={labels.full} kind="o" small icon="map" onPress={full} />}
  </View>;
}

function Cards({ ids, labels, close, navigation }) {
  const [offset, setOffset] = useState(0);
  const batch = ids.slice(offset, offset + 20);
  const { data, loading, reload, error } = useData('/map/cards', { ids: batch.join(',') }, { persist: false, ttl: 30000 });
  const touch = useHorizontalSwipe();
  const { width } = useWindowDimensions();
  const ads = Array.isArray(data?.rows) ? data.rows.filter(row => batch.includes(+row?.id)) : [];
  const next = offset + 20 < ids.length ? offset + 20 : 0;
  return <View style={s.row}>
    {loading ? <Loading /> : !ads.length ? <View style={{ flex: 1 }}>
      {error || !data?.rows ? <Button small title={t('Try again')} onPress={() => reload(true)} />
        : <T size={14}>{t('This ad is no longer available.')}</T>}
    </View> : <ScrollView horizontal showsHorizontalScrollIndicator={false} onTouchStart={touch}
      key={offset} contentContainerStyle={{ gap: 8 }} style={{ flex: 1 }}>
      {ads.map(ad => <Pressable key={ad.id} accessibilityRole="button" accessibilityLabel={labels.view}
        accessibilityHint={ad.t} style={[s.row, { backgroundColor: C.card, padding: 9, borderRadius: R.tile, width: Math.min(310, width - 96) }]}
        onPress={() => navigation.push('Ad', { id: +ad.id, card: ad })}>
        {!!ad.img && <Image source={{ uri: ad.img }} style={{ width: 54, height: 54, borderRadius: 12 }} contentFit="cover" />}
        <View style={{ flex: 1 }}>
          <T w="s" size={14} lines={2}>{ad.t}</T>
          {!!ad.p && <T w="b" size={13} lines={1}>{ad.p}</T>}
          {!!ad.l && <T size={12} color={C.g} lines={1}>{ad.l}</T>}
        </View>
        <Icon name="next" size={16} />
      </Pressable>)}
    </ScrollView>}
    {ids.length > 20 && <IconButton name={next ? 'next' : 'back'} label={next ? t('Next') : t('Back')} onPress={() => setOffset(next)} />}
    <IconButton name="close" label={t('Close')} onPress={close} />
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
  const short = useWindowDimensions().height - insets.top - insets.bottom < 440;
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
  const select = group => {
    if (single) return;
    if (group.ids.length > 1 && region.longitudeDelta > 0.01) {
      move({ latitude: group.latitude, longitude: group.longitude, longitudeDelta: region.longitudeDelta / 4 });
    } else setIds(group.ids);
  };
  return <View style={{ flex: 1, backgroundColor: C.bg }}>
    <View style={{ flex: 1, paddingHorizontal: Math.max(insets.left, insets.right, 14), paddingTop: top,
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
          labels={labels} clear={() => setIds(null)} />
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
      {!!enabled && (ids ? <Cards key={lang + ids.join('-')} ids={ids} navigation={navigation} close={() => setIds(null)} labels={labels} />
        : <T size={12.5} color={C.g}>{!loading && !failed && !filtered.length ? labels.none : labels.note}</T>)}
      {!!enabled && single && route.params?.google && <Button title={labels.google} small icon="pin" onPress={() => visit(route.params.google)} />}
    </View>
    <TopBar onBack={stacked ? navigation.goBack : undefined} heading={
      <T w="b" size={18} lines={2} adjustsFontSizeToFit minimumFontScale={0.72} style={{ flexShrink: 1 }}>{single ? t('Location') : labels.title}</T>}>
      <TopBtn name="list" label={labels.list} onPress={() => goTab('listings', { key: Date.now(), cat: selected || '' })} />
      <TopBtn name="plus" label={t('Post a free ad')} onPress={() => goTab('post')} />
    </TopBar>
  </View>;
}

const s = StyleSheet.create({
  map: { flex: 1, borderRadius: R.card, overflow: 'hidden' },
  credits: { position: 'absolute', right: 10, bottom: 4, paddingVertical: 2, paddingHorizontal: 6,
    borderRadius: 10, maxWidth: '90%', flexDirection: 'row', flexWrap: 'wrap' },
  controls: { position: 'absolute', top: 12, right: 10, gap: 7 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
