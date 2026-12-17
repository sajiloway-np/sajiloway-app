// Parts that move into the app in the next updates (post an ad, chat, map, my ads):
// a clear page with a button that opens the same page of the website inside the app.
import { usePullRefresh } from '../ui/usePullRefresh';
import React from 'react';
import { ScrollView, View } from 'react-native';
import { C } from '../theme';
import { useApp } from '../state';
import { getLang, t } from '../i18n';
import { SITE } from '../config';
import { openWeb } from '../links';
import { Button, Icon, StackBack, T, useBottomGap } from '../ui';
import TopBar, { TopBtn, TopPill, useTopGap } from '../ui/TopBar';
import { SceneBody } from '../navigator';

const PAGES = {
  post: { icon: 'plus', title: 'Post an ad', text: 'Sell anything in minutes – it is free.', path: '/account/#post' },
  chat: { icon: 'chat', title: 'Messages', text: 'Your chats with buyers and sellers.', path: '/account/#chat' },
  map: { icon: 'map', title: 'Map', text: 'See ads on the map.', path: '/map/' },
  myads: { icon: 'ads', title: 'My ads', text: 'My ads, edits and stats.', path: '/account/#ads' },
};

export default function WebTab({ route, navigation }) {
  const top = useTopGap(8);
  const bottom = useBottomGap(10);
  const { loadConfig } = useApp();
  const pull = usePullRefresh(() => loadConfig(true), top);
  const p = PAGES[(route.params && route.params.page) || 'post'] || PAGES.post;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SceneBody>
      <ScrollView {...pull.props} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 18, paddingBottom: bottom, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <StackBack route={route} navigation={navigation} />
        <View style={{ backgroundColor: '#0a0a0a', borderRadius: 30, padding: 24, alignItems: 'center', overflow: 'hidden' }}>
          <View style={{ position: 'absolute', right: -60, top: -60, width: 200, height: 200, borderRadius: 100, borderWidth: 30, borderColor: 'rgba(255,221,0,.08)' }} />
          <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: '#ffdd00', alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
            <Icon name={p.icon} size={36} color="#141414" width={1.9} />
          </View>
          <T w="b" size={24} color="#fff" center style={{ marginTop: 18 }}>{t(p.title)}</T>
          <T size={14.5} color="rgba(255,255,255,.72)" center style={{ marginTop: 6, maxWidth: 300 }}>{t(p.text)}</T>
          <Button title={t('Open on the website')} iconRight="arrow" onPress={() => openWeb(SITE + p.path, t(p.title))} style={{ marginTop: 22, alignSelf: 'stretch' }} />
        </View>
        <T size={12.5} color={C.g2} center style={{ marginTop: 14, paddingHorizontal: 20 }}>{t('Opens on the website for now – it moves into the app in the next updates.')}</T>
      </ScrollView>
      </SceneBody>
      {pull.indicator}
      <TopBar>
        <TopPill style={{ paddingLeft: 16 }}>
          <T w="b" size={18} lines={1} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.5 }}>{t(p.title)}</T>
        </TopPill>
      </TopBar>
    </View>
  );
}
