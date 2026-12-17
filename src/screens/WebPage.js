// A page of the website shown inside the app (privacy, terms, about, contact, help, advertise, posting an ad …).
// The website shows it without its own header and footer (?sw_app=1, website 1.9.59), so it feels part of the app.
// params: { url, title }
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Platform, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { C } from '../theme';
import { API } from '../config';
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
  const publicPage = Platform.OS === 'web' && ['about', 'privacy', 'terms', 'help'].includes(p.pageKey);
  const [html, setHtml] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!publicPage) return;
    let active = true;
    setLoading(true); setFailed(false); setHtml(null);
    fetch(API + '/app/page/' + p.pageKey + '?umc_l=' + (getLang() === 'ne' ? 'ne' : 'en'), { credentials: 'omit' })
      .then(r => { if (!r.ok) throw Error('Page unavailable'); return r.json(); })
      .then(data => { if (typeof data.html !== 'string') throw Error('Invalid page'); if (active) setHtml(data.html); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [publicPage, p.pageKey, src]);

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
        {publicPage ? (html !== null ? React.createElement('iframe', {
              title: p.title || 'SajiloWay',
              sandbox: 'allow-popups allow-popups-to-escape-sandbox',
              srcDoc: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src https: data:; style-src \'unsafe-inline\';"><base target="_blank" href="' + new URL(src).origin + '/"><style>body{font:16px/1.6 system-ui,sans-serif;margin:20px;color:#222;background:#fff;overflow-wrap:anywhere}img{max-width:100%;height:auto}a{color:#765900}h1,h2,h3{line-height:1.2}table{max-width:100%}</style></head><body>' + html + '</body></html>',
              style: { width: '100%', height: '100%', border: 0, background: C.bg },
            }) : failed ? <View style={{ padding: 24 }}><T>{getLang() === 'ne' ? 'पृष्ठ खोल्न सकिएन।' : 'Page unavailable. Use the globe button to open the website.'}</T></View> : null)
          : Platform.OS === 'web' && src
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
