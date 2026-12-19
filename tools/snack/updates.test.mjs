import { strict as assert } from 'node:assert';
import test from 'node:test';
import React from 'react';
import { loadModule } from './render-module.mjs';

const store = {
  android: 'https://play.google.com/store/apps/details?id=com.sajiloway.app',
  ios: 'https://apps.apple.com/np/app/sajiloway/id123456789',
};
const config = { store, min_version: { android: '1.10', ios: '1.9.1' } };
const build = { version: '1.9', android: { package: 'com.sajiloway.app' } };
function load(OS, env = 'standalone', onboarded = true) {
  const links = [];
  let dismissed = '';
  const mod = loadModule('src/ui/UpdateNotice.js', {
    react: { ...React, useState: () => [dismissed, version => { dismissed = version; }] },
    'expo-constants': { expoConfig: build, executionEnvironment: env },
    'react-native': { Platform: { OS }, Linking: { openURL: url => links.push(url) } },
    '../state': { useApp: () => ({ config, lang: 'en', onboarded }) },
    './index': { Button: 'Button', T: 'Text' }, './Sheet': 'Sheet', '../i18n': { t: key => key },
  });
  return { ...mod, links };
}

for (const OS of ['ios', 'android']) {
  test(OS + ' compares numeric version components and accepts only the correct product store URL', () => {
    const { updateTarget } = load(OS);
    assert.equal(updateTarget(config, OS, build), store[OS]);
    for (const version of ['1.9', '1.9.0', '1.8.11', '1.0.100', '1.9.0.8', '1.bad', '9..0', '']) {
      assert.equal(updateTarget({ ...config, min_version: { [OS]: version } }, OS, build), '');
    }
    for (const url of ['', 'https://play.google.com.evil.invalid/store/apps/details?id=com.sajiloway.app',
      'https://play.google.com/store/apps/details?id=com.other.app', 'https://apps.apple.com/np/app/unknown',
      'https://apps.apple.com@invalid.example/app/id123456789', store[OS].replace('https:', 'http:'),
      store[OS === 'ios' ? 'android' : 'ios']]) {
      assert.equal(updateTarget({ ...config, store: { [OS]: url } }, OS, build), '');
    }
  });
  test(OS + ' update prompt waits for production onboarding, supports dismissal, and opens the store only on tap', async () => {
    const { default: Notice, links } = load(OS);
    globalThis.__DEV__ = true;
    try {
      assert.equal(Notice({}), null);
      globalThis.__DEV__ = false;
      assert.equal(load(OS, 'storeClient').default({}), null);
      assert.equal(load(OS, 'standalone', false).default({}), null);
      assert.equal(load('web').default({}), null);
      assert.equal(Notice({ active: false }).props.open, false);
      const sheet = Notice({});
      assert.equal(sheet.props.open, true);
      sheet.props.onClose();
      assert.equal(Notice({}).props.open, false);
      assert.deepEqual(links, []);
      const fresh = load(OS);
      await fresh.default({}).props.children[1].props.onPress();
      assert.deepEqual(fresh.links, [store[OS]]);
    } finally {
      delete globalThis.__DEV__;
    }
  });
}
