import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadModule } from './render-module.mjs';

const backgrounds = { light: '#f6f5f1', dark: '#0e0e0d' };

function render(os, {
  version = 26, api = true, compiled = true, reduced = false, top = 59, scheme = 'light',
  accent = false, swift = true, edge = null, control = !edge, edges,
} = {}) {
  const seen = [];
  const host = name => props => {
    const style = Object.assign({}, ...[props.style].flat(3));
    seen.push({ ...props, style, name });
    return props.children;
  };
  const modules = {
    react: reduced ? { ...React, useState: () => [true, () => {}] } : React,
    'react-native': {
      Platform: { OS: os, Version: version }, View: host('View'),
      StyleSheet: { absoluteFill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, create: style => style },
    },
    'expo-blur': { BlurView: host('Blur'), BlurTargetView: host('Target') },
    'expo-glass-effect': {
      GlassView: host('Glass'), isGlassEffectAPIAvailable: () => api, isLiquidGlassAvailable: () => compiled,
    },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top }) },
    'expo-linear-gradient': { LinearGradient: host('Tint') },
    '../theme': { getScheme: () => scheme, C: { y: '#ffdd00', bg: backgrounds[scheme] } },
  };
  if (swift) {
    const Mask = host('Mask');
    Mask.Content = host('Mask.Content');
    modules['@expo/ui/swift-ui'] = { Host: host('Host'), Rectangle: host('Rectangle'), Mask };
    modules['@expo/ui/swift-ui/modifiers'] = { foregroundStyle: style => ({ $type: 'foregroundStyle', style }) };
  }
  const { GlassLayer, GlassProvider, ScrollEdge } = loadModule('src/ui/GlassLayer.js', modules);
  const html = renderToStaticMarkup(h(GlassProvider, { edges }, h(host('Scene'), null,
    edge && h(ScrollEdge, { height: edge.bottom ? 34 : top, ...edge }),
    control && h(GlassLayer, { color: accent ? '#ffdd00' : '#141414', radius: 30, dark: !accent, interactive: true }), 'All listings')));
  assert.equal(html, 'All listings');
  return seen;
}

test('iOS glass respects runtime, compiler, palette, corner radius and Reduce Transparency', () => {
  const normal = render('ios');
  const glass = normal.find(v => v.name === 'Glass');
  assert.equal(glass.style.borderRadius, 30);
  assert.equal(glass.colorScheme, 'dark');
  assert.equal(glass.isInteractive, true);
  assert.equal(glass.pointerEvents, 'none');
  assert.match(glass.tintColor, /^#141414/);
  const plus = render('ios', { scheme: 'dark', accent: true }).find(v => v.name === 'Glass');
  assert.equal(plus.colorScheme, 'light');
  assert.match(plus.tintColor, /^#ffdd00/);
  for (const flags of [{ api: false }, { compiled: false }]) {
    const older = render('ios', flags);
    assert.deepEqual(older.map(v => v.name), ['Scene', 'Blur', 'View']);
    assert.equal(older.some(v => v.name === 'Glass'), false);
  }
  const reduced = render('ios', { reduced: true });
  assert.equal(reduced.some(v => ['Glass', 'Blur'].includes(v.name)), false);
  assert.deepEqual(reduced.map(v => v.name), ['Scene', 'View']);
  assert.equal(reduced[1].style.backgroundColor, '#141414');
});

test('the iOS glass provider never inserts a window-wide background or blur', () => {
  for (const scheme of ['light', 'dark']) for (const top of [0, 20, 44, 59, 62]) {
    for (const settings of [{}, { reduced: true }, { version: 18, api: false }]) {
      const views = render('ios', { ...settings, top, scheme, control: false });
      assert.deepEqual(views.map(v => v.name), ['Scene']);
    }
  }
});

function checkFade(colors, start, end, bottom) {
  assert.deepEqual(start, { x: 0.5, y: bottom ? 1 : 0 });
  assert.deepEqual(end, { x: 0.5, y: bottom ? 0 : 1 });
  const alpha = colors.map(color => {
    assert.match(color, /^#[\da-f]{6}([\da-f]{2})?$/i);
    return color.length === 7 ? 255 : parseInt(color.slice(7), 16);
  });
  assert.ok(alpha[0] > 0);
  assert.equal(alpha.at(-1), 0);
  assert.ok(alpha.every((value, i) => !i || value <= alpha[i - 1]));
}

test('the fade stops before the control row and disappears when there is no edge space', () => {
  for (const os of ['ios', 'android']) for (const bottom of [false, true]) {
    for (const height of [0, 12, 20, 24, 34, 44, 59, 62]) {
      const views = render(os, { edge: { bottom, height } });
      if (height === 0) {
        assert.deepEqual(views.map(v => v.name), ['Scene']);
        continue;
      }
      const frame = views.find(v => v.name === 'View').style;
      assert.deepEqual(frame, {
        position: 'absolute', left: 0, right: 0, overflow: 'hidden',
        [bottom ? 'bottom' : 'top']: 0, height,
      });
    }
  }
});

test('iOS masks the native material and fades its matching tint inward at both edges', () => {
  for (const bottom of [false, true]) for (const scheme of ['light', 'dark']) {
    const views = render('ios', { scheme, edge: { bottom } });
    const view = name => views.find(v => v.name === name);
    assert.equal(view('View').pointerEvents, 'none');
    assert.equal(view('View').accessibilityElementsHidden, true);
    assert.equal(view('Host').colorScheme, scheme);
    assert.equal(view('Host').ignoreSafeArea, 'all');
    assert.ok(view('Mask'));
    const material = view('Rectangle').modifiers[0].style;
    assert.equal(material.type, 'material');
    const mask = view('Mask.Content').children.props.modifiers[0].style;
    assert.equal(mask.type, 'linearGradient');
    checkFade(mask.colors, mask.startPoint, mask.endPoint, bottom);
    const { colors, start, end } = view('Tint');
    assert.ok(colors.every(color => color.startsWith(backgrounds[scheme])));
    checkFade(colors, start, end, bottom);
  }
});

test('both edges are translucent in either theme unless Reduce Transparency is enabled', () => {
  for (const bottom of [false, true]) for (const scheme of ['light', 'dark']) {
    const opacity = (os, options = {}) => {
      const views = render(os, { ...options, scheme, edge: { bottom } });
      return views.find(v => v.name === 'Tint').colors.map(color => parseInt(color.slice(7), 16));
    };
    const material = opacity('ios');
    const fallback = opacity('android');
    const reduced = opacity('ios', { reduced: true });
    assert.deepEqual(opacity('ios', { swift: false }), fallback);
    assert.equal(reduced[0], 255);
    assert.ok(material[0] <= 128 && fallback[0] <= 210);
    if (!bottom) assert.ok(fallback[2] >= 190, 'protect status icons over scrolling text');
    for (const [i, alpha] of material.slice(0, -1).entries()) {
      assert.ok(alpha > 0 && alpha < fallback[i] && fallback[i] < reduced[i]);
    }
  }
});

test('light edges fade sooner without changing the dark or accessibility gradients', () => {
  const alphas = colors => colors.map(color => color.slice(-2));
  for (const bottom of [false, true]) {
    const layers = (os, options = {}) => {
      const views = render(os, { edge: { bottom }, ...options });
      const mask = views.find(v => v.name === 'Mask.Content');
      return {
        tint: alphas(views.find(v => v.name === 'Tint').colors),
        mask: mask && alphas(mask.children.props.modifiers[0].style.colors),
      };
    };
    assert.deepEqual(layers('ios'), {
      tint: ['36', '26', '15', '08', '00'], mask: ['e6', 'c9', 'a0', '50', '00'],
    });
    assert.deepEqual(layers('ios', { scheme: 'dark' }), {
      tint: ['66', '4d', '2b', '10', '00'], mask: ['ff', 'fa', 'e6', '99', '00'],
    });
    assert.deepEqual(layers('android').tint, bottom
      ? ['94', '7c', '50', '21', '00'] : ['c6', 'c2', 'be', '48', '00']);
    assert.deepEqual(layers('ios', { reduced: true }).tint, ['ff', 'fa', 'dd', '89', '00']);
  }
});

test('white information pages use the softer light edge even in dark mode', () => {
  const views = render('ios', { scheme: 'dark', edge: { lightSurface: true } });
  assert.equal(views.find(v => v.name === 'Host').colorScheme, 'light');
  const light = render('ios', { edge: {} }).find(v => v.name === 'Tint').colors;
  assert.deepEqual(views.find(v => v.name === 'Tint').colors, light.map(color => '#ffffff' + color.slice(-2)));
});

function edgeLayers(os, bottom, edges, options = {}) {
  const views = render(os, { ...options, edge: { bottom }, edges });
  const tint = views.find(v => v.name === 'Tint');
  const mask = views.find(v => v.name === 'Mask.Content');
  return {
    tint: tint?.colors, spread: tint?.locations,
    mask: mask?.children.props.modifiers[0].style.colors,
    material: views.find(v => v.name === 'Rectangle')?.modifiers[0].style.material,
  };
}

test('WordPress edges default independently and never change floating control styling', () => {
  const defaults = { blur: 50, transparency: 50 };
  const off = { blur: 0, transparency: 100 };
  for (const os of ['ios', 'android']) for (const bottom of [false, true]) {
    const side = bottom ? 'bottom' : 'top';
    const original = edgeLayers(os, bottom);
    for (const input of [defaults, {}, null, { blur: 'bad', transparency: null }, { blur: NaN, transparency: false }]) {
      assert.deepEqual(edgeLayers(os, bottom, { [side]: input }), original);
    }
    const edges = { [side]: off };
    assert.deepEqual(render(os, { edges, edge: { bottom } }).map(v => v.name), ['Scene']);
    assert.deepEqual(edgeLayers(os, !bottom, edges), edgeLayers(os, !bottom));
    assert.deepEqual(render(os, { edges }).map(v => v.style), render(os).map(v => v.style));
  }
  assert.deepEqual(edgeLayers('ios', false, { top: off }, { reduced: true }),
    edgeLayers('ios', false, undefined, { reduced: true }));
});

test('blur and transparency vary separately for each edge in both themes', () => {
  for (const bottom of [false, true]) for (const scheme of ['light', 'dark']) {
    const side = bottom ? 'bottom' : 'top';
    const layer = (os, blur, transparency) => edgeLayers(os, bottom, { [side]: { blur, transparency } }, { scheme });
    for (const os of ['ios', 'android']) {
      const base = layer(os, 50, 50);
      const softer = layer(os, 15, 50);
      const stronger = layer(os, 100, 50);
      const lighter = layer(os, 50, 80);
      const alpha = effect => parseInt(effect.tint[0].slice(-2), 16);
      assert.ok(alpha(lighter) < alpha(base) && alpha(base) < alpha(layer(os, 50, 0)));
      assert.deepEqual(lighter.mask, base.mask);
      assert.deepEqual(lighter.spread, base.spread);
      assert.deepEqual(softer.tint, stronger.tint);
      assert.deepEqual(layer(os, -12, 150), layer(os, 0, 100));
      if (os === 'ios') {
        assert.equal(base.material, 'thin');
        assert.equal(softer.material, 'ultraThin');
        assert.equal(stronger.material, 'thick');
        assert.notDeepEqual(softer.mask, stronger.mask);
        assert.equal(layer(os, 0, 50).mask, undefined);
        assert.deepEqual(layer(os, 50, 100).mask, base.mask);
        assert.equal(layer(os, 50, 100).tint, undefined);
      } else {
        assert.ok(softer.spread[2] < base.spread[2] && base.spread[2] < stronger.spread[2]);
        assert.deepEqual(stronger, edgeLayers('ios', bottom, { [side]: { blur: 100 } }, { scheme, swift: false }));
      }
    }
  }
});

test('Reduce Transparency and missing SwiftUI use only a fading tint', () => {
  for (const options of [{ reduced: true }, { swift: false }]) for (const bottom of [false, true]) {
    const views = render('ios', { ...options, edge: { bottom } });
    assert.deepEqual(views.map(v => v.name), ['Scene', 'View', 'Tint']);
    const { colors, start, end } = views.at(-1);
    checkFade(colors, start, end, bottom);
  }
});

test('Android protects clock and menu contrast with a theme gradient only, web stays clear', () => {
  for (const bottom of [false, true]) for (const scheme of ['light', 'dark']) {
    const views = render('android', { scheme, edge: { bottom } });
    assert.deepEqual(views.map(v => v.name), ['Scene', 'View', 'Tint']);
    const { colors, start, end } = views.at(-1);
    assert.ok(colors.every(color => color.startsWith(backgrounds[scheme])));
    checkFade(colors, start, end, bottom);
    assert.deepEqual(render('web', { edge: { bottom } }).map(v => v.name), ['Scene']);
  }
});

test('Android does not add a blur target, a status strip or an opaque fallback over a page', () => {
  for (const version of [30, 31, 35]) for (const scheme of ['light', 'dark']) {
    for (const top of [0, 24, 44, 62]) {
      const views = render('android', { version, scheme, top, control: false });
      assert.deepEqual(views.map(v => v.name), ['Scene']);
    }
  }
});

test('Android and web paint only the control with its original color and radius', () => {
  for (const os of ['android', 'web']) {
    const views = render(os, { version: 35 });
    assert.deepEqual(views.map(v => v.name), ['Scene', 'View']);
    assert.equal(views[1].style.backgroundColor, '#141414');
    assert.equal(views[1].style.borderRadius, 30);
    assert.equal(views[1].pointerEvents, 'none');
  }
});
