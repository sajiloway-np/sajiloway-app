// MapKit can render the website tiles directly on iOS. On Android, a Google
// MapView would require a separate Maps SDK key even with its base layer off.
// Draw only the visible website tiles there, just as the browser preview does.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { limit, mercator, visibleTiles } from './mapData';
import { C } from './theme';
import { T } from './ui';
import Pressable from './ui/Pressable';
import { t } from './i18n';

function maps() {
  if (Platform.OS !== 'ios') return null;
  try {
    return require('react-native-maps');
  } catch {
    return null;
  }
}

const library = maps();

function Pin({ count }) {
  return <View style={[styles.marker, { backgroundColor: C.y, borderColor: C.yInk }]}>
    {count > 1 ? <T w="b" size={13} lines={1} adjustsFontSizeToFit color={C.yInk}>{count}</T>
      : <View style={[styles.dot, { backgroundColor: C.yInk }]} />}
  </View>;
}

function AppleMap({ target, tiles, groups, onMove, select, label, size, preview, here, clear }) {
  const ref = useRef(null);
  const last = useRef(target);
  const latitudeDelta = target.longitudeDelta * Math.cos(target.latitude * Math.PI / 180) * size.height / size.width;
  useEffect(() => {
    if (last.current !== target && ref.current) {
      ref.current.animateToRegion({ ...target, latitudeDelta }, preview ? 0 : 240);
      last.current = target;
    }
  }, [target, latitudeDelta, preview]);
  const { default: MapView, Marker, UrlTile } = library;
  return (
    <MapView ref={ref} style={StyleSheet.absoluteFill} initialRegion={{ ...target, latitudeDelta }}
      userInterfaceStyle={C.scheme === 'dark' ? 'dark' : 'light'}
      rotateEnabled={false} pitchEnabled={false} showsCompass={false} showsPointsOfInterests={false}
      zoomEnabled={!preview} scrollEnabled={!preview} zoomControlEnabled={false} toolbarEnabled={false}
      showsMyLocationButton={false} moveOnMarkerPress={false}
      appleLogoInsets={{ left: 10, bottom: 48, right: 0, top: 0 }}
      legalLabelInsets={{ left: 88, bottom: 48, right: 0, top: 0 }}
      minZoomLevel={4} maxZoomLevel={18}
      onRegionChangeComplete={preview ? undefined : onMove}
      onPress={event => { if (event.nativeEvent.action !== 'marker-press') clear?.(); }}>
      <UrlTile urlTemplate={tiles} tileSize={tiles.includes('@2x') ? 512 : 256}
        maximumZ={20} shouldReplaceMapContent />
      {groups.map(group => (
        <Marker key={group.ids.join('-')} coordinate={{ latitude: group.latitude, longitude: group.longitude }}
          accessibilityLabel={label(group)} anchor={{ x: 0.5, y: 0.5 }} stopPropagation tracksViewChanges={false}
          onPress={() => select?.(group)}>
          <Pin count={group.ids.length} />
        </Marker>
      ))}
      {here && <Marker coordinate={here} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} tappable={false}>
        <View style={[styles.here, { backgroundColor: C.blue, borderColor: C.onDk }]} />
      </Marker>}
    </MapView>
  );
}

function touchPosition({ nativeEvent: { touches: [a, b] } }) {
  if (!a) return null;
  return b ? { x: (a.pageX + b.pageX) / 2, y: (a.pageY + b.pageY) / 2,
    distance: Math.max(1, Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY)) }
    : { x: a.pageX, y: a.pageY, distance: 0 };
}

function RasterMap({ camera, tiles, groups, onMove, select, label, size, preview, here, clear }) {
  const drag = useRef(null);
  const [failed, setFailed] = useState('');
  const [attempt, setAttempt] = useState(0);
  const scale = size.width / camera.longitudeDelta;
  const visible = visibleTiles(camera, size, tiles);
  const start = event => {
    const pos = touchPosition(event);
    drag.current = pos && { ...pos, camera, scale };
  };
  const move = event => {
    const pos = touchPosition(event);
    const base = drag.current;
    if (!pos || !base || !!pos.distance !== !!base.distance) return start(event);
    const y = mercator(base.camera.latitude) + (pos.y - base.y) / base.scale;
    onMove({ longitude: limit(base.camera.longitude - (pos.x - base.x) / base.scale, 79, 89),
      latitude: limit(Math.atan(Math.sinh(y * Math.PI / 180)) * 180 / Math.PI, 25, 32),
      longitudeDelta: pos.distance ? limit(base.camera.longitudeDelta * base.distance / pos.distance, 0.002, 24)
        : base.camera.longitudeDelta });
  };
  const gestures = preview ? {} : {
    onTouchStart: start,
    onMoveShouldSetResponderCapture: event => {
      const pos = touchPosition(event);
      const base = drag.current;
      return !!(pos && base && (pos.distance || Math.hypot(pos.x - base.x, pos.y - base.y) > 5));
    },
    onResponderGrant: clear,
    onResponderMove: move,
    onResponderEnd: start,
  };
  return <View style={StyleSheet.absoluteFill} {...gestures}>
    <Pressable style={StyleSheet.absoluteFill} accessible={false} disabled={preview} onPress={clear} />
    {visible.map(({ key, uri, ...rect }) =>
      <Image key={attempt + '-' + key} source={{ uri }} style={{ position: 'absolute', ...rect }}
        pointerEvents="none" contentFit="fill" cachePolicy="memory-disk" onError={() => setFailed(key)} />)}
    {groups.map(group => <Pressable key={group.ids.join('-')} disabled={preview} accessibilityRole="button"
      accessibilityLabel={label(group)} onPress={() => select?.(group)}
      style={{ position: 'absolute', left: size.width / 2 + group.x - 18, top: size.height / 2 + group.y - 18,
        borderRadius: 18 }}>
      <Pin count={group.ids.length} />
    </Pressable>)}
    {here && <View pointerEvents="none" style={[styles.here, { position: 'absolute',
      left: size.width / 2 + (here.longitude - camera.longitude) * scale - 9,
      top: size.height / 2 + (mercator(camera.latitude) - mercator(here.latitude)) * scale - 9,
      backgroundColor: C.blue, borderColor: C.onDk }]} />}
    {!preview && failed && visible.some(tile => tile.key === failed) ? <Pressable accessibilityRole="button"
      onPress={() => { setAttempt(n => n + 1); setFailed(''); }}
      style={{ position: 'absolute', bottom: 52, left: 12, borderRadius: 20, backgroundColor: C.card, padding: 8 }}>
      <T size={13} w="s">{t('Try again')}</T>
    </Pressable> : null}
  </View>;
}

export default library?.default && library.Marker && library.UrlTile ? AppleMap : RasterMap;

const styles = StyleSheet.create({
  marker: { width: 35, height: 35, borderRadius: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  here: { width: 18, height: 18, borderRadius: 9, borderWidth: 3 },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
