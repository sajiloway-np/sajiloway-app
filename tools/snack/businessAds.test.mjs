import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadModule } from './render-module.mjs';

const helpers = loadModule('src/businessAds.js', {});
const { featuredCount, listingRows, otherFeatured, rotationMs } = helpers;
const ads = n => Array.from({ length: n }, (_, i) => ({ id: i + 1 }));

function positions(n, cols, total = n, enabled = true) {
  const rows = listingRows(ads(n), cols, total, enabled);
  const shown = [], banners = [];
  for (const row of rows) {
    if (row.banner) banners.push(shown.length);
    else shown.push(...row.ads);
  }
  assert.deepEqual(shown, ads(n));
  assert.equal(new Set(rows.map(row => row.k)).size, rows.length);
  return banners;
}

test('WordPress midpoints follow complete rows and the actual final page size', () => {
  assert.deepEqual(positions(0, 2), []);
  assert.deepEqual(positions(1, 2), [1]);
  assert.deepEqual(positions(2, 2), [2]);
  assert.deepEqual(positions(5, 2), [2]);
  assert.deepEqual(positions(12, 2), [6]);
  assert.deepEqual(positions(16, 2), [8]);
  assert.deepEqual(positions(24, 3), [12]);
  assert.deepEqual(positions(1, 1), [1]);
  assert.deepEqual(positions(7, 1), [3]);
  assert.deepEqual(positions(10, 1), [5]);
  assert.deepEqual(positions(22, 1), [5, 15, 21]);
  assert.deepEqual(positions(32, 2, 32, false), []);
});

test('loading another API page never relocates existing placements or counts them as classifieds', () => {
  assert.deepEqual(positions(20, 2, 48), [8]);
  assert.deepEqual(positions(40, 2, 48), [8, 24, 40]);
  assert.deepEqual(positions(48, 2, 48), [8, 24, 40]);
  assert.deepEqual(positions(48, 1, 48), [5, 15, 25, 35, 44]);
  assert.deepEqual(positions(20, 2), [8, 18]);
});

test('featured classifieds follow the site flag and exclude the open listing from up to eight other ads', () => {
  assert.equal(featuredCount({ featured: false }), 0);
  assert.equal(featuredCount({ featured: true, featured_max: 4 }), 4);
  assert.equal(featuredCount(), 8);
  assert.deepEqual(otherFeatured(ads(12), '3').map(ad => ad.id), [1, 2, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(otherFeatured(ads(1), 1), []);
});

test('rotation preserves the dashboard limits, default, and manual-only mode', () => {
  const items = ads(3);
  assert.equal(rotationMs({ items }), 7000);
  assert.equal(rotationMs({ items, fx: 'fade', interval: 2 }), 2000);
  assert.equal(rotationMs({ items, fx: 'slide', interval: 180 }), 120000);
  assert.equal(rotationMs({ items, fx: 'off' }), 0);
  assert.equal(rotationMs({ items: ads(1) }), 0);
  assert.equal(rotationMs(undefined), 0);
});

for (const OS of ['ios', 'android', 'web']) {
  test(OS + ' renders all mobile slots, never tracks a render as a click and opens a single original URL per press', async () => {
    const clicks = [], cards = [], dots = [];
    const view = ({ children }) => children;
    const { default: BusinessAd, openBusinessAd } = loadModule('src/ui/BusinessAd.js', {
      react: React, '../businessAds': helpers, '../navigator': { useNavigation: () => 'nav' },
      '../theme': { C: {}, shadow: () => ({}) },
      '../links': { follow: (nav, url) => clicks.push([nav, url]) },
      'expo-web-browser': { openBrowserAsync: async url => clicks.push(['sheet', url]) },
      'react-native': { Platform: { OS }, View: view, ScrollView: view,
        Animated: { View: view, Value: class {} }, StyleSheet: { create: x => x },
        Linking: { openURL: async url => clicks.push(['browser', url]) } },
      './Pressable': props => { dots.push(props); return null; },
      './index': { BannerCard: props => { cards.push(props); return props.item.title; } },
    });
    const paid = { type: 'banner', title: 'Sponsor', link: 'https://site.test/wp-json/umc/v1/banners/52/click' };
    const fallback = { type: 'advertise', title: 'Advertise', link: '/advertise/' };
    const render = (name, items) => renderToStaticMarkup(h(BusinessAd, {
      name, placement: { items, fx: 'off' }, active: true, width: 335,
    }));
    for (const [name, ratio] of Object.entries({
      home_slides: 16 / 9, ad_square: 1, listings_square: 1, listings_banner: 16 / 10, ad_banner: 16 / 10,
    })) {
      assert.equal(render(name, []), '');
      assert.equal(render(name, [paid]), 'Sponsor');
      assert.equal(cards.at(-1).ratio, ratio);
    }
    assert.equal(render('home_slides', [paid, fallback]), 'SponsorAdvertise');
    assert.deepEqual(dots.map(dot => dot.accessibilityLabel), ['1 / 2', '2 / 2']);
    assert.deepEqual(clicks, []);
    await cards.at(-2).onPress();
    await cards.at(-1).onPress();
    const plain = 'https://site.test/?rest_route=%2Fumc%2Fv1%2Fbanners%2F3%2Fclick';
    await openBusinessAd('nav', { ...paid, link: plain });
    await openBusinessAd('nav', { ...paid, newTab: true });
    const target = OS === 'web' ? 'browser' : 'sheet';
    assert.deepEqual(clicks, [[target, paid.link], ['nav', fallback.link], [target, plain], ['browser', paid.link]]);
  });
}
