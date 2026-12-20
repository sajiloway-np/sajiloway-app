import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadModule } from './render-module.mjs';

const view = ({ children }) => children;
const blank = () => null;
const i18n = loadModule('src/i18n.js', {});
const businessAds = loadModule('src/businessAds.js', {});

for (const OS of ['ios', 'android', 'web']) {
  test(OS + ' shows the listings controls and loader before the first response without building hidden pickers', () => {
    const controls = [];
    const action = ({ label, title, testID, children }) => {
      controls.push(label || title || testID);
      return children;
    };
    const hidden = () => assert.fail('An unopened sheet did work before the first frame');
    const FlatList = ({ initialNumToRender, maxToRenderPerBatch, ListHeaderComponent, ListEmptyComponent }) => {
      assert.ok(initialNumToRender > 0 && initialNumToRender <= 5);
      assert.ok(maxToRenderPerBatch > 0 && maxToRenderPerBatch <= 5);
      return h(React.Fragment, null, ListHeaderComponent, ListEmptyComponent);
    };
    const { default: Listings } = loadModule('src/screens/Listings.js', {
      react: React, 'react-native': {
        Platform: { OS }, View: view, FlatList, ScrollView: view, TextInput: action,
        StyleSheet: { create: x => x }, useWindowDimensions: () => ({ width: 390 }),
      },
      '../ui/Pressable': action, '../ui/usePullRefresh': { usePullRefresh: () => ({}) },
      '../theme': { C: {}, getScheme: () => 'light', shadow: blank }, '../fonts': { ff: blank }, '../i18n': i18n,
      '../cache': { useData: () => ({}) }, '../nav': {}, '../device': {}, '../links': {},
      '../state': { useApp: () => ({ lang: 'en', config: { tutorial: 'video.mp4' } }) },
      '../data': { useCategories: () => ({ list: [], locs: [{ id: 1, parent: 0 }], locChildren: hidden }) },
      '../ui': {
        T: view, Chip: action, Button: action, StackBack: blank, Icon: blank, useBottomGap: () => 100,
        CardSkel: () => 'placeholder', Loading: ({ compact }) => compact ? 'wing-loader' : null,
      },
      '../ui/BusinessAd': blank, '../businessAds': businessAds, '../ui/Sheet': hidden, '../ui/VideoSheet': hidden,
      '../ui/ChoiceSheet': hidden, '../ui/TreePicker': hidden, '../ui/tutorialSource': {}, '../ui/systemDialogs': {},
      '../ui/TopBar': { __esModule: true, default: ({ heading }) => heading, TopBtn: blank, useTopGap: () => 70 },
      '../navigator': { SceneBody: view }, './ListingMap': {}, '../ui/RecentAds': blank,
      '../ui/GlassLayer': { GlassLayer: blank }, '../haptics': { useGlassSelection: blank },
      '../ui/useSegmentSwipe': blank,
    });
    const html = renderToStaticMarkup(h(Listings, { route: { params: {} }, navigation: {} }));
    assert.match(html, /All listings/);
    assert.match(html, /wing-loader/);
    assert.equal(html.match(/placeholder/g)?.length, 4);
    for (const label of ['Post a free ad', 'Play tutorial', 'listings-search', 'listings-location',
      'listings-near', 'listings-map', 'Filters', 'Newest']) assert.ok(controls.includes(label), label);
  });
}
