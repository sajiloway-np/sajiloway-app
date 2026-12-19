import test from 'node:test';
import assert from 'node:assert/strict';
import { publish } from './publish.mjs';

// Keep fake publication logs out of the real workflow output.
test.beforeEach(t => { t.mock.method(console, 'log', () => {}); });

const env = {
  GITHUB_REPOSITORY: 'sajiloway-np/sajiloway-app', GITHUB_REF: 'refs/heads/main',
  GITHUB_SHA: 'a'.repeat(40), GITHUB_RUN_NUMBER: '10', SAJILOWAY_SNACK_TOKEN: 'test-privilege', GH_TOKEN: 'test-read',
};
const prepared = { code: { 'App.js': { contents: 'hello', type: 'CODE' } }, dependencies: ['expo-font'] };
const pkg = { dependencies: { 'expo-font': '~58.0.12' } };
const snack = {
  manifest: { name: 'SajiloWay-Preview', sdkVersion: '58.0.0' },
  accountSnackId: '273f0bf3-68ed-4e14-9758-5c5682600530',
  dependencies: { 'expo-font': { version: '~58.0.12' } },
};

function fixture({ resultId = snack.accountSnackId, remote = snack, username = 'sajiloway', head = env.GITHUB_SHA } = {}) {
  let saves = 0;
  const request = async (url, options) => {
    if (url === 'https://api.expo.dev/graphql') {
      assert.equal(options.token, env.SAJILOWAY_SNACK_TOKEN);
      return { data: { meActor: { username } } };
    }
    if (url === 'https://api.github.com/repos/sajiloway-np/sajiloway-app/commits/main') {
      assert.equal(options.token, env.GH_TOKEN);
      return { sha: head };
    }
    if (url === 'https://api.expo.dev/v2/snack/save') {
      assert.equal(options.token, env.SAJILOWAY_SNACK_TOKEN);
      assert.equal(options.body.manifest.name, snack.manifest.name);
      assert.equal(options.body.isDraft, false);
      assert.ok(!JSON.stringify(options.body).includes(env.SAJILOWAY_SNACK_TOKEN));
      remote = { ...remote, ...options.body };
      saves++;
      assert.equal(options.headers['Snack-Api-Version'], '3.0.0');
      return { id: '@sajiloway/sajiloway-preview', accountSnackId: resultId || undefined };
    }
    assert.equal(url, 'https://api.expo.dev/v2/snack/@sajiloway/sajiloway-preview');
    assert.equal(options.token, undefined);
    return remote;
  };
  return { request, count: () => saves };
}

test('saves once to the matching preview and verifies the code', async () => {
  const f = fixture();
  assert.equal(await publish(env, prepared, pkg, f.request), 'published');
  assert.equal(f.count(), 1);
});

test('no token, other user, other Snack, changed package, draft, stale run and branch never write', async () => {
  const f = fixture();
  assert.equal(await publish({ ...env, SAJILOWAY_SNACK_TOKEN: '' }, prepared, pkg, f.request), 'dry-run');
  assert.equal(f.count(), 0);
  const stale = fixture({ head: 'b'.repeat(40) });
  assert.equal(await publish(env, prepared, pkg, stale.request), 'superseded');
  assert.equal(stale.count(), 0);
  for (const x of [
    { username: 'other' }, { remote: { ...snack, accountSnackId: 'other' } },
    { remote: { ...snack, isDraft: true } }, { remote: { ...snack, dependencies: {} } },
    { remote: { ...snack, manifest: { ...snack.manifest, name: 'SajiloWay' } } },
    { branch: 'refs/heads/other' },
  ]) {
    const item = fixture(x);
    await assert.rejects(publish({ ...env, GITHUB_REF: x.branch || env.GITHUB_REF }, prepared, pkg, item.request));
    assert.equal(item.count(), 0);
  }
});

test('verify the saved contents when save omits the ID, reject contradictory identity', async () => {
  const f = fixture({ resultId: '' });
  assert.equal(await publish(env, prepared, pkg, f.request), 'published');
  const wrong = fixture({ resultId: 'other' });
  await assert.rejects(publish(env, prepared, pkg, wrong.request), /Unexpected saved preview identity/);
});
