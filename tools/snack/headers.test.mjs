import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import React, { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import * as layout from '../../src/ui/headerLayout.js';
import * as i18n from '../../src/i18n.js';

// Render the app's JSX against simple host elements. The renderer checks the
// actual heading and button trees, while the sizing checks below exercise
// both the initial measurement and the final iOS margins.
const source = readFileSync(new URL('../../src/ui/TopBar.js', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: {
  jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
} });

function header(os, route, tap = null, top = 59) {
  const controls = [];
  const frames = [];
  const navigation = { goBack() {} };
  const view = ({ children, accessibilityRole, accessibilityLabel, onPress, style }) => {
    if (style) frames.push(Object.assign({}, ...[style].flat(Infinity)));
    if (accessibilityRole === 'button') controls.push({ label: accessibilityLabel, onPress });
    return accessibilityRole === 'header' ? h('h1', null, children) : children;
  };
  const modules = {
    react: React, './Pressable': view, './headerLayout': layout, '../i18n': i18n,
    'react-native': { Platform: { OS: os }, StyleSheet: { create: styles => styles, flatten: style => Array.isArray(style) ? Object.assign({}, ...style) : style }, View: view },
    '../haptics': { TapFeedback: React.createContext(tap) },
    './GlassLayer': { GlassLayer: () => null },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top, left: 0, right: 0 }) },
    '../navigator': { useRoute: () => route, useNavigation: () => navigation },
    '../theme': { C: {}, getScheme: () => 'light' },
    './index': { Glass: view, T: view, Icon: () => null },
  };
  const exports = {};
  runInNewContext(outputText, { exports, require: id => modules[id] });
  const { default: TopBar, TopBtn, TopPill } = exports;
  return {
    controls, frames, navigation, TopBtn, TopPill,
    render: (props, ...children) => renderToStaticMarkup(h(TopBar, props, ...children)),
  };
}

for (const os of ['ios', 'android', 'web']) {
  test(os + ' keeps the status space and the full-width header row transparent', () => {
    for (const top of [0, 24, 44, 59, 62]) {
      const { frames, TopBtn, render } = header(os, { name: 'tab_listings' }, null, top);
      render({ heading: 'All listings', twoLines: true }, h(TopBtn, { name: 'heart' }));
      const fullWidth = frames.filter(frame => frame.top === 0 && frame.left === 0 && frame.right === 0);
      assert.equal(fullWidth.length, 1, 'no overlay in the system status area');
      const row = frames.find(frame => frame.width === '100%' && frame.flexDirection === 'row');
      assert.equal(fullWidth[0].paddingTop, top);
      assert.ok(row);
      for (const frame of [fullWidth[0], row]) {
        assert.equal(frame.backgroundColor ?? 'transparent', 'transparent');
        assert.equal(frame.borderBottomWidth ?? 0, 0);
      }
    }
  });

  test(os + ' gives feedback on Back and language only', () => {
    let taps = 0;
    const selected = [];
    const { controls, TopBtn, render } = header(os, { name: 'tab_home' }, () => taps++);
    render({},
      h(TopBtn, { name: 'back', onPress: () => selected.push('back') }),
      h(TopBtn, { name: 'search', onPress: () => selected.push('search') }),
      h(TopBtn, { name: 'bell', onPress: () => selected.push('bell') }),
      h(TopBtn, { text: 'ने', onPress: () => selected.push('ne') }),
      h(TopBtn, { text: 'EN', onPress: () => selected.push('en') }));
    for (const action of controls) action.onPress();
    assert.deepEqual(selected, ['back', 'search', 'bell', 'ne', 'en']);
    assert.equal(taps, 3);
  });

  test(os + ' keeps the translated listing title, count, and Saved action together', () => {
    for (const lang of ['en', 'ne']) {
      i18n.setLang(lang);
      const title = i18n.t('All listings');
      const count = i18n.t('%s ads available', 12);
      const { controls, TopBtn, render } = header(os, { name: 'tab_listings' });
      const html = render({ heading: h('div', null, title, count), twoLines: true },
        h(TopBtn, { name: 'heart', label: i18n.t('Saved ads') }));
      assert.equal(html, '<h1><div>' + title + count + '</div></h1>');
      assert.deepEqual(controls.map(c => c.label), [i18n.t('Saved ads')]);
    }
  });

  test(os + ' nested My ads has one Back, the heading and both actions', () => {
    for (const lang of ['en', 'ne']) {
      i18n.setLang(lang);
      const { controls, TopBtn, render } = header(os, { name: 'S_myads', params: { stacked: 1 } });
      const onBack = () => {};
      const title = i18n.t('My ads');
      const html = render({ heading: h('span', null, title), onBack },
        h(TopBtn, { name: 'help', label: 'Support' }), h(TopBtn, { name: 'plus', label: 'Post' }));
      assert.equal(html, '<h1><span>' + title + '</span></h1>');
      assert.deepEqual(controls.map(c => c.label), [i18n.t('Back'), 'Support', 'Post']);
      assert.equal(controls[0].onPress, onBack);
    }
  });

  test(os + ' preserves the Home profile button and adds Back only on pushed pages', () => {
    i18n.setLang('en');
    for (const stacked of [false, true]) {
      const { controls, TopPill, render } = header(os, { name: stacked ? 'S_home' : 'tab_home', params: { stacked } });
      assert.equal(render({}, h(TopPill, { label: 'Profile', onPress() {} }, 'Name')), 'Name');
      assert.deepEqual(controls.map(c => c.label), stacked ? ['Back', 'Profile'] : ['Profile']);
    }
    for (const name of ['Saved', 'S_saved', 'S_settings', 'S_listings', 'S_search', 'S_map']) {
      const { controls, navigation, render } = header(os, { name, params: { stacked: name !== 'Saved' } });
      render({ heading: 'Page' });
      const inline = os === 'web' && name !== 'Saved';
      assert.deepEqual(controls.map(c => c.onPress), inline ? [] : [navigation.goBack]);
    }
  });
}

test('iOS keeps the centered title clear of controls, including a narrow two-action page', () => {
  for (const width of [320, 360, 375, 390, 430, 768]) {
    for (const [left, right] of [[0, 0], [0, 46], [46, 0], [46, 46], [46, 100]]) {
      // TopBar has 14pt outer insets, two 8pt gaps and 46pt button circles.
      const available = Math.min(width, 760) - 2 * (14 + 8) - left - right;
      for (const [lang, minimum] of [['en', 96], ['ne', 128]]) {
        const { marginLeft = 0, marginRight = 0 } = layout.titleMargins(left, right, available, lang);
        assert.ok(available - marginLeft - marginRight >= minimum);
        if (available - Math.abs(left - right) >= minimum) assert.equal(left + marginLeft, right + marginRight);
        assert.deepEqual(layout.titleMargins(left, right, 0, lang), left < right ? { marginLeft: 0 } : { marginRight: 0 });
      }
    }
  }
});
