import { strict as assert } from 'node:assert';
import test from 'node:test';
import React from 'react';
import { loadModule } from './render-module.mjs';

const google = {
  enabled: true, web: '123-server.apps.googleusercontent.com',
  ios: '123-ios.apps.googleusercontent.com', android: '123-android.apps.googleusercontent.com',
};
const success = { type: 'success', data: { idToken: 'google-id-token', user: { email: 'ignored' } } };
const i18n = loadModule('src/i18n.js', {});
class ApiError extends Error {}

function button(OS, options = {}) {
  const calls = [];
  const cleanups = [];
  const native = {
    Platform: { OS }, StyleSheet: { create: style => style },
    Alert: { alert: (...args) => calls.push(['alert', ...args]) },
  };
  const sdk = {
    configure: params => calls.push(['configure', params]),
    checkPlayServices: () => calls.push(['play']),
    presentExplicitSignIn: () => {
      calls.push(['choose']);
      return options.choose ? options.choose() : success;
    },
  };
  const credential = options.preview ? loadModule('src/googleSignIn.js', {}) : loadModule('src/googleSignIn.native.js', {
    expo: { isRunningInExpoGo: () => !!options.go },
    'expo-constants': { expoConfig: { extra: { googleIosClientId: options.ios ?? google.ios } } },
    'react-native': native,
    get 'react-native-nitro-google-signin'() { calls.push(['load']); return { GoogleOneTapSignIn: sdk }; },
  });
  const app = {
    config: { google: options.ids || google }, deviceId: () => 'device',
    signedIn: (...args) => calls.push(['session', ...args]),
  };
  const { GoogleButton } = loadModule('src/screens/Login.js', {
    react: { ...React, useRef: current => ({ current }), useState: value => [value, () => {}],
      useEffect: effect => cleanups.push(effect()) },
    'react-native': native, 'expo-image': { Image: 'Image' }, 'react-native-safe-area-context': {},
    '../ui/usePullRefresh': {}, '../navigator': {}, '../ui/KeyboardFrame': {}, '../theme': {},
    '../ui/Pressable': 'Pressable', '../i18n': i18n, '../ui/TopBar': {}, '../ui/forms': {},
    '../ui/googleMark': {}, '../ui': { T: 'Text', toast: message => calls.push(['toast', message]) },
    '../state': { useApp: () => app }, '../googleSignIn': credential,
    '../api': {
      ApiError, post(path, body, { signal }) {
        calls.push(['post', path, body, signal.aborted]);
        return options.post ? options.post() : { token: 'app-token', me: { id: 9 } };
      },
    },
  });
  const control = GoogleButton({
    active: options.active, onEmail: () => calls.push(['email']), onDone: () => calls.push(['done']),
  });
  return { calls, press: control?.props.onPress, unmount: () => cleanups.forEach(fn => fn?.()) };
}

for (const os of ['ios', 'android']) {
  test(os + ' exchanges only the Google ID token once, then uses the app session and closes login', async () => {
    const { calls, press } = button(os);
    await Promise.all([press(), press()]);
    assert.deepEqual(calls, [
      ['load'], ['configure', os === 'ios' ? { webClientId: google.web, iosClientId: google.ios } : { webClientId: google.web }],
      ...(os === 'android' ? [['play']] : []), ['choose'],
      ['post', '/app/google', { id_token: 'google-id-token', device_id: 'device', platform: os }, false],
      ['session', 'app-token', { id: 9 }], ['done'],
    ]);
  });
  test(os + ' with only a web client, wrong build ID or Expo Go offers email without loading native code', async () => {
    for (const options of [
      { ids: { enabled: true, web: google.web } }, { ids: { ...google, web: '' } },
      { ids: { ...google, [os]: google.web } }, { go: true }, { preview: true },
      ...(os === 'ios' ? [{ ios: '123-other.apps.googleusercontent.com' }] : []),
    ]) {
      const { calls, press } = button(os, options);
      await press();
      assert.deepEqual(calls.map(x => x[0]), ['alert']);
      assert.match(calls[0][2], options.go || options.preview ? /preview/ : /set up/);
      calls[0][3][1].onPress();
      assert.deepEqual(calls.at(-1), ['email']);
    }
  });
}

test('browser preview offers email, while disabled Google and inactive login never open Google', async () => {
  const web = button('web', { preview: true });
  await web.press();
  assert.deepEqual(web.calls.map(x => x[0]), ['toast', 'email']);
  assert.equal(button('ios', { ids: { enabled: false } }).press, undefined);
  const inactive = button('ios', { active: false });
  await inactive.press();
  assert.deepEqual(inactive.calls, []);
});

test('cancelling the chooser or closing login while waiting never starts a session', async () => {
  const cancelled = button('ios', { choose: () => ({ type: 'cancelled' }) });
  await cancelled.press();
  assert.deepEqual(cancelled.calls.at(-1), ['choose']);
  const late = button('ios');
  const first = late.press();
  late.unmount();
  await first;
  assert.deepEqual(late.calls.at(-1), ['choose']);
  const duringPost = button('ios', { post() {
    duringPost.unmount();
    return { token: 'late-token', me: { id: 1 } };
  } });
  await duringPost.press();
  assert.equal(duringPost.calls.at(-1)[0], 'post');
});

test('missing tokens and provider errors cannot sign in or display native error details', async () => {
  for (const options of [
    { choose: () => ({ type: 'success', data: {} }) },
    { choose: () => { throw Error('private provider data'); } }, { post: () => ({ me: { id: 9 } }) },
  ]) {
    const { calls, press } = button('android', options);
    await press();
    assert.equal(calls.at(-1)[0], 'alert');
    assert.doesNotMatch(calls.at(-1)[2], /private/);
    assert.ok(!calls.some(([name]) => name === 'session' || (options.choose && name === 'post')));
  }
  const blocked = button('ios', { post: () => { throw new ApiError('Please check your account.'); } });
  await blocked.press();
  assert.equal(blocked.calls.at(-1)[2], 'Please check your account.');
});
