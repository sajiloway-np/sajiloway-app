import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadModule } from './render-module.mjs';

function render(os, { version = 26, api = true, compiled = true, reduced = false, top = 59, scheme = 'light', accent = false } = {}) {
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
    '../theme': { getScheme: () => scheme, C: { y: '#ffdd00', bg: '#f6f5f1', glass: 'translucent', glassSolid: 'fallback' } },
  };
  const { GlassLayer, StatusBlur } = loadModule('src/ui/GlassLayer.js', modules);
  const html = renderToStaticMarkup(h(StatusBlur, null, h(host('Scene'), null,
    h(GlassLayer, { color: accent ? '#ffdd00' : '#141414', radius: 30, dark: !accent, interactive: true }), 'All listings')));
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
    assert.equal(older.filter(v => v.name === 'Blur').length, 2);
    assert.equal(older.some(v => v.name === 'Glass'), false);
  }
  const reduced = render('ios', { reduced: true });
  assert.equal(reduced.some(v => ['Glass', 'Blur'].includes(v.name)), false);
  assert.equal(reduced.at(-1).style.backgroundColor, '#f6f5f1');
  assert.equal(reduced[1].style.backgroundColor, '#141414');
});

test('status blur follows safe insets, after the scrollable content, without intercepting taps', () => {
  for (const scheme of ['light', 'dark']) for (const top of [0, 20, 44, 59, 62]) {
    const views = render('ios', { top, scheme });
    const status = views.find(v => v.style.height === top);
    if (top === 0) {
      assert.equal(status, undefined);
      assert.equal(views.some(v => v.name === 'Blur'), false);
      continue;
    }
    assert.equal(status.style.position, 'absolute');
    assert.equal(status.style.top, 0);
    assert.equal(status.pointerEvents, 'none');
    assert.equal(status.accessible, false);
    assert.ok(views.indexOf(status) > views.findIndex(v => v.name === 'Scene'));
    assert.equal(views.find(v => v.name === 'Blur').tint, scheme);
  }
});

test('Android targets the app scene on API 31+, older phones and the web retain their fallbacks', () => {
  for (const version of [31, 35]) {
    const views = render('android', { version });
    const blur = views.find(v => v.name === 'Blur');
    assert.equal(views[0].name, 'Target');
    assert.ok(views[0].ref);
    assert.equal(blur.blurTarget, views[0].ref);
    assert.equal(blur.blurMethod, 'dimezisBlurViewSdk31Plus');
    assert.equal(views.some(v => v.name === 'Glass'), false);
  }
  const older = render('android', { version: 30 });
  assert.equal(older.some(v => ['Blur', 'Target'].includes(v.name)), false);
  assert.equal(older.at(-1).style.backgroundColor, 'fallback');
  assert.deepEqual(render('web').map(v => v.name), ['Scene', 'View']);
});
