import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPayload, publish } from './publish.mjs';

// Keep fake publication logs out of the real workflow output.
test.beforeEach(t => { t.mock.method(console, 'log', () => {}); });

const env = {
  GITHUB_REPOSITORY: 'sajiloway-np/sajiloway-app', GITHUB_REF: 'refs/heads/main',
  GITHUB_SHA: 'a'.repeat(40), GITHUB_RUN_NUMBER: '10', GH_TOKEN: 'test-read',
};
const prepared = { code: { 'App.js': { contents: 'hello', type: 'CODE' } }, dependencies: ['expo-font'] };
const pkg = { dependencies: { 'expo-font': '~58.0.12' } };
const snack = {
  manifest: { name: 'SajiloWay-Preview', sdkVersion: '58.0.0' },
  accountSnackId: '273f0bf3-68ed-4e14-9758-5c5682600530',
  dependencies: { 'expo-font': { version: '~58.0.12' } },
};

function fixture({ resultId = 'snapshot_321', remote = snack, head = env.GITHUB_SHA } = {}) {
  let saves = 0;
  const request = async (url, options) => {
    if (url === 'https://api.github.com/repos/sajiloway-np/sajiloway-app/commits/main') {
      assert.equal(options.token, env.GH_TOKEN);
      return { sha: head };
    }
    if (url === 'https://api.expo.dev/v2/snack/save') {
      assert.equal(options.token, undefined);
      assert.equal(options.body.manifest.name, snack.manifest.name);
      assert.equal(options.body.isDraft, false);
      assert.ok(!JSON.stringify(options.body).includes(env.GH_TOKEN));
      remote = { ...remote, ...options.body };
      saves++;
      assert.equal(options.headers['Snack-Api-Version'], '3.0.0');
      return { id: resultId };
    }
    assert.equal(url, 'https://api.expo.dev/v2/snack/' + (saves ? 'snapshot_321' : '@sajiloway/sajiloway-preview'));
    assert.equal(options.token, undefined);
    return remote;
  };
  return { request, count: () => saves };
}

test('publishes without credentials and verifies every file before sharing', async () => {
  const f = fixture();
  assert.equal(await publish(env, prepared, pkg, f.request), 'snapshot_321');
  assert.equal(f.count(), 1);
});

test('wrong Snack, changed package, draft, stale run and wrong branch never write', async () => {
  const stale = fixture({ head: 'b'.repeat(40) });
  assert.equal(await publish(env, prepared, pkg, stale.request), null);
  assert.equal(stale.count(), 0);
  for (const x of [
    { remote: { ...snack, accountSnackId: 'other' } },
    { remote: { ...snack, isDraft: true } }, { remote: { ...snack, dependencies: {} } },
    { remote: { ...snack, manifest: { ...snack.manifest, name: 'SajiloWay' } } },
    { branch: 'refs/heads/other' },
  ]) {
    const item = fixture(x);
    await assert.rejects(publish({ ...env, GITHUB_REF: x.branch || env.GITHUB_REF }, prepared, pkg, item.request));
    assert.equal(item.count(), 0);
  }
});

test('never accept an external URL as a snapshot identifier', async () => {
  const f = fixture({resultId:'https://example.com'});
  await assert.rejects(publish(env, prepared, pkg, f.request), /Invalid Expo snapshot ID/);
});

test('SwiftUI and its modifiers use their own verified Snack bundles from the installed Expo UI version', () => {
  const swift = '@expo/ui/swift-ui';
  const modifiers = '@expo/ui/swift-ui/modifiers';
  const app = { dependencies: { '@expo/ui': '58.1.2' } };
  const source = { ...prepared, dependencies: [swift, modifiers] };
  const body = buildPayload(snack, source, app, env.GITHUB_SHA, env.GITHUB_RUN_NUMBER);
  assert.equal(body.dependencies[swift].handle, 'snackager-1/@expo~ui~swift-ui@58.1.2');
  assert.equal(body.dependencies[modifiers].handle, 'snackager-1/@expo~ui~swift-ui~modifiers@58.1.2');
  for (const dep of source.dependencies) {
    assert.equal(body.manifest.dependencies[dep], '58.1.2');
    assert.equal(body.dependencies[dep].peerDependencies['@expo/ui'], '58.1.2');
    assert.throws(() => buildPayload(snack, { ...source, dependencies: [dep] },
      { dependencies: { '@expo/ui': '58.1.3' } }, env.GITHUB_SHA, env.GITHUB_RUN_NUMBER), /changed Snack dependency/);
  }
  assert.throws(() => buildPayload(snack, { ...source, dependencies: [swift + '/unverified'] },
    app, env.GITHUB_SHA, env.GITHUB_RUN_NUMBER), /Missing Snack resolution/);
});

test('only verified SDK 58 controls can extend the saved dependency list', async () => {
  const dep = '@react-native-community/datetimepicker';
  const compose = '@expo/ui/jetpack-compose';
  const segments = '@react-native-segmented-control/segmented-control';
  const video = 'expo-video';
  const clipboard = 'expo-clipboard';
  const additions = { 'expo-glass-effect': '~58.0.6', 'react-native-maps': '1.29.11', toqr: '0.1.1' };
  const source = { ...prepared, dependencies: [...prepared.dependencies, dep, compose, segments, video, clipboard, ...Object.keys(additions)] };
  const app = { dependencies: { ...pkg.dependencies, ...additions, [dep]: '9.2.1', '@expo/ui': '58.1.2', [segments]: '2.5.7', [video]: '~58.0.14', [clipboard]: '~58.0.4' } };
  const body = buildPayload(snack, source, app, env.GITHUB_SHA, env.GITHUB_RUN_NUMBER);
  assert.equal(body.dependencies[dep].handle, 'snackager-1/@react-native-community~datetimepicker@9.2.1');
  assert.equal(body.dependencies[compose].handle, 'snackager-1/@expo~ui~jetpack-compose@58.1.2');
  assert.equal(body.dependencies[segments].handle, 'snackager-1/@react-native-segmented-control~segmented-control@2.5.7');
  assert.equal(body.dependencies[video].handle, 'snackager-1/expo-video@58.0.14');
  assert.equal(body.dependencies[clipboard].handle, 'snackager-1/expo-clipboard@58.0.4');
  for (const [name, version] of Object.entries(additions)) {
    assert.equal(body.dependencies[name].handle, 'snackager-1/' + name + '@' + version.replace('~', ''));
  }
  assert.equal(snack.dependencies[dep], undefined);
  assert.equal(snack.dependencies[compose], undefined);
  const f = fixture();
  assert.equal(await publish(env, source, app, f.request), 'snapshot_321');
  app.dependencies[dep] = '9.2.2';
  await assert.rejects(publish(env, source, app, fixture().request), /changed Snack dependency/);
  app.dependencies[dep] = '9.2.1';
  app.dependencies['@expo/ui'] = '58.1.3';
  await assert.rejects(publish(env, source, app, fixture().request), /changed Snack dependency/);
  app.dependencies['@expo/ui'] = '58.1.2';
  source.dependencies.push('not-installed');
  await assert.rejects(publish(env, source, app, fixture().request), /Missing Snack resolution/);
  assert.equal(f.count(), 1);
});
