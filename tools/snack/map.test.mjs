import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import React from 'react';
import * as data from '../../src/mapData.js';
import * as i18n from '../../src/i18n.js';
import { loadModule } from './render-module.mjs';

const tiles = 'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=fixture';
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

test('the public Map page is a read-only fallback for older plugin versions', () => {
  const rendered = '<script>window.UMC_MAP=' + JSON.stringify({ tiles, t: { hello: 'Hi' }, attr: '' }) + ';danger()</script>';
  assert.deepEqual(data.mapPageSettings([{ content: { rendered } }]), { tiles, attr: '' });
  assert.equal(data.mapPageSettings([{ content: { rendered: 'window.UMC_MAP={invalid};' } }]), null);
  assert.equal(data.mapPageSettings([]), null);
});

test('ad details use the seller pin or website area centre instead of the scattered map pin', () => {
  const { points } = data.mapData(feed);
  const ad = { ...listing, map: { lat: 27.71, lng: 85.32, exact: true, zoom: 16, link: 'https://maps.app.goo.gl/sample' } };
  const pin = data.adPoint(ad, points, null);
  assert.deepEqual(pin, { id: 71, latitude: 27.71, longitude: 85.32, zoom: 16, exact: true });
  assert.equal(data.directions(ad, pin), ad.map.link);
  const invalid = { ...ad, map: { ...ad.map, link: 'https://maps.google.com.example.org/' } };
  assert.equal(new URL(data.directions(invalid, pin)).searchParams.get('query'), '27.71,85.32');
  const area = { ...ad, map: { ...ad.map, exact: false, zoom: 13 } };
  assert.equal(data.adPoint(area, points, null).zoom, 13);
  assert.equal(data.adPoint({ ...listing, map: null }, points, null), null);
  assert.equal(data.directions({ ...listing, map: null }, null), '');
});

test('CARTO uses website style, public key, scale, credits, Nepal bounds and valid XYZ coordinates', () => {
  const source = data.tileSource({ tiles }, 2);
  assert.equal(source.carto, true);
  assert.equal(source.tiles, tiles.replace('{r}', '@2x'));
  const frame = data.visibleTiles(data.NEPAL, { width: 320, height: 350 }, source.tiles);
  assert.ok(frame.length > 0 && frame.length < 12);
  assert.ok(frame.some(tile => tile.key === '5/23/13'));
  for (const { key, uri, width, height } of frame) {
    assert.equal(uri, 'https://basemaps.cartocdn.com/rastertiles/voyager/' + key + '@2x.png?key=fixture');
    assert.ok(width > 0 && height > 0);
  }
  const custom = data.tileSource({ tiles: 'https://{s}.tiles.example.org/style/{z}/{x}/{y}{r}.png', attr: '<b>City</b>' }, 1);
  assert.deepEqual(custom, { tiles: 'https://a.tiles.example.org/style/{z}/{x}/{y}.png', attr: 'City', carto: false });
  for (const invalid of [null, 'file:///tiles/{z}/{x}/{y}', 'https://bad@other.test/{z}/{x}/{y}', 'https://missing.test/{x}/{y}']) {
    assert.equal(data.tileSource({ tiles: invalid }, 2).tiles, 'https://tile.openstreetmap.org/{z}/{x}/{y}.png');
  }
});

// Run the screen and map component functions, replacing the OS map, GPS and
// public HTTP responses. Each component has its own hook state between taps.
function simulate(os, lang, map = { tiles }, { access = 'granted', latitude = 27.7, rows = feed,
  cardRows = [{ id: 73, t: 'Bike' }, { id: 120, t: 'Unrelated' }], pending = false } = {}) {
  const state = new Map();
  const actions = [];
  let frame, cursor;
  const hooks = { ...React, useState(initial) {
    const i = cursor++;
    const list = frame;
    if (!(i in list)) list[i] = typeof initial === 'function' ? initial() : initial;
    return [list[i], value => { list[i] = value; }];
  }, useRef(value) { return hooks.useState({ current: value })[0]; }, useMemo(fn) { return fn(); }, useEffect() {} };
  const device = { Platform: { OS: os }, PixelRatio: { get: () => 2 }, StyleSheet: { create: s => s }, View: 'View', ScrollView: 'ScrollView',
    Animated: { View: 'AnimatedView', Value: class { interpolate(config) { return config; } },
      timing: (_, options) => ({ start: done => {
        actions.push(['slide', options.toValue]);
        done?.({ finished: true });
      } }) },
    Linking: { openURL: async url => actions.push(['url', url]) }, useWindowDimensions: () => ({ width: 320, height: 640 }) };
  const components = { Button: 'Button', IconButton: 'IconButton', Chip: 'Chip', Icon: 'Icon', Loading: 'Loading',
    T: 'Text', Skel: 'Skel', useBottomGap: () => 100, toast: msg => actions.push(['toast', msg]) };
  const navigation = { push: (...args) => actions.push(args), goBack() {} };
  const theme = { C: { y: '#ffdd00', yInk: '#141414' }, R: {} };
  const native = loadModule(os === 'web' ? 'src/mapCanvas.web.js' : 'src/mapCanvas.js', {
    react: hooks, 'react-native': device, './ui': components, './theme': theme,
    'react-native-maps': { default: 'MapView', Marker: 'Marker', UrlTile: 'UrlTile' },
    'expo-image': { Image: 'Image' }, './mapData': data, './i18n': i18n, './ui/Pressable': 'Pressable',
  });
  i18n.setLang(lang);
  const location = {
    requestForegroundPermissionsAsync: async () => { actions.push(['permission']); return { status: access }; },
    getLastKnownPositionAsync: async () => ({ coords: { latitude, longitude: 85.3 } }),
  };
  const mocks = {
    react: hooks, 'react-native': device, 'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }) },
    'expo-image': { Image: 'Image' }, 'expo-location': location, '../theme': theme, '../i18n': i18n,
    '../config': { SITE: 'https://sajiloway.com' }, '../state': { useApp: () => ({ lang, config: { map } }) },
    '../nav': { goTab: (...args) => actions.push(args) },
    '../navigator': { useNavigation: () => navigation, useHorizontalSwipe: () => undefined },
    '../ui': components, '../ui/Pressable': 'Pressable',
    '../ui/TopBar': { __esModule: true, default: 'TopBar', TopBtn: 'TopBtn', useTopGap: () => 110 },
    '../mapCanvas': { __esModule: true, default: native.default }, '../mapData': data,
    '../cache': { useData(path, query) {
      if (path === '/map/points') return { data: rows };
      if (path === '/map/cards') {
        actions.push(['cards', query.ids]);
        return pending ? { loading: true } : { data: { rows: cardRows } };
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
      preview ? { ad: preview === 'list' ? undefined : listing } : { navigation, route: { params: { stacked: 1 } } }));
    const find = (type, match = () => true) => nodes.find(n => n.type === type && match(n.props))?.props;
    find.all = (type, match) => nodes.filter(n => n.type === type && match(n.props)).map(n => n.props);
    const map = find('View', p => p.testID === 'ad-map');
    if (map && !find('MapView') && !find('Image') && !find('img')) {
      map.onLayout({ nativeEvent: { layout: { width: 320, height: 350 } } });
      return render(preview);
    }
    return find;
  };
  return { actions, render };
}

for (const os of ['ios', 'android', 'web']) {
  const marker = (find, match = () => true) => find(os === 'ios' ? 'Marker' : os === 'web' ? 'button' : 'Pressable',
    props => match(props.accessibilityLabel || props['aria-label'] || ''));
  const tap = button => (button.onPress || button.onClick)();
  const tile = find => os === 'web' ? find('img').src : find('Image').source.uri;
  const zoom = find => +(tile(find).split('voyager/')[1].split('/')[0]);
  test(os + ' map markers, category, public card, ad preview and consent in English and Nepali', async () => {
    for (const lang of ['en', 'ne']) {
      const { render, actions } = simulate(os, lang);
      let find = render();
      let initialZoom;
      if (os === 'ios') {
        assert.equal(find('MapView').scrollEnabled, true);
        assert.equal(find('MapView').showsMyLocationButton, false);
        assert.equal(find('UrlTile').urlTemplate, tiles.replace('{r}', '@2x'));
        assert.equal(find('UrlTile').shouldReplaceMapContent, true);
      } else {
        assert.match(tile(find), /^https:\/\/basemaps\.cartocdn\.com\/rastertiles\/voyager\/\d+\/\d+\/\d+@2x\.png\?key=fixture$/);
        initialZoom = zoom(find);
      }
      assert.ok(find('Text', p => p.children === '© CARTO'));
      tap(marker(find, label => label.includes('2')));
      if (os === 'ios') assert.ok(render()('MapView').initialRegion.longitudeDelta < data.NEPAL.longitudeDelta);
      else assert.ok(zoom(render()) > initialZoom);
      find('Chip', p => p.label === 'Vehicles (1)').onPress();
      find = render();
      if (os === 'ios') assert.equal(find('Marker').coordinate.latitude, 28.21);
      tap(marker(find, label => label === (lang === 'ne' ? 'विज्ञापन हेर्नुहोस्' : 'View ad')));
      find = render();
      assert.deepEqual(actions, [['cards', '71,72'], ['cards', '73']]);
      assert.equal(find('Pressable', p => p.accessibilityHint === 'Unrelated'), undefined);
      find('Pressable', p => p.accessibilityHint === 'Bike').onPress();
      assert.equal(actions.at(-1)[0], 'Ad');
      assert.equal(actions.at(-1)[1].id, 73);
      await find('IconButton', p => p.name === 'locate').onPress();
      assert.deepEqual(actions.at(-1), ['permission']);
      if (os === 'ios') assert.equal(render()('MapView').initialRegion.latitude, 27.7);
      else assert.ok(zoom(render()) > initialZoom);
      const preview = render(true);
      assert.ok(preview('View', p => p.pointerEvents === 'none'));
      if (os === 'ios') {
        assert.equal(preview('MapView').zoomEnabled, false);
        assert.equal(preview('MapView').scrollEnabled, false);
        assert.ok(preview('UrlTile'));
      } else assert.ok(tile(preview).includes('key=fixture'));
      preview('Pressable', p => p.accessibilityLabel === (lang === 'ne' ? 'पूरा नक्सा खोल्नुहोस्' : 'Open the full map')).onPress();
      assert.equal(actions.at(-1)[0], 'S_map');
      assert.equal(actions.at(-1)[1].point.id, 71);
      preview('Button', p => p.icon === 'pin').onPress();
      assert.equal(new URL(actions.at(-1)[1]).host, 'www.google.com');
      assert.equal(preview('View', p => p.style?.[0]?.width === 42).style[1].backgroundColor, '#ffdd00');
    }
  });
  test(os + ' map credits slide inline and fold back without launching an ad, page or sheet', () => {
    for (const lang of ['en', 'ne']) for (const preview of [false, true, 'list']) {
      const { render, actions } = simulate(os, lang);
      const check = expanded => {
        const find = render(preview);
        const button = find('Pressable', p => p.testID === 'map-credits-toggle');
        assert.equal(button.accessibilityLabel, lang === 'ne' ? 'नक्सा स्रोत' : 'Map credits');
        assert.equal(button['aria-expanded'], expanded);
        assert.ok(find('Text', p => p.children === 'i' && p.style.fontStyle === 'italic'));
        const panel = find('AnimatedView', p => p.testID === 'map-credits');
        assert.equal(!!panel, expanded);
        assert.equal(!!find('View', p => p.testID === 'map-credit-edge'), !expanded);
        if (panel) assert.deepEqual(panel.style[2].transform[0].translateX.outputRange, [320, 0]);
        const links = find.all('Text', p => p.accessibilityRole === 'link');
        assert.deepEqual(links.map(p => p.children), ['© OpenStreetMap contributors', '© CARTO']);
        return { button, links };
      };
      const closed = check(false);
      tap(closed.button);
      const open = check(true);
      assert.ok(open.links[0].size > closed.links[0].size);
      tap(open.links[0]);
      tap(open.links[1]);
      tap(open.button);
      check(false);
      assert.deepEqual(actions, [['slide', 1], ['url', 'https://www.openstreetmap.org/copyright'],
        ['url', 'https://carto.com/attribution/'], ['slide', 0]]);
    }
    const custom = simulate(os, 'en', { tiles: 'https://city.example.org/{z}/{x}/{y}.png', attr: 'City maps' });
    tap(custom.render()('Pressable', p => p.testID === 'map-credits-toggle'));
    assert.ok(custom.render()('Text', p => p.children === 'City maps'));
    assert.equal(custom.render()('Text', p => p.accessibilityRole === 'link'), undefined);
  });
  test(os + ' zooms large clusters, scrolls only the tapped ads, and reserves one compact row during loading', () => {
    const rows = { p: [0, 0, 0, 0.12, 0.5, 1.15].map((delta, i) => [71 + i, 27.69, 85.34 + delta, 3]) };
    const cardRows = rows.p.map(([id]) => ({ id, t: 'Item ' + id })).reverse();
    const fixture = (pending = false) => {
      const { render, actions } = simulate(os, 'en', { tiles }, { rows, cardRows, pending });
      tap(marker(render(), label => label === '6 ads here'));
      const zoomed = render();
      assert.ok(zoomed('AnimatedView', p => p.pointerEvents === 'none'));
      assert.equal(zoomed('View', p => p.testID === 'map-results'), undefined);
      assert.deepEqual(actions, []);
      tap(marker(zoomed, label => label === '4 ads here'));
      return { render, actions };
    };
    const waiting = fixture(true).render();
    assert.equal(waiting('Loading'), undefined);
    const skeleton = waiting('Skel');
    assert.ok(skeleton.h <= 110);
    const { render, actions } = fixture();
    const cards = find => find.all('Pressable', p => !!p.accessibilityHint).map(p => p.accessibilityHint);
    const find = render();
    assert.deepEqual(actions, [['cards', '71,72,73,74']]);
    assert.deepEqual(cards(find), ['Item 71', 'Item 72', 'Item 73', 'Item 74']);
    assert.ok(find('ScrollView', p => p.horizontal && p.snapToInterval));
    assert.equal(find('View', p => p.testID === 'map-results').style[1].height, skeleton.h);
    tap(marker(find, label => label === 'View ad'));
    const isolated = render();
    assert.deepEqual(cards(isolated), ['Item 74']);
    isolated('IconButton', p => p.name === 'close').onPress();
    assert.deepEqual(cards(render()), []);
    const five = simulate(os, 'en', { tiles }, { rows: { p: rows.p.slice(0, 5) }, cardRows });
    tap(marker(five.render(), label => label === '5 ads here'));
    const fiveCards = five.render();
    assert.equal(cards(fiveCards).length, 5);
    tap(marker(fiveCards, label => label === '4 ads here'));
    assert.deepEqual(cards(five.render()), ['Item 71', 'Item 72', 'Item 73', 'Item 74']);
  });
  test(os + ' keeps co-located ads accessible in batches of five at maximum zoom', () => {
    const rows = { p: Array.from({ length: 6 }, (_, i) => [71 + i, 27.69, 85.34, 3]) };
    const { actions, render } = simulate(os, 'en', { tiles }, { rows });
    let find = render();
    for (let i = 0; i < 12 && !actions.length; i++) {
      tap(marker(find, label => label === '6 ads here'));
      find = render();
    }
    assert.deepEqual(actions, [['cards', '71,72,73,74,75']]);
    find('IconButton', p => p.name === 'next').onPress();
    render();
    assert.deepEqual(actions.at(-1), ['cards', '76']);
  });
  test(os + ' respects site visibility, preserves an empty map and handles denied or out-of-area location', async () => {
    const hasMap = find => !!find('View', p => p.testID === 'ad-map');
    const off = simulate(os, 'en', { on: false }).render;
    assert.equal(hasMap(off()), false);
    assert.equal(hasMap(off(true)), false);
    assert.equal(hasMap(off('list')), false);
    const noAd = simulate(os, 'en', { tiles, on_ad: false }).render;
    assert.equal(hasMap(noAd(true)), false);
    assert.equal(hasMap(noAd('list')), true);
    const noList = simulate(os, 'en', { tiles, on_list: false }).render;
    assert.equal(hasMap(noList(true)), true);
    assert.equal(hasMap(noList('list')), false);
    const empty = simulate(os, 'en', { tiles }, { rows: { p: [], c: [] } }).render();
    assert.equal(hasMap(empty), true);
    assert.ok(empty('Text', p => p.children === 'No ads on the map yet.'));
    for (const opts of [{ access: 'denied' }, { latitude: 44 }]) {
      const { actions, render } = simulate(os, 'en', { tiles }, opts);
      const locate = render()('IconButton', p => p.name === 'locate');
      assert.deepEqual(actions, []);
      await locate.onPress();
      assert.deepEqual(actions[0], ['permission']);
      assert.equal(actions[1][0], 'toast');
      assert.match(actions[1][1], opts.access ? /turned off/ : /outside Nepal/);
      assert.equal(hasMap(render()), true);
    }
  });
}

test('Android map supports touch pan, pinch and passive ad previews without Google Maps keys', () => {
  const { render } = simulate('android', 'en');
  const initial = render();
  const drag = initial('View', p => p.onTouchStart);
  const touch = (...xs) => ({ nativeEvent: { touches: xs.map(pageX => ({ pageX, pageY: 65 })) } });
  const first = initial('Image').style.left;
  drag.onTouchStart(touch(75));
  assert.equal(drag.onMoveShouldSetResponderCapture(touch(78)), false);
  assert.equal(drag.onMoveShouldSetResponderCapture(touch(91)), true);
  drag.onResponderMove(touch(91));
  assert.notEqual(render()('Image').style.left, first);
  drag.onTouchStart(touch(50, 100));
  drag.onResponderMove(touch(20, 180));
  assert.notEqual(render()('Image').source.uri, initial('Image').source.uri);
  assert.equal(render(true)('View', p => p.onTouchStart), undefined);
});
