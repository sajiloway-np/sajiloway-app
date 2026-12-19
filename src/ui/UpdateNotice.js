import React, { useState } from 'react';
import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import { useApp } from '../state';
import { t } from '../i18n';
import { Button, T, toast } from './index';
import Sheet from './Sheet';

function versionParts(value) {
  if (typeof value !== 'string' || !/^\d{1,8}(?:\.\d{1,8}){0,2}$/.test(value)) return null;
  const [major, minor = 0, patch = 0] = value.split('.').map(Number);
  return [major, minor, patch];
}

// Ignore empty, malformed or unrelated destinations. Send only the product
// URL to the OS, without forwarding tracking or redirect parameters.
export function updateTarget(config, platform, build) {
  const current = versionParts(build?.version);
  const minimum = versionParts(config?.min_version?.[platform]);
  const link = config?.store?.[platform];
  if (!current || !minimum || typeof link !== 'string' || !link) return '';
  const first = minimum.findIndex((part, i) => part !== current[i]);
  if (first < 0 || minimum[first] < current[first]) return '';
  try {
    const url = new URL(link);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    if (platform === 'android' && url.hostname === 'play.google.com' && url.pathname === '/store/apps/details') {
      const id = url.searchParams.get('id');
      if (id && id === build.android?.package) return 'https://play.google.com/store/apps/details?id=' + id;
    }
    if (platform === 'ios' && url.hostname === 'apps.apple.com' &&
        /^\/(?:[a-z]{2}\/)?app\/(?:[\w%-]+\/)?id[1-9]\d+\/?$/i.test(url.pathname)) {
      return url.origin + url.pathname;
    }
  } catch {
    // Bad dashboard settings should never block access to the app.
  }
  return '';
}

export default function UpdateNotice({ active = true }) {
  const { config, lang, onboarded } = useApp();
  const [dismissed, setDismissed] = useState('');
  if (__DEV__ || Platform.OS === 'web' || !onboarded || Constants.executionEnvironment === 'storeClient') return null;
  const target = updateTarget(config, Platform.OS, Constants.expoConfig);
  if (!target) return null;
  const version = config.min_version[Platform.OS];
  const ne = lang === 'ne';
  const close = () => setDismissed(version);
  const update = async () => {
    close();
    try {
      await Linking.openURL(target);
    } catch {
      toast(ne ? 'स्टोर खोल्न सकिएन। पछि फेरि प्रयास गर्नुहोस्।' : 'Could not open the store. Please try again later.');
    }
  };
  return (
    <Sheet open={active && dismissed !== version} onClose={close} title={ne ? 'अपडेट उपलब्ध छ' : 'Update available'}>
      <T center>{ne ? 'SajiloWay को नयाँ संस्करण उपलब्ध छ।' : 'A newer version of SajiloWay is available.'}</T>
      <Button kind="dk" title={ne ? 'अपडेट गर्नुहोस्' : 'Update'} onPress={update} style={{ marginTop: 18 }} />
      <Button kind="link" title={t('Not now')} onPress={close} style={{ marginTop: 6 }} />
    </Sheet>
  );
}
