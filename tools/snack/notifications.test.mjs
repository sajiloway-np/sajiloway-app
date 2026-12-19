import test from 'node:test';
import { strict as assert } from 'node:assert';
import React from 'react';
import { loadModule } from './render-module.mjs';

const i18n = loadModule('src/i18n.js', {});
const TYPES = ['chat', 'my_ads', 'comments', 'saved', 'near', 'news'];

for (const OS of ['ios', 'android', 'web']) {
  test(OS + ' centers all notification switches beside wrapping labels and changes only the selected preference', () => {
    const native = { View: 'View', Switch: 'Switch', Platform: { OS, select: choices => choices[OS] } };
    const theme = { C: { y: '#ffdd00', line2: '#cccccc' } };
    const { default: BrandSwitch } = loadModule('src/ui/BrandSwitch.js', {
      react: React, 'react-native': native, '../theme': theme,
    });
    const notif = Object.fromEntries(TYPES.map((key, i) => [key, i % 2 === 0]));
    const config = { push: { enabled: true } };
    const writes = [];
    const { NotifSheet } = loadModule('src/ui/forms.js', {
      react: { ...React, useState: () => ['granted'], useEffect() {} },
      'react-native': native, './Pressable': 'Pressable', './BrandSwitch': BrandSwitch,
      './Sheet': 'Sheet', './index': { T: 'Text', Button: 'Button' }, './signInFields': {},
      '../theme': theme, '../i18n': i18n, '../api': {}, '../config': {}, '../links': {}, '../device': {},
      '../state': { TYPES, useApp: () => ({ config, notif, setNotifPrefs: prefs => writes.push(prefs) }) },
    });
    for (const lang of ['en', 'ne']) {
      i18n.setLang(lang);
      const sheet = NotifSheet({ open: true, onClose() {} });
      const rows = React.Children.toArray(sheet.props.children).filter(node => node.type === 'View');
      assert.equal(rows.length, TYPES.length);
      rows.forEach(({ props }, i) => {
        const [label, control] = props.children;
        const sw = BrandSwitch(control.props).props;
        const key = TYPES[i];
        assert.equal(props.style.flexDirection, 'row');
        assert.equal(props.style.alignItems, 'center');
        assert.equal(label.props.style.flex, 1);
        assert.equal(label.props.lines, undefined);
        // On iOS the native switch sets its own alignment, overriding alignItems.
        assert.equal(sw.style.alignSelf, 'center');
        assert.equal(sw.style.flexShrink, 0);
        assert.equal(sw.accessibilityLabel, label.props.children);
        assert.equal(/[ऀ-ॿ]/.test(sw.accessibilityLabel), lang === 'ne');
        assert.equal(sw.trackColor.true, theme.C.y);
        assert.equal(sw.value, notif[key]);
        sw.onValueChange(!sw.value);
        assert.deepEqual(writes.pop(), { ...notif, [key]: !notif[key] });
        assert.equal(writes.length, 0);
      });
    }
    config.push.enabled = false;
    assert.equal(NotifSheet({ open: true, onClose() {} }), null);
  });
}

function find(node, match) {
  if (!React.isValidElement(node)) return null;
  if (match(node)) return node;
  for (const child of React.Children.toArray(node.props.children)) {
    const found = find(child, match);
    if (found) return found;
  }
  return null;
}

for (const OS of ['ios', 'android']) {
  test(OS + ' onboarding skips disabled push in both directions and leaves enabled prompts intact', async () => {
    const config = { push: { enabled: false } };
    let step = 1;
    const writes = [];
    const { default: Welcome } = loadModule('src/screens/Onboarding.js', {
      react: { ...React, useEffect() {}, useMemo: () => ({}), useCallback: fn => fn,
        useState(initial) {
          if (initial === 0) return [step, n => { step = n; }];
          if (typeof initial === 'function') return [{ setValue() {}, interpolate() {} }];
          return [initial, () => {}];
        } },
      'react-native': { Platform: { OS }, StyleSheet: { create: x => x }, useWindowDimensions: () => ({ width: 375 }),
        Animated: { View: 'Animated' }, View: 'View', ScrollView: 'ScrollView' },
      'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) },
      'expo-image': { Image: 'Image' }, '../ui/usePullRefresh': { usePullRefresh: () => ({}) },
      '../ui/KeyboardFrame': 'KeyboardFrame', '../ui/useSegmentSwipe': () => ({}), '../ui/Pressable': 'Pressable',
      '../haptics': { useGlassSelection: () => () => {} }, '../theme': { C: {} }, '../i18n': { t: key => key },
      '../state': { useApp: () => ({ config, lang: 'en' }) }, '../device': {},
      '../storage': { set: key => writes.push(key) }, '../ui': { T: 'Text', Button: 'Button', Icon: 'Icon' },
      '../ui/TopBar': { TopBtn: 'TopBtn', TopPill: 'TopPill' }, './Login': { LoginBody: 'LoginBody' }, '../swipeBack': {},
    });
    const countDots = () => find(Welcome(), e => e.props.testID === 'welcome-progress').props.children.length;
    const skip = () => find(Welcome(), e => e.props.title === 'Not now').props.onPress();
    assert.equal(countDots(), 3);
    await skip();
    assert.equal(step, 3);
    assert.ok(find(Welcome(), e => e.type === 'LoginBody'));
    find(Welcome(), e => e.props.label === 'Back').props.onPress();
    assert.equal(step, 1);
    assert.deepEqual(writes, ['asked_loc']);
    config.push.enabled = true;
    assert.equal(countDots(), 4);
    await skip();
    assert.equal(step, 2);
    assert.ok(find(Welcome(), e => e.props.title === 'Turn on notifications'));
    config.push.enabled = false;
    Welcome();
    assert.equal(step, 3);
  });
}
