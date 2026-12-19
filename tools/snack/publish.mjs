// Keep the original SDK 58 preview untouched. Reuse its
// tested package resolutions, including the Snackager handles for native modules.
// Payload matches expo/snack packages/snack-sdk/src/Session.ts saveAsync().
import { strict as assert } from 'node:assert';
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const repo = 'sajiloway-np/sajiloway-app';
const slug = '@sajiloway/sajiloway-preview';
const api = 'https://api.expo.dev';
const endpoint = api + '/v2/snack/' + slug;
const target = '273f0bf3-68ed-4e14-9758-5c5682600530';
const version = '58.0.0';
const name = 'SajiloWay-Preview';
// These SDK 58 controls were added after the named Snack. Pin the exact
// Snackager handles and peer metadata without changing that saved project.
// Snackager resolves each imported subpath separately, all from one Expo UI version.
const uiVersion = '58.1.2';
const uiModules = ['@expo/ui/jetpack-compose', '@expo/ui/swift-ui', '@expo/ui/swift-ui/modifiers'];
const controls = {
  'expo-glass-effect': {
    version: '~58.0.6', wantedVersion: '~58.0.6',
    handle: 'snackager-1/expo-glass-effect@58.0.6',
    peerDependencies: { expo: '*', react: '*', 'react-native': '*' },
  },
  // The web preview uses mapCanvas.web.js. Resolve only the two phone
  // platforms for this native import in the SDK 58 Snack.
  'react-native-maps': {
    version: '1.29.11', wantedVersion: '1.29.11',
    handle: 'snackager-1/react-native-maps@1.29.11',
    peerDependencies: { react: '^18.3.1', 'react-native': '^0.76.0', 'react-native-web': '^0.11.0' },
  },
  toqr: {
    version: '0.1.1', wantedVersion: '0.1.1',
    handle: 'snackager-1/toqr@0.1.1', peerDependencies: {},
  },
  'expo-clipboard': {
    version: '~58.0.4', wantedVersion: '~58.0.4',
    handle: 'snackager-1/expo-clipboard@58.0.4',
    peerDependencies: { expo: '*', react: '*', 'react-native': '*' },
  },
  '@react-native-segmented-control/segmented-control': {
    version: '2.5.7', wantedVersion: '2.5.7',
    handle: 'snackager-1/@react-native-segmented-control~segmented-control@2.5.7',
    peerDependencies: { react: '^16.0.0', 'react-native': '^0.62.0' },
  },
  'expo-video': {
    version: '~58.0.14', wantedVersion: '~58.0.14',
    handle: 'snackager-1/expo-video@58.0.14',
    peerDependencies: { expo: '*', react: '*', 'react-native': '*' },
  },
  '@react-native-community/datetimepicker': {
    version: '9.2.1', wantedVersion: '9.2.1',
    handle: 'snackager-1/@react-native-community~datetimepicker@9.2.1',
    peerDependencies: { expo: '^52.0.0', react: '*', 'react-native': '*' },
  },
  ...Object.fromEntries(uiModules.map(moduleName => [moduleName, {
    version: uiVersion, wantedVersion: uiVersion,
    handle: 'snackager-1/' + moduleName.replaceAll('/', '~') + '@' + uiVersion,
    peerDependencies: { expo: '*', react: '*', 'react-dom': '*', 'react-native': '*',
      'react-native-worklets': '*', '@expo/ui': uiVersion },
  }])),
};
/** @param {string} path */
const read = path => JSON.parse(readFileSync(path, 'utf8'));

/**
 * @param {string} url
 * @param {{token?: string, body?: object, headers?: Record<string,string>}} [options]
 */
async function json(url, { token, body, headers } = {}) {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    redirect: 'error',
    signal: AbortSignal.timeout(25000),
    headers: {
      ...headers,
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: 'Bearer ' + token }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw Error('Request to ' + url + ' returned HTTP ' + response.status);
  const result = await response.json();
  if (result.errors?.length) throw Error('Request to ' + url + ' was refused');
  return result;
}

/**
 * @typedef {{code: Record<string, {type:string,contents:string}>, dependencies:string[]}} Preview
 * @typedef {{dependencies: Record<string, string>}} Package
 * @typedef {{version:string, handle?:string, error?:unknown}} Resolution
 * @param {{accountSnackId:string, manifest:{name:string, sdkVersion:string}, isDraft?:boolean, dependencies: Record<string,Resolution>}} saved
 * @param {Preview} prepared
 * @param {Package} pkg
 * @param {string} sha
 * @param {string} run
 */
export function buildPayload(saved, prepared, pkg, sha, run) {
  assert.equal(saved.accountSnackId, target, 'The saved Snack identity changed. Stop before writing.');
  assert.equal(saved.manifest.name, name);
  assert.equal(saved.manifest.sdkVersion, version);
  assert.ok(!saved.isDraft, 'Resolve the draft in the Snack editor first.');
  assert.match(sha, /^[0-9a-f]{40}$/);
  assert.match(run, /^[1-9]\d*$/);
  assert.ok(prepared.code['App.js']?.contents);
  /** @type {Record<string,Resolution>} */
  const dependencies = {};
  /** @type {Record<string,string>} */
  const versions = {};
  for (const dep of prepared.dependencies) {
    const resolved = Object.hasOwn(controls, dep) ? controls[dep] : saved.dependencies[dep];
    const packageName = uiModules.includes(dep) ? '@expo/ui' : dep;
    assert.ok(resolved?.version && !resolved.error, 'Missing Snack resolution for ' + dep);
    assert.equal(resolved.version, pkg.dependencies[packageName], 'Check changed Snack dependency ' + dep);
    versions[dep] = resolved.version;
    dependencies[dep] = resolved;
  }
  return {
    manifest: { name, sdkVersion: version, dependencies: versions, description: 'GitHub main ' + sha + ' preview ' + run },
    code: prepared.code, dependencies, isDraft: false,
  };
}

/**
 * @param {NodeJS.ProcessEnv} env
 * @param {Preview} prepared
 * @param {Package} pkg
 */
export async function publish(env, prepared, pkg, request = json) {
  assert.equal(env.GITHUB_REPOSITORY, repo);
  assert.equal(env.GITHUB_REF, 'refs/heads/main');
  const sha = env.GITHUB_SHA;
  assert.ok(sha && env.GITHUB_RUN_NUMBER);
  const saved = await request(endpoint, { headers: { 'Snack-Api-Version': '3.0.0', 'Cache-Control': 'no-cache' } });
  const body = buildPayload(saved, prepared, pkg, sha, env.GITHUB_RUN_NUMBER);
  const head = await request('https://api.github.com/repos/' + repo + '/commits/main', { token: env.GH_TOKEN });
  if (head.sha !== sha) return null;

  // Publish the already public app as a standalone Snack revision. Do not send
  // any personal credentials to Expo or modify the user's named saved Snack.
  const result = await request(api + '/v2/snack/save', {
    body, headers: { 'Snack-Api-Version': '3.0.0' },
  });
  const id = result.hashId ?? result.id?.replace(/^@snack\//, '');
  assert.ok(typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{3,100}$/.test(id), 'Invalid Expo snapshot ID.');
  for (let n = 0; n < 5; ++n) {
    if (n) await new Promise(resolve => setTimeout(resolve, 2000));
    const remote = await request(api + '/v2/snack/' + id, {
      headers: { 'Snack-Api-Version': '3.0.0', 'Cache-Control': 'no-cache' },
    });
    if (!remote.isDraft && remote.manifest.name === name && remote.manifest.sdkVersion === version
      && remote.manifest.description === body.manifest.description
      && Object.keys(remote.code).length === Object.keys(body.code).length
      && Object.entries(body.code).every(([file, value]) => remote.code[file]?.contents === value.contents)
      && Object.entries(body.dependencies).every(([dep, value]) => remote.dependencies?.[dep]?.version === value.version
        && (!Object.hasOwn(controls, dep) || remote.dependencies[dep].handle === value.handle))) {
      console.log('Verified all files and dependencies at https://snack.expo.dev/' + id + ' for ' + sha);
      return id;
    }
  }
  throw Error('Expo snapshot did not match the app. Keep the last verified preview.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.ok(process.env.RUNNER_TEMP && process.env.GITHUB_OUTPUT);
  const id = await publish(process.env, read(join(process.env.RUNNER_TEMP, 'snack.json')), read('package.json'));
  if (id) appendFileSync(process.env.GITHUB_OUTPUT, 'id=' + id + '\n');
  else console.log('A newer push already exists. Skipping this one.');
}
