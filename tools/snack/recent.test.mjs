import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { loadModule } from './render-module.mjs';

function history(get, data = new Map()) {
  const storage = {
    get: async (k, fallback) => data.get(k) ?? fallback,
    set: async (k, v) => v === null ? data.delete(k) : data.set(k, v),
  };
  return loadModule('src/recent.js', { './storage': storage, './api': { get } });
}

test('only the latest 20 unique public IDs persist, in order and per user', async () => {
  const data = new Map();
  const fetch = async (path, query) => {
    assert.equal(path, '/cards');
    return { items: query.ids.split(',').reverse().map(id => ({ id: Number(id) })) };
  };
  const first = history(fetch, data);
  for (let id = 1; id <= 22; id++) first.recordViewed({ id, title: 'private', seller: { name: 'private' } }, 0);
  first.recordViewed({ id: '8' }, 0);
  first.recordViewed({ id: 0 }, 0);
  first.recordViewed({ id: 55 }, null);
  await first.recordViewed({ id: 99 }, 35);
  assert.equal(data.size, 2);
  assert.ok([...data.values()].every(ids => ids.every(Number.isSafeInteger)));
  const reopened = history(fetch, data);
  assert.deepEqual((await reopened.loadViewed(0)).map(a => a.id),
    [8,22,21,20,19,18,17,16,15,14,13,12,11,10,9,7,6,5,4,3]);
  assert.deepEqual(await reopened.loadViewed(35), [{ id: 99 }]);
  assert.deepEqual(await reopened.loadViewed(36), []);
  reopened.clearViewed(0);
  assert.deepEqual(await reopened.loadViewed(0), []);
  assert.deepEqual(await reopened.loadViewed(35), [{ id: 99 }]);
});

test('unavailable ads disappear, offline reads can retry, and an old response never undoes Clear', async () => {
  let fetch;
  const recent = history((_, { ids }) => fetch(ids));
  recent.recordViewed({ id: 1 }, 0);
  recent.recordViewed({ id: 2 }, 0);
  fetch = () => null;
  await assert.rejects(recent.loadViewed(0));
  fetch = ids => {
    assert.equal(ids, '2,1');
    return { items: [{ id: 1 }, { id: 99 }] };
  };
  assert.deepEqual(await recent.loadViewed(0), [{ id: 1 }]);
  let done;
  const response = new Promise(resolve => { done = resolve; });
  const requested = new Promise(resolve => { fetch = ids => { resolve(ids); return response; }; });
  const stale = recent.loadViewed(0);
  assert.equal(await requested, '1');
  await recent.clearViewed(0);
  await recent.recordViewed({ id: 1 }, 0);
  done({ items: [] });
  await stale;
  fetch = ids => ({ items: [{ id: Number(ids) }] });
  assert.deepEqual(await recent.loadViewed(0), [{ id: 1 }]);
});

for (const os of ['ios', 'android']) {
  test(os + ' Home and Listings share recent cards, Save, Contact and Clear across languages', async () => {
    const saved = [], routes = [], state = [];
    const app = { lang: 'en', isSaved: id => saved.includes(id), toggleSaved: id => !!saved.push(id) };
    const navigation = {
      navigate: (...args) => routes.push(args), push: (...args) => routes.push(args),
    };
    const card = { id: 17, t: 'Desk' };
    const recent = history(() => ({ items: [card] }));
    await recent.recordViewed(card, 0);
    let index, effect;
    const RecentAds = loadModule('src/ui/RecentAds.js', {
      react: { ...React, useEffect: f => { effect = f; }, useState: initial => {
        const i = index++;
        if (!(i in state)) state[i] = initial;
        return [state[i], v => { state[i] = typeof v === 'function' ? v(state[i]) : v; }];
      } },
      'react-native': { Platform: { OS: os }, View: 'View', ScrollView: 'ScrollView', useWindowDimensions: () => ({ width: 320 }) },
      './index': { AdCard: 'AdCard', Section: 'Section', T: 'T', Button: 'Button', toast: () => {} },
      '../recent': recent, '../state': { useApp: () => app }, '../theme': { C: {} }, '../i18n': { t: s => s },
    }).default;
    const render = (listings = false) => {
      index = 0;
      return RecentAds({ navigation, listings })?.props.children.props;
    };
    assert.equal(render(), undefined);
    effect();
    await new Promise(resolve => setTimeout(resolve, 0));
    const home = render();
    assert.equal(home.title, 'Recently Viewed');
    assert.equal(home.children.props.horizontal, true);
    assert.equal(home.children.props.snapToInterval, 148);
    const [ad, contact] = home.children.props.children[0].props.children;
    assert.equal(ad.props.width, 136);
    ad.props.onPress();
    await ad.props.onSave();
    contact.props.onPress();
    assert.deepEqual(routes, [['Ad', { id: 17, card }], ['Account', { section: 'chat', listing: 17, title: 'Desk' }]]);
    app.lang = 'ne';
    assert.equal(render(true), undefined);
    effect();
    await new Promise(resolve => setTimeout(resolve, 0));
    const listings = render(true);
    assert.equal(listings.title, 'भर्खरै हेरिएका');
    assert.equal(listings.children.props.children[0].props.children[0].props.saved, true);
    listings.onAction();
    assert.deepEqual(await recent.loadViewed(0), []);
    assert.equal(render().children.props.children, 'तपाईंले खोलेका विज्ञापन यहाँ देखिन्छन्।');
    assert.deepEqual(saved, [17]);
  });
}
