import test from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Buffer } from 'node:buffer';
import React from 'react';
import { loadModule } from './render-module.mjs';

const resolve = createRequire(import.meta.url).resolve;
// Compare UIKit names to the actual font table. Expo runtime aliases aren't
// PostScript names and caused invisible selected labels in the iOS filters.
function postScriptName(face) {
  const file = resolve('@expo-google-fonts/geom/' + face + '/Geom_' + face + '.ttf');
  const font = readFileSync(file);
  for (let i = 0; i < font.readUInt16BE(4); i++) {
    const table = 12 + 16 * i;
    if (font.toString('ascii', table, table + 4) !== 'name') continue;
    const start = font.readUInt32BE(table + 8);
    const strings = start + font.readUInt16BE(start + 4);
    for (let j = 0; j < font.readUInt16BE(start + 2); j++) {
      const rec = start + 6 + 12 * j;
      if (font.readUInt16BE(rec) !== 3 || font.readUInt16BE(rec + 6) !== 6) continue;
      const offset = strings + font.readUInt16BE(rec + 10);
      return Buffer.from(font.subarray(offset, offset + font.readUInt16BE(rec + 8))).swap16().toString('utf16le');
    }
  }
  throw Error('Missing PostScript name in ' + face);
}

function device(os, scheme, loaded = true) {
  const effects = [], changes = [];
  const dimensions = { width: 390, fontScale: 1 };
  const rn = {
    Platform: { OS: os, Version: 35 }, StyleSheet: { create: s => s, flatten: s => s },
    View: 'View', Pressable: 'Pressable', useWindowDimensions: () => dimensions,
    PanResponder: { create: handlers => ({ panHandlers: handlers }) },
  };
  const theme = loadModule('src/theme.js', { 'react-native': rn, './fonts': {} });
  theme.applyScheme(scheme);
  const haptics = loadModule('src/haptics.js', {
    react: { ...React, useContext: ctx => { assert.equal(ctx, haptics.TapFeedback); return feedback; } }, 'react-native': rn,
    'expo-haptics': {
      ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
      AndroidHaptics: { Segment_Frequent_Tick: 'tick', Segment_Tick: 'select', Confirm: 'confirm' },
      impactAsync: effect => effects.push(effect), performAndroidHapticsAsync: effect => effects.push(effect),
    },
  });
  let feedback = () => haptics.tapHaptic(true, 'strong');
  const mocks = {
    react: { ...React, useContext: ctx => { assert.equal(ctx, haptics.TapFeedback); return feedback; }, useMemo: f => f() },
    'react-native': rn, '../theme': theme, '../haptics': haptics,
    '../fonts': { useFontsReady: () => loaded, ff: weight => weight },
    '@react-native-segmented-control/segmented-control': { default: 'UIKit' },
    '@expo/ui/jetpack-compose': { Host: 'Host', SingleChoiceSegmentedButtonRow: 'Row',
      SegmentedButton: Object.assign(function Segment() {}, { Label: 'Label' }), Text: 'Text' },
  };
  const Segments = loadModule('src/ui/NativeSegments.js', mocks).default;
  const Pressable = loadModule('src/ui/Pressable.js', mocks).default;
  const swipe = loadModule('src/ui/useSegmentSwipe.js', mocks).default;
  const select = (items, chips = true) => Segments({ items, chips, value: items[0].value,
    children: 'fallback', onChange: key => changes.push(key) });
  return { select, effects, changes, dimensions, Pressable, swipe, glass: haptics.useGlassSelection, mute: () => { feedback = null; } };
}

const groups = [
  [['', 'Any'], ['New', 'New'], ['Used', 'Used']],
  [['', 'Any'], [1, 'Featured only']],
  [['en', 'English'], ['ne', 'नेपाली']],
  [['subtle', 'Subtle'], ['default', 'Default'], ['strong', 'Strong']],
  [['', 'सबै'], ['New', 'नयाँ']],
].map(items => items.map(([value, label]) => ({ value, label })));

for (const scheme of ['light', 'dark']) {
  for (const os of ['ios', 'android']) {
    test(os + ' ' + scheme + ' shows legible bilingual choices with and without custom fonts', () => {
      for (const loaded of [false, true]) {
        const d = device(os, scheme, loaded);
        for (const [idx, items] of groups.entries()) {
          const node = d.select(items, idx < 2 || idx === 4);
          if (os === 'ios') {
            const control = node.props.children.props;
            assert.equal(control.tintColor, '#ffdd00');
            assert.equal(control.activeFontStyle.color, '#141414');
            assert.deepEqual(control.values, items.map(it => it.label));
            if (loaded && idx !== 4) {
              assert.equal(control.activeFontStyle.fontFamily, postScriptName('600SemiBold'));
              assert.equal(control.fontStyle.fontFamily, postScriptName('500Medium'));
            } else assert.ok(!('fontFamily' in control.activeFontStyle));
            for (const selectedSegmentIndex of [-1, 0, 1]) control.onChange({ nativeEvent: { selectedSegmentIndex } });
          } else {
            const buttons = node.props.children.props.children;
            assert.deepEqual(buttons.map(it => it.props.children.props.children.props.children), items.map(it => it.label));
            assert.equal(buttons[0].props.colors.activeContainerColor, '#ffdd00');
            assert.equal(buttons[0].props.colors.activeContentColor, '#141414');
            buttons[0].props.onClick();
            buttons[1].props.onClick();
          }
          assert.deepEqual(d.changes.splice(0), [items[1].value]);
          assert.deepEqual(d.effects, [], 'ordinary native choices never add an app haptic');
        }
        d.dimensions.width = 320;
        d.dimensions.fontScale = 2;
        assert.equal(d.select(groups[1]), 'fallback');
        assert.equal(d.select([...groups[0], ...groups[1]]), 'fallback');
      }
    });
  }
}

for (const os of ['ios', 'android']) {
  test(os + ' only pulses for changed glass selections, including swipes, and respects the off switch', () => {
    const d = device(os, 'light');
    const render = extra => d.Pressable.render({ onPress: event => d.changes.push(event), ...extra }, null).props;
    const button = render({ style: { borderRadius: 22 } });
    assert.equal(d.effects.length, 0);
    if (os === 'android') assert.equal(button.android_ripple.borderless, false);
    button.onPress('tap');
    assert.deepEqual(d.changes, ['tap']);
    assert.equal(d.effects.length, 0);
    assert.equal(render({ disabled: true }).disabled, true);
    render({ accessibilityState: { busy: true } }).onPress('pending');
    assert.equal(d.effects.length, 0);
    const select = d.glass(0, index => d.changes.push(index));
    select(0);
    assert.equal(d.effects.length, 0);
    select(1);
    assert.deepEqual(d.effects, [os === 'ios' ? 'heavy' : 'confirm']);
    const swipe = d.swipe(0, 2, select);
    swipe.onPanResponderRelease(null, { dx: 0, dy: 75 });
    assert.equal(d.effects.length, 1);
    swipe.onPanResponderRelease(null, { dx: 60, dy: 2 });
    assert.equal(d.effects.length, 2);
    d.mute();
    d.glass(1, index => d.changes.push(index))(0);
    assert.equal(d.changes.at(-1), 0);
    render({}).onPress('muted');
    assert.equal(d.effects.length, 2);
    assert.equal(d.changes.at(-1), 'muted');
  });
}

test('web keeps the branded controls', () => {
  const d = device('web', 'light');
  assert.equal(d.select(groups[0]), 'fallback');
  assert.equal(d.Pressable, 'Pressable');
});
