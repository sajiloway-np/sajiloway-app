// Parts that move into the app in the next updates (post an ad, chat, map, my ads):
// a clear screen with a button that opens the same page of the website inside the app.
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { t } from '../i18n';
import { SITE } from '../config';
import { openWeb } from '../links';
import { Button, Card, Icon, T , StackBack } from '../ui';

const PAGES = {
  post: { icon: 'plus', title: 'Post an ad', text: 'Sell anything in minutes – it is free.', path: '/account/#post' },
  chat: { icon: 'chat', title: 'Messages', text: 'Your chats with buyers and sellers.', path: '/account/#chat' },
  map: { icon: 'map', title: 'Map', text: 'See ads on the map.', path: '/map/' },
  myads: { icon: 'ads', title: 'My ads', text: 'My ads, edits and stats.', path: '/account/#ads' },
};

export default function WebTab({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const p = PAGES[(route.params && route.params.page) || 'post'] || PAGES.post;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: 120, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
      <StackBack route={route} navigation={navigation} />
      <T w="b" size={26} style={{ marginBottom: 14 }}>{t(p.title)}</T>
      <Card style={{ alignItems: 'center', paddingVertical: 34 }}>
        <View style={{ width: 78, height: 78, borderRadius: 39, backgroundColor: C.y, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={p.icon} size={34} width={1.8} />
        </View>
        <T w="b" size={19} center style={{ marginTop: 16 }}>{t(p.title)}</T>
        <T size={14.5} color={C.g} center style={{ marginTop: 6, maxWidth: 300 }}>{t(p.text)}</T>
        <Button title={t('Open on the website')} icon="next" onPress={() => openWeb(SITE + p.path)} style={{ marginTop: 20, alignSelf: 'stretch' }} />
        <T size={12.5} color={C.g2} center style={{ marginTop: 12, maxWidth: 300 }}>{t('Opens on the website for now – it moves into the app in the next updates.')}</T>
      </Card>
    </ScrollView>
  );
}
