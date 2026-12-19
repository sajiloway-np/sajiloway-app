import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import React from 'react';
import * as data from '../../src/mapData.js';
import * as i18n from '../../src/i18n.js';
import { loadModule } from './render-module.mjs';

const feed = {
  p: [[71, 27.69, 85.34, 3], [72, 27.69, 85.34, 3], [73, 28.21, 82.97, 20]],
  c: [[3, 'Property', 2], [20, 'Vehicles', 1]],
};
const listing = { id: 71, location: 155, meta: [{ icon: 'pin', text: 'Baneshwor, Kathmandu' }] };

test('map points preserve co-located ads, reject invalid entries and use the website area fallback', () => {
  const { points, categories } = data.mapData({ ...feed,
    p: [...feed.p, feed.p[0], [0, 28, 83], [74, null, 84], [75, 0, 0], null] });
  assert.equal(points.length, 3);
  assert.deepEqual(categories.map(x => x.count), [2, 1]);
  const groups = data.clusters(points, data.NEPAL, 320);
  assert.deepEqual(groups.map(g => g.ids), [[71, 72], [73]]);
  assert.equal(data.adPoint(listing, points, null), points[0]);
  assert.equal(data.adPoint(listing, [], null), null);
  const fallback = data.adPoint(listing, [], { p: [[155, 'baneshwor', 'a', 154, 27.6915, 85.342]] });
  assert.deepEqual(fallback, { id: 71, latitude: 27.6915, longitude: 85.342 });
  const directions = data.directions({ ...listing, map_url: 'https://maps.google.com.example.org/' }, fallback);
  assert.equal(new URL(directions).searchParams.get('query'), 'Baneshwor, Kathmandu, Nepal');
  assert.equal(new URL(directions).host, 'www.google.com');
  const direct = 'https://maps.app.goo.gl/example';
  assert.equal(data.directions({ map_url: direct }, fallback), direct);
  assert.equal(data.directions({}, null), '');
});

// Run the screen and map component functions, replacing the OS map, GPS and
// public HTTP responses. Each component has its own hook state between taps.
function simulate(os, lang) {
  const state = new Map();
  const actions = [];
  let frame, cursor;
  const hooks = { ...React, useState(initial) {
    const i = cursor++;
    const list = frame;
    if (!(i in list)) list[i] = typeof initial === 'function' ? initial() : initial;
    return [list[i], value => { list[i] = value; }];
  }, useRef(value) { return hooks.useState({ current: value })[0]; }, useMemo(fn) { return fn(); }, useEffect() {} };
  const device = { Platform: { OS: os }, StyleSheet: { create: s => s }, View: 'View', ScrollView: 'ScrollView',
    Linking: { openURL: async url => actions.push(['url', url]) }, useWindowDimensions: () => ({ width: 320 }) };
  const components = { Button: 'Button', IconButton: 'IconButton', Chip: 'Chip', Icon: 'Icon', Loading: 'Loading',
    T: 'Text', Skel: 'Skel', useBottomGap: () => 100, toast: msg => actions.push(['toast', msg]) };
  const navigation = { push: (...args) => actions.push(args), goBack() {} };
  const theme = { C: { y: '#ffdd00', yInk: '#141414' }, R: {} };
  const native = loadModule('src/mapCanvas.js', {
    react: hooks, 'react-native': device, './ui': components, './theme': theme,
    'react-native-maps': { default: 'MapView', Marker: 'Marker' },
  });
  i18n.setLang(lang);
  const location = {
    requestForegroundPermissionsAsync: async () => { actions.push(['permission']); return { status: 'granted' }; },
    getLastKnownPositionAsync: async () => ({ coords: { latitude: 27.7, longitude: 85.3 } }),
  };
  const mocks = {
    react: hooks, 'react-native': device, 'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 44, bottom: 34 }) },
    'expo-image': { Image: 'Image' }, 'expo-location': location, '../theme': theme, '../i18n': i18n,
    '../config': { SITE: 'https://sajiloway.com' }, '../state': { useApp: () => ({ lang }) },
    '../nav': { goTab: (...args) => actions.push(args) },
    '../navigator': { useNavigation: () => navigation, useHorizontalSwipe: () => undefined },
    '../ui': components, '../ui/Pressable': 'Pressable',
    '../ui/TopBar': { __esModule: true, default: 'TopBar', TopBtn: 'TopBtn', useTopGap: () => 110 },
    '../mapCanvas': { __esModule: true, default: native.default }, '../mapData': data,
    '../cache': { useData(path, query) {
      if (path === '/map/points') return { data: feed };
      if (path === '/map/cards') {
        actions.push(['cards', query.ids]);
        return { data: { rows: [{ id: 73, t: 'Bike' }, { id: 120, t: 'Unrelated' }] } };
      }
      assert.equal(path, '/map/places');
      return {};
    } },
  };
  const screen = loadModule('src/screens/ListingMap.js', mocks);
  const render = (preview = false) => {
    const nodes = [];
    function draw(element) {
      if (Array.isArray(element)) return element.forEach(draw);
      if (!element?.props) return;
      if (typeof element.type === 'function') {
        if (!state.has(element.type)) state.set(element.type, []);
        frame = state.get(element.type);
        cursor = 0;
        return draw(element.type(element.props));
      }
      nodes.push(element);
      draw(element.props.children);
    }
    draw(React.createElement(preview ? screen.MapPreview : screen.default,
      preview ? { ad: listing } : { navigation, route: { params: { stacked: 1 } } }));
    const find = (type, match = () => true) => nodes.find(n => n.type === type && match(n.props))?.props;
    const map = find('View', p => p.testID === 'ad-map');
    if (map && !find('MapView')) {
      map.onLayout({ nativeEvent: { layout: { width: 320, height: 350 } } });
      return render(preview);
    }
    return find;
  };
  return { actions, render };
}

for (const os of ['ios', 'android']) {
  test(os + ' map markers, category, public card, ad preview and consent in English and Nepali', async () => {
    for (const lang of ['en', 'ne']) {
      const { render, actions } = simulate(os, lang);
      let find = render();
      assert.equal(find('MapView').scrollEnabled, true);
      assert.equal(find('MapView').showsMyLocationButton, false);
      const cluster = find('Marker', p => p.accessibilityLabel.includes('2'));
      cluster.onPress();
      assert.ok(render()('MapView').initialRegion.longitudeDelta < data.NEPAL.longitudeDelta);
      find('Chip', p => p.label === 'Vehicles (1)').onPress();
      find = render();
      assert.equal(find('Marker').coordinate.latitude, 28.21);
      assert.equal(find('Marker').accessibilityLabel, lang === 'ne' ? 'विज्ञापन हेर्नुहोस्' : 'View ad');
      find('Marker').onPress();
      find = render();
      assert.deepEqual(actions, [['cards', '73']]);
      assert.equal(find('Pressable', p => p.accessibilityHint === 'Unrelated'), undefined);
      find('Pressable', p => p.accessibilityHint === 'Bike').onPress();
      assert.equal(actions.at(-1)[0], 'Ad');
      assert.equal(actions.at(-1)[1].id, 73);
      await find('IconButton', p => p.name === 'locate').onPress();
      assert.deepEqual(actions.at(-1), ['permission']);
      assert.equal(render()('MapView').initialRegion.latitude, 27.7);
      const preview = render(true);
      assert.equal(preview('MapView').zoomEnabled, false);
      assert.equal(preview('MapView').scrollEnabled, false);
      preview('Pressable').onPress();
      assert.equal(actions.at(-1)[0], 'S_map');
      assert.equal(actions.at(-1)[1].point.id, 71);
      preview('Button').onPress();
      assert.equal(actions.at(-1)[0], 'url');
    }
  });
}
