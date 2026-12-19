// Native basemaps provided by Expo Go. The web build resolves mapCanvas.web.js
// and shares all catalogue, camera and selection logic with this component.
import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { C } from './theme';
import { T } from './ui';

function maps() {
  try {
    return require('react-native-maps');
  } catch {
    return null;
  }
}

const library = maps();

export default function MapCanvas({ camera, groups, onMove, select, label, size, preview, here, unavailable, clear }) {
  const ref = useRef(null);
  const last = useRef(camera);
  const latitudeDelta = camera.longitudeDelta * Math.cos(camera.latitude * Math.PI / 180) * size.height / size.width;
  useEffect(() => {
    if (!preview && last.current !== camera && ref.current) {
      ref.current.animateToRegion({ ...camera, latitudeDelta }, 240);
      last.current = camera;
    }
  }, [camera, latitudeDelta, preview]);
  if (!library?.default || !library.Marker) return unavailable;
  const { default: MapView, Marker } = library;
  return (
    <MapView ref={ref} style={StyleSheet.absoluteFill} initialRegion={{ ...camera, latitudeDelta }}
      userInterfaceStyle={C.scheme === 'dark' ? 'dark' : 'light'}
      rotateEnabled={false} pitchEnabled={false} showsCompass={false} showsPointsOfInterests={false}
      zoomEnabled={!preview} scrollEnabled={!preview} zoomControlEnabled={false} toolbarEnabled={false}
      showsMyLocationButton={false} moveOnMarkerPress={false} liteMode={preview && Platform.OS === 'android'}
      minZoomLevel={4} maxZoomLevel={18}
      onRegionChangeComplete={preview ? undefined : onMove}
      onPress={event => { if (event.nativeEvent.action !== 'marker-press') clear?.(); }}>
      {groups.map(group => (
        <Marker key={group.ids.join('-')} coordinate={{ latitude: group.latitude, longitude: group.longitude }}
          accessibilityLabel={label(group)} anchor={{ x: 0.5, y: 0.5 }} stopPropagation tracksViewChanges={false}
          onPress={() => select?.(group)}>
          <View style={[styles.marker, { backgroundColor: C.y, borderColor: C.yInk }]}>
            {group.ids.length > 1
              ? <T w="b" size={13} lines={1} adjustsFontSizeToFit color={C.yInk}>{group.ids.length}</T>
              : <View style={[styles.dot, { backgroundColor: C.yInk }]} />}
          </View>
        </Marker>
      ))}
      {here && <Marker coordinate={here} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} tappable={false}>
        <View style={[styles.here, { backgroundColor: C.blue, borderColor: C.onDk }]} />
      </Marker>}
    </MapView>
  );
}

const styles = StyleSheet.create({
  marker: { width: 35, height: 35, borderRadius: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  here: { width: 18, height: 18, borderRadius: 9, borderWidth: 3 },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
