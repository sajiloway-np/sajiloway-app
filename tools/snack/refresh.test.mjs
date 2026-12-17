import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { setImmediate } from 'node:timers/promises';

// Exercise the injected hook itself, with independent state and a manual clock per test.
const source = readFileSync(new URL('./refresh.js', import.meta.url), 'utf8')
  .replace(/^import .*;$/gm, '').replace('export function', 'function').replace('__PREVIEW_RUN__', '10');
const description = run => `GitHub main ${'a'.repeat(40)} preview ${run}`;

async function start(tab = 'home', pages = 0, mounted = {}, run = 10) {
  const state = {
    requests: [], opened: [], alerts: [], editing: false, tag: 'a',
    data: { accountSnackId: '273f0bf3-68ed-4e14-9758-5c5682600530', manifest: { description: description(run) } },
  };
  const timers = new Set();
  const AppState = {
    currentState: 'active',
    addEventListener(_, fn) {
      state.change = async value => { AppState.currentState = value; fn(value); await setImmediate(); };
      return { remove() {} };
    },
  };
  const hook = runInNewContext(source + '\nusePreviewRefresh', {
    useEffect: effect => { state.cleanup = effect(); },
    Platform: { OS: 'ios' }, AppState, Keyboard: { isVisible: () => state.editing },
    Alert: { alert: (_, __, buttons) => state.alerts.push(buttons) },
    AsyncStorage: { getItem: async () => state.last, setItem: async (_, value) => { state.last = value; } },
    Linking: { openURL: async url => state.opened.push(url) },
    setTimeout: fn => { timers.add(fn); return fn; }, clearTimeout: fn => timers.delete(fn),
    AbortController,
    fetch: async (_, { method = 'GET' }) => {
      state.requests.push(method);
      return { ok: true, headers: { get: () => state.tag }, json: async () => state.data };
    },
  });
  state.tick = async (tag, run = 11) => {
    state.tag = tag;
    state.data.manifest.description = description(run);
    for (const fn of [...timers]) { timers.delete(fn); await fn(); }
  };
  hook(tab, pages, mounted);
  await setImmediate();
  return state;
}

test('detect a preview already published before the first poll', async () => {
  const s = await start('listings', 0, {}, 11);
  assert.equal(s.opened.length, 1);
});

test('unchanged preview uses HEAD only, a newer preview opens the correct saved Snack once', async () => {
  const s = await start();
  s.requests.length = 0;
  await s.tick('a', 10);
  assert.deepEqual(s.requests, ['HEAD']);
  assert.deepEqual(s.opened, []);
  await s.tick('b');
  await s.tick('c');
  assert.equal(s.opened.length, 1);
  const url = new URL(s.opened[0]);
  assert.equal(url.protocol, 'exp:');
  assert.equal(url.host, 'u.expo.dev');
  assert.equal(url.searchParams.get('snack'), '@sajiloway/sajiloway-preview');
  assert.equal(s.last, '11');
});

test('editing, a stacked screen and the background do not interrupt the user', async () => {
  assert.deepEqual((await start('post')).requests, []);
  assert.deepEqual((await start('home', 1)).requests, []);
  const s = await start();
  s.editing = true;
  await s.tick('b');
  await s.change('background');
  s.editing = false;
  const count = s.requests.length;
  await s.tick('c', 12);
  assert.equal(s.requests.length, count);
  assert.deepEqual(s.opened, []);
  await s.change('active');
  assert.equal(s.opened.length, 1);
  s.cleanup();
  await s.tick('d', 13);
  assert.equal(s.opened.length, 1);
});

test('a possible draft requires explicit confirmation before reopening', async () => {
  const s = await start('settings', 0, { post: true });
  await s.tick('b');
  assert.deepEqual(s.opened, []);
  assert.equal(s.alerts.length, 1);
  await s.alerts[0].find(button => button.text === 'Reload').onPress();
  assert.equal(s.opened.length, 1);
});

test('ignore same or older runs, malformed metadata and a mismatched Snack', async () => {
  const s = await start();
  await s.tick('b', 10);
  await s.tick('c', 9);
  await s.tick('d', '11 unexpected');
  s.data.accountSnackId = 'other';
  await s.tick('e');
  assert.deepEqual(s.opened, []);
  assert.equal(s.last, undefined);
});
