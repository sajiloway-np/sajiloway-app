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
    const writes = [];
    const { NotifSheet } = loadModule('src/ui/forms.js', {
      react: { ...React, useState: () => ['granted'], useEffect() {} },
      'react-native': native, './Pressable': 'Pressable', './BrandSwitch': BrandSwitch,
      './Sheet': 'Sheet', './index': { T: 'Text', Button: 'Button' }, './signInFields': {},
      '../theme': theme, '../i18n': i18n, '../api': {}, '../config': {}, '../links': {}, '../device': {},
      '../state': { TYPES, useApp: () => ({ notif, setNotifPrefs: prefs => writes.push(prefs) }) },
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
  });
}
