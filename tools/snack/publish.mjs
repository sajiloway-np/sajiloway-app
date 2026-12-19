// Use only Node built-ins in the step with credentials. Keep the existing Snack's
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
    const resolved = saved.dependencies[dep];
    assert.ok(resolved?.version && !resolved.error, 'Missing Snack resolution for ' + dep);
    assert.equal(resolved.version, pkg.dependencies[dep], 'Check changed Snack dependency ' + dep);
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
  const token = env.SAJILOWAY_SNACK_TOKEN?.trim();
  const getSnack = () => request(endpoint, {headers: {'Snack-Api-Version': '3.0.0', 'Cache-Control': 'no-cache'}});
  const saved = await getSnack();
  const body = buildPayload(saved, prepared, pkg, sha, env.GITHUB_RUN_NUMBER);
  console.log('Verified saved SajiloWay-Preview and matching SDK 58 dependencies.');
  if (!token) {
    console.log('::notice::Dry run only. Set SAJILOWAY_SNACK_TOKEN, then run this workflow on main.');
    return 'dry-run';
  }
  const identity = await request(api + '/graphql', {
    token, body: { query: 'query PreviewOwner { meActor { ... on UserActor { username } } }' },
  });
  assert.ok(identity.data?.meActor?.username === 'sajiloway', 'Use a token for the sajiloway Expo account.');
  const head = await request('https://api.github.com/repos/' + repo + '/commits/main', { token: env.GH_TOKEN });
  if (head.sha !== sha) {
    console.log('Superseded by a newer push. Nothing sent.');
    return 'superseded';
  }
  const result = await request(api + '/v2/snack/save', {
    token, body, headers: { 'Snack-Api-Version': '3.0.0' },
  });
  // Expo's save response has optional identity fields. Independently check
  // the owner's named resource and every uploaded file before reporting success.
  if (result.accountSnackId != null) {
    assert.equal(result.accountSnackId, target, 'Unexpected saved preview identity.');
  }
  const named = result.id?.toLowerCase() === slug;
  const snapshot = typeof result.id === 'string' && /^[@a-zA-Z0-9_/-]+$/.test(result.id)
    && (!result.id.startsWith('@') || result.id.startsWith('@snack/'));
  console.log('Expo save response:', named ? 'named preview' : snapshot ? 'snapshot only' : 'unrecognized',
    'account ID returned:', !!result.accountSnackId);
  if (!named && !snapshot && result.id) throw Error('Unexpected preview name.');
  for (let n = 0; n < 5; ++n) {
    if (n) await new Promise(resolve => setTimeout(resolve, 2000));
    const remote = await getSnack();
    if (remote.accountSnackId === target && !remote.isDraft && remote.manifest.name === name
      && remote.manifest.description === body.manifest.description
      && Object.entries(body.code).every(([file, value]) => remote.code[file]?.contents === value.contents)) {
      console.log('Verified https://snack.expo.dev/' + slug + ' at ' + sha);
      return 'published';
    }
  }
  if (snapshot) throw Error('Expo saved a snapshot but left the named preview unchanged.');
  throw Error('Expo accepted the save but the new revision could not be verified.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.ok(process.env.RUNNER_TEMP);
  const status = await publish(process.env, read(join(process.env.RUNNER_TEMP, 'snack.json')), read('package.json'));
  const summaries = {
    'dry-run': 'Checks passed. No update was published. Add the SAJILOWAY_SNACK_TOKEN Actions secret and run this workflow again on main.',
    superseded: 'A newer commit is already on main. This run did not publish.',
    published: 'Verified the new version of [SajiloWay-Preview](https://snack.expo.dev/@sajiloway/sajiloway-preview).',
  };
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaries[status] + '\n');
  }
}
