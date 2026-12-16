// About SajiloWay: the logo, the app's version below it, then the pages about SajiloWay (open inside the app).
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Constants from 'expo-constants';
import { C, shadow } from '../theme';
import { getLang, t } from '../i18n';
import { useApp } from '../state';
import { APP_VERSION } from '../config';
import { openWeb, sitePage } from '../links';
import { Icon, LOGO, T } from '../ui';
import TopBar, { TopBtn, TopPill, useTopGap } from '../ui/TopBar';

function Row({ icon, label, onPress, last }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, !last && { borderBottomWidth: 1, borderBottomColor: C.line }, pressed && { opacity: 0.6 }]} accessibilityRole="button">
      <View style={[s.ic, { backgroundColor: C.soft }]}>
        <Icon name={icon} size={19} color={C.k} />
      </View>
      <T w="m" size={15.5} style={{ flex: 1 }}>{label}</T>
      <Icon name="next" size={17} color={C.g3} />
    </Pressable>
  );
}

export default function About({ navigation }) {
  const { config } = useApp();
  const top = useTopGap(12);
  const version = (Constants.expoConfig && Constants.expoConfig.version) || APP_VERSION;
  const page = (key, title) => () => openWeb(sitePage(config, key), title);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingBottom: 40, paddingHorizontal: 18, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <View style={{ alignItems: 'center', paddingVertical: 26 }}>
          <View style={[s.logo, shadow()]}>
            <Image source={LOGO} style={{ width: 78, height: 78 }} contentFit="contain" accessibilityLabel="SajiloWay" />
          </View>
          <T w="b" size={26} style={{ marginTop: 16, letterSpacing: -0.6 }}>SajiloWay</T>
          <T size={14} color={C.g} style={{ marginTop: 4 }}>{t('Version %s', version)}</T>
          <T size={14} color={C.g} center style={{ marginTop: 12, maxWidth: 320 }}>{t('Buy and sell anything across Nepal – cars, homes, phones and more. Free and easy.')}</T>
        </View>
        <View style={[s.group, { backgroundColor: C.card, borderColor: C.line }]}>
          <Row icon="info" label={t('About us')} onPress={page('about', t('About us'))} />
          <Row icon="shield" label={t('Privacy policy')} onPress={page('privacy', t('Privacy policy'))} />
          <Row icon="doc" label={t('Terms of service')} onPress={page('terms', t('Terms of service'))} />
          <Row icon="mail" label={t('Contact us')} onPress={page('contact', t('Contact us'))} last />
        </View>
        <T size={12} color={C.g3} center style={{ marginTop: 22 }}>© {new Date().getFullYear()} SajiloWay</T>
      </ScrollView>
      <TopBar>
        <TopBtn name="back" onPress={() => navigation.goBack()} label={t('Back')} />
        <TopPill style={{ paddingLeft: 16 }}>
          <T w="b" size={17} lines={1} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.4 }}>{t('About')}</T>
        </TopPill>
      </TopBar>
    </View>
  );
}

const s = StyleSheet.create({
  logo: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
  group: { borderRadius: 24, borderWidth: 1, paddingHorizontal: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 8 },
  ic: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
