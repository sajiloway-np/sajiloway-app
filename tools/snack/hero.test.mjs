import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadModule } from './render-module.mjs';

for (const os of ['ios', 'android', 'web']) {
  test(os + ' renders localized app-only slides, skips missing art and opens only enabled destinations', () => {
    const controls = [], images = [], visits = [], effects = [];
    const view = ({ children }) => children;
    const haptics = loadModule('src/haptics.js', {
      react: React, 'react-native': { Platform: { OS: os } }, 'expo-haptics': {},
    });
    const { default: Hero, heroSlides } = loadModule('src/ui/HomeHero.js', {
      react: React, '../theme': { C: { y: '#ffdd00', yInk: '#141414', bg: '#ffffff' } },
      '../haptics': haptics, '../i18n': { t: label => label },
      '../links': { follow: (nav, link) => visits.push([nav, link]) },
      './index': { T: view }, './Pressable': props => { controls.push(props); return props.children; },
      'expo-linear-gradient': { LinearGradient: view },
      'expo-image': { Image: props => { images.push(props); return null; } },
      'react-native': {
        Platform: { OS: os }, View: view, StyleSheet: { create: s => s },
        Animated: { Value: class { interpolate() { return 1; } },
          multiply: () => 0, View: view, ScrollView: view, event: () => () => {} },
      },
    });
    const first = { title: 'तपाईंको रोजाइ', subtitle: 'आज', button: 'हेर्नुहोस्',
      image: 'https://example.test/home.webp', link: 'https://example.test/map/', text_color: 'light', animation: 'slide' };
    const second = { ...first, title: 'More', link: 'javascript:void(0)', button: 'Unused' };
    for (const disabled of [undefined, null, {}, { slides: [] }, { image: 'file:///private' }])
      assert.deepEqual(heroSlides(disabled), []);
    assert.equal(heroSlides({ slides: Array(9).fill(first) }).length, 5);
    assert.deepEqual(heroSlides(first), [first]);
    const slides = heroSlides({ ...first, slides: [{}, first, second] });
    assert.equal(slides.length, 2);
    const markup = renderToStaticMarkup(h(haptics.TapFeedback.Provider, { value: () => effects.push(1) },
      h(Hero, { slides, width: 320, top: 113, active: true, navigation: 'navigation' })));
    assert.ok(markup.includes(first.title + first.subtitle + first.button));
    assert.ok(!markup.includes('Unused'));
    assert.equal(images.length, 2);
    assert.ok(images.every(art => art.contentFit === 'cover'));
    const links = controls.filter(item => item.accessibilityRole === 'link');
    assert.equal(links.length, 1);
    assert.equal(effects.length + visits.length, 0);
    links[0].onPress();
    assert.deepEqual(visits, [['navigation', first.link]]);
    assert.equal(effects.length, 1);
    const dots = controls.filter(item => item.accessibilityRole === 'button');
    assert.equal(dots.length, 2);
    dots[0].onPress();
    assert.equal(effects.length, 1);
    dots[1].onPress();
    assert.equal(effects.length, 2);
    assert.equal(visits.length, 1);
  });
}
