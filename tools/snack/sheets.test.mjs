import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadModule } from './render-module.mjs';

const i18n = loadModule('src/i18n.js', {});
const view = ({ children }) => children;
const theme = { C: { y: '#ffdd00', yInk: '#141414' }, R: { pill: 999 } };

test('Android choices keep the heading, options, swipe dismissal and explicit Close action', () => {
  let dismissals = 0, modal, close;
  const { default: Menu } = loadModule('src/ui/ChoiceSheet.js', {
    react: React, '../theme': theme, './Sheet': () => assert.fail('Material sheet expected'),
    './index': { T: view, CloseX: props => { close = props; return null; } },
    'react-native': { Platform: { OS: 'android' }, ScrollView: view, View: view, StyleSheet: {},
      useWindowDimensions: () => ({ height: 568 }) },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 24, bottom: 48 }) },
    '@expo/ui/jetpack-compose': { Host: view, RNHostView: view,
      ModalBottomSheet: props => { modal = props; return props.children; } },
  });
  const html = renderToStaticMarkup(h(Menu, { open: true, title: 'Sort', onClose: () => dismissals++ }, 'Newest'));
  assert.equal(html, 'SortNewest');
  assert.notEqual(modal.sheetGesturesEnabled, false);
  close.onPress();
  assert.equal(dismissals, 1);
  modal.onDismissRequest();
  assert.equal(dismissals, 2);
});

test('the web and Android fallback keep the same heading, options and dismissal callback', () => {
  for (const OS of ['web', 'android']) {
    let fallback;
    const { default: Menu } = loadModule('src/ui/ChoiceSheet.js', {
      react: React, 'react-native': { Platform: { OS } }, '../theme': theme, './index': {},
      'react-native-safe-area-context': {}, '@expo/ui/jetpack-compose': {},
      './Sheet': props => { fallback = props; return props.children; },
    });
    const onClose = () => {};
    assert.equal(renderToStaticMarkup(h(Menu, { open: true, title: 'Sort', onClose }, 'Newest')), 'Newest');
    assert.equal(fallback.title, 'Sort');
    assert.equal(fallback.onClose, onClose);
  }
});

test('category searches preserve branches, Back, headings and results after the first page', () => {
  // Keep hook state between the server renders that follow each input event.
  const state = [];
  let cursor, input, sheet, rows;
  function useState(initial) {
    const i = cursor++;
    if (!(i in state)) state[i] = initial;
    return [state[i], next => { state[i] = typeof next === 'function' ? next(state[i]) : next; }];
  }
  const { default: Picker } = loadModule('src/ui/TreePicker.js', {
    '../haptics': { useTapAction: action => action },
    react: { ...React, useState }, 'react-native': { View: view }, '../i18n': i18n, '../theme': theme,
    './Sheet': props => { sheet = props; return props.children; },
    './index': { T: view, Input: props => { input = props; return null; }, Icon: () => null },
    './Pressable': props => { rows.push(props.onPress); return h('div', null, props.children); },
  });
  const root = { id: 1, name: 'Vehicles' }, leaf = { id: 2, name: 'Cars' };
  const many = Array.from({ length: 61 }, (_, i) => ({ id: i + 3, name: 'Item ' + (i + 1) }));
  const picked = [];
  function render() {
    cursor = 0;
    rows = [];
    return renderToStaticMarkup(h(Picker, { open: true, title: 'Category', all: 'All categories',
      roots: [root], searchable: [root, leaf, ...many], childrenOf: id => id === 1 ? [leaf] : [],
      onPick: item => picked.push(item), onClose: () => assert.fail('Premature dismissal') }));
  }
  const initial = render();
  input.onChangeText('   ');
  assert.equal(render(), initial);
  rows.at(-1)();
  const submenu = render();
  assert.match(submenu, /Back.*All of Vehicles.*Cars/);
  assert.equal(sheet.title, 'Vehicles');
  assert.deepEqual(picked, []);
  rows[0]();
  assert.equal(render(), initial);
  input.onChangeText(' CAR ');
  assert.equal(render(), '<div>Cars</div>');
  rows[0]();
  assert.deepEqual(picked, [leaf]);
  for (const lang of ['en', 'ne']) {
    i18n.setLang(lang);
    input.onChangeText('item');
    const first = render();
    assert.match(first, /Item 60/);
    assert.doesNotMatch(first, /Item 61/);
    assert.ok(first.includes(lang === 'ne' ? 'थप देखाउनुहोस्' : 'Show more'));
    rows.at(-1)();
    assert.match(render(), /Item 61/);
    rows.at(-1)();
    assert.equal(picked.at(-1), many.at(-1));
    input.onChangeText('missing');
    assert.ok(render().includes(lang === 'ne' ? 'कुनै नतिजा भेटिएन।' : 'No results found.'));
    assert.equal(rows.length, 0);
  }
  i18n.setLang('en');
});

test('keyboard padding leaves the dialog safe area intact and Android uses native resize', () => {
  for (const OS of ['ios', 'android', 'web']) {
    let keyboard, paddingBottom;
    const { default: Frame } = loadModule('src/ui/KeyboardFrame.js', {
      react: React, 'react-native': { Platform: { OS },
        KeyboardAvoidingView: props => { keyboard = props; return props.children; },
        View: props => { paddingBottom = props.style.paddingBottom; return props.children; },
      },
    });
    renderToStaticMarkup(h(Frame, { offset: 67, style: { flex: 1, paddingBottom: 52 } }, 'Dialog'));
    assert.equal(paddingBottom, 52);
    assert.equal(keyboard?.behavior, OS === 'ios' ? 'padding' : undefined);
    assert.equal(keyboard?.keyboardVerticalOffset, OS === 'ios' ? 67 : undefined);
  }
});

test('Android dates keep local calendar days, Clear and a readable Done button in both device themes', () => {
  for (const scheme of ['light', 'dark']) {
    let button, picker;
    const { default: Field } = loadModule('src/ui/DateField.js', {
      react: React, '../i18n': i18n, '../theme': theme, './index': { T: view, Input: () => null },
      './Pressable': props => { button = props; return props.children; },
      'react-native': { View: view, Keyboard: { dismiss() {} }, Platform: { OS: 'android' },
        Appearance: { getColorScheme: () => scheme } },
      '@react-native-community/datetimepicker': { DateTimePickerAndroid: { open: props => { picker = props; } } },
    });
    const updates = [];
    renderToStaticMarkup(h(Field, { fields: [{ label: 'From', value: '2028-02-29', onChangeText: v => updates.push(v) }] }));
    button.onPress();
    assert.equal(picker.positiveButton.textColor, scheme === 'dark' ? theme.C.y : theme.C.yInk);
    assert.equal(picker.value.getDate(), 29);
    picker.onValueChange(null, new Date(2028, 2, 1));
    picker.onNeutralButtonPress();
    assert.deepEqual(updates, ['2028-03-01', '']);
  }
});
