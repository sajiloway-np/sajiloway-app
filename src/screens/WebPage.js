// A page of the website shown inside the app (privacy, terms, about, contact, help, advertise, posting an ad …).
// The website shows it without its own header and footer (?sw_app=1, website 1.9.59), so it feels part of the app.
// params: { url, title }
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Platform, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { C } from '../theme';
import { getLang, t } from '../i18n';
import { T } from '../ui';
import TopBar, { TopBtn, TopPill, useTopGap } from '../ui/TopBar';

/** The address as the app opens it: the app mark and the app's language. */
export function appUrl(url) {
  if (!url) return url;
  const [base, hash] = url.split('#');
  const sep = base.indexOf('?') > -1 ? '&' : '?';
  return base + sep + 'sw_app=1&umc_l=' + (getLang() === 'ne' ? 'ne' : 'en') + (hash !== undefined ? '#' + hash : '');
}

export default function WebPage({ route, navigation, onBack }) {
  const top = useTopGap(0);
  const p = (route && route.params) || {};
  const back = onBack || (() => navigation.goBack());
  const src = useMemo(() => appUrl(p.url), [p.url]);
  const [loading, setLoading] = useState(true);

  // In the phone app (until the page viewer is built in): the in-app viewer, then back here.
  useEffect(() => {
    if (Platform.OS === 'web' || !src) return;
    WebBrowser.openBrowserAsync(src, { toolbarColor: C.bg, controlsColor: C.k, dismissButtonStyle: 'close', presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET })
      .catch(() => {})
      .finally(back);
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1, marginTop: top }}>
        {Platform.OS === 'web' && src
          ? React.createElement('iframe', {
              src,
              title: p.title || 'SajiloWay',
              onLoad: () => setLoading(false),
              style: { width: '100%', height: '100%', border: 0, background: C.bg },
            })
          : null}
        {loading ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 40, left: 0, right: 0, alignItems: 'center' }}>
            <ActivityIndicator color={C.k} />
          </View>
        ) : null}
      </View>
      <TopBar>
        <TopBtn name="back" onPress={back} label={t('Back')} />
        <TopPill style={{ paddingLeft: 16 }}>
          <T w="b" size={17} lines={1} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.4 }}>{p.title || 'SajiloWay'}</T>
        </TopPill>
        <View style={{ flex: 1 }} />
        <TopBtn name="globe" onPress={() => WebBrowser.openBrowserAsync(src).catch(() => {})} label={t('Open in browser')} />
      </TopBar>
    </View>
  );
}

/* For links on screens shown before the app's pages are ready (the welcome screens): the same page, on top. */
let SHOW = null;
export function showPage(url, title) {
  if (SHOW) SHOW({ url, title: title || '' });
  return !!SHOW;
}

export function PageHost() {
  const [page, setPage] = useState(null);
  useEffect(() => {
    SHOW = setPage;
    return () => {
      SHOW = null;
    };
  }, []);
  if (!page) return null;
  return (
    <Modal visible transparent={false} animationType="slide" onRequestClose={() => setPage(null)}>
      <WebPage route={{ params: page }} onBack={() => setPage(null)} />
    </Modal>
  );
}
