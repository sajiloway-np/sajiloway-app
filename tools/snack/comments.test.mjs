import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadModule } from './render-module.mjs';

const logic = loadModule('src/commentThread.js', {});
const i18n = loadModule('src/i18n.js', {});
const row = { id: 14, name: 'P', seller: true, body: 'Still available', when: '1m' };
const thread = { count: 1, rows: [row], mod: false, owner: false };

test('public comments use the website limits, payloads and moderation permissions', () => {
  for (const draft of ['', ' A ', 'A'.repeat(1001)]) assert.equal(logic.commentAction(12, thread, draft), null);
  assert.equal(logic.commentAction(0, thread, 'Two'), null);
  assert.deepEqual(logic.commentAction('12', thread, ' Is it available? '),
    { path: '/me/comments', body: { listing_id: 12, body: 'Is it available?' } });
  assert.equal(logic.commentAction(12, thread, '', 14), null);
  assert.equal(logic.commentAction(12, { ...thread, mod: true }, '', 15), null);
  for (const allowed of [{ owner: true }, { mod: true }, { rows: [{ ...row, mine: true }] }]) {
    assert.deepEqual(logic.commentAction(12, { ...thread, ...allowed }, '', 14),
      { path: '/me/comments/14', body: { do: 'delete' } });
  }
  const pending = logic.applyComment(thread, { row: { id: 15, pending: true } });
  assert.equal(pending.count, 1);
  const approved = logic.applyComment(pending, { row: { id: 15, pending: false } });
  assert.equal(approved.rows.length, 2);
  assert.equal(approved.count, 2);
  assert.equal(logic.applyComment(approved, { count: 1 }, 14).rows[0].id, 15);
});

// Render the actual guest/member flows with the device and HTTP boundaries
// replaced. Only the initial closed render needs effects to fetch the count.
for (const OS of ['ios', 'android', 'web']) test(OS + ' public comment sheet, guest login and member posting', async () => {
  for (const lang of ['en', 'ne']) for (const member of [false, true]) {
    const state = [], effects = [], writes = [], routes = [], calls = [];
    let n, buttons, input, sheet, confirm;
    const useState = initial => {
      const i = n++;
      if (!(i in state)) state[i] = initial;
      return [state[i], next => { state[i] = next; }];
    };
    const useRef = initial => {
      const i = n++;
      return state[i] ||= { current: initial };
    };
    const token = member ? 'fixture' : '';
    const view = props => props.children;
    const { default: Comments } = loadModule('src/ui/PublicComments.js', {
      react: { ...React, useState, useRef, useEffect: fn => effects.push(fn) },
      'react-native': { View: view, Keyboard: { dismiss() {} }, Platform: { OS } },
      'expo-image': { Image: () => null }, '../theme': { C: {}, R: {} }, '../i18n': i18n, '../commentThread': logic,
      '../state': { useApp: () => ({ token, lang }) },
      '../api': {
        currentSession: v => !!v && v === token, hasSession: () => member,
        get: async path => { calls.push(path); return { ...thread, owner: member }; },
        post: async (path, body) => {
          writes.push({ path, body });
          return { row: { id: 15, body: body.body, mine: true, pending: true }, msg: 'ok' };
        },
      },
      './systemDialogs': { useNativeConfirmation: (request, accept) => {
        confirm = request && accept;
        return OS !== 'web';
      } },
      './index': {
        T: view, Skel: () => null,
        Input: props => { input = props; return null; },
        Button: props => { buttons[props.testID || props.title] = props; return props.title; },
      },
      './Sheet': props => { sheet = props; return props.open ? h(React.Fragment, null, props.children, props.bottom) : null; },
    });
    const render = () => {
      n = 0;
      buttons = {};
      input = undefined;
      return renderToStaticMarkup(h(Comments, { ad: { id: 12 }, navigation: { push: (...args) => routes.push(args) } }));
    };
    const ne = lang === 'ne';
    render();
    const cleanup = effects.splice(0).map(fn => fn());
    await Promise.resolve();
    assert.deepEqual(calls, ['/items/12/comments']);
    assert.match(render(), /\(1\)/);
    buttons['ad-comments'].onPress();
    const html = render();
    assert.equal(sheet.title, ne ? 'टिप्पणीहरू' : 'Comments');
    assert.ok(html.includes(ne ? 'विज्ञापनदाता' : 'Advertiser'));
    assert.ok(html.includes(row.body));
    const remove = ne ? 'मेटाउनुहोस्' : 'Delete';
    if (!member) {
      assert.equal(input, undefined);
      assert.equal(buttons[remove], undefined);
      buttons[ne ? 'टिप्पणी गर्न साइन इन गर्नुहोस्' : 'Sign in to comment'].onPress();
      assert.deepEqual(routes, [['Login', { mode: 'in' }]]);
      assert.deepEqual(writes, []);
    } else {
      assert.equal(input.maxLength, 1000);
      assert.equal(buttons['comment-post'].disabled, true);
      input.onChangeText('  Hi  ');
      render();
      const send = buttons['comment-post'].onPress;
      await Promise.all([send(), send()]);
      assert.deepEqual(writes, [{ path: '/me/comments', body: { listing_id: 12, body: 'Hi' } }]);
      assert.ok(render().includes(ne ? 'स्वीकृतिको पर्खाइमा' : 'Waiting for approval'));
      assert.equal(input.value, '');
      buttons[remove].onPress();
      render();
      assert.equal(writes.length, 1);
      if (OS === 'web') await buttons[remove].onPress();
      else await confirm();
      assert.deepEqual(writes.at(-1), { path: '/me/comments/15', body: { do: 'delete' } });
    }
    for (const clear of cleanup) clear?.();
  }
});
