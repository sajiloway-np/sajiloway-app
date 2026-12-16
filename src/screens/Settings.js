// Settings (menu bar): your account, look (Light / Dark / Auto), language, notifications, help, sign out.
import React, { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Constants from 'expo-constants';
import { C, getScheme } from '../theme';
import { getLang, t } from '../i18n';
import { useApp } from '../state';
import { SITE, APP_VERSION } from '../config';
import { openWeb } from '../links';
import { Button, Icon, Segmented, StackBack, T, useBottomGap } from '../ui';
import { NotifSheet } from '../ui/forms';
import TopBar, { TopBtn, TopPill, useTopGap } from '../ui/TopBar';

function Row({ icon, label, sub, onPress, right, danger, last }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, !last && { borderBottomWidth: 1, borderBottomColor: C.line }, pressed && { opacity: 0.6 }]} accessibilityRole="button">
      <View style={[s.ic, { backgroundColor: danger ? (getScheme() === 'dark' ? '#3a1d1e' : '#fdecea') : C.soft }]}>
        <Icon name={icon} size={19} color={danger ? C.red : C.k} />
      </View>
      <View style={{ flex: 1 }}>
        <T w="m" size={15.5} color={danger ? C.red : C.k}>{label}</T>
        {sub ? <T size={12.5} color={C.g}>{sub}</T> : null}
      </View>
      {right !== undefined ? right : <Icon name="next" size={17} color={C.g3} />}
    </Pressable>
  );
}

function Group({ title, children }) {
  return (
    <View style={{ marginTop: 22 }}>
      {title ? <T w="s" size={13} color={C.g} style={{ marginLeft: 6, marginBottom: 8 }}>{title}</T> : null}
      <View style={[s.group, { backgroundColor: C.card, borderColor: C.line }]}>{children}</View>
    </View>
  );
}

export default function Settings({ navigation, route }) {
  const app = useApp();
  const { token, me, lang, changeLang, signOut, themeMode, setThemeMode } = app;
  const top = useTopGap(8);
  const bottom = useBottomGap(10);
  const [notifOpen, setNotifOpen] = useState(false);
  const m = me && me.me;
  const counts = (me && me.counts) || {};
  const p = route.params || {};

  useEffect(() => {
    if (p.open === 'notif') setNotifOpen(true);
  }, [p.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const out = () => {
    if (Platform.OS === 'web') return signOut();
    Alert.alert(t('Sign out of this phone?'), '', [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Sign out'), style: 'destructive', onPress: signOut },
    ]);
  };
  const web = (path) => () => openWeb(SITE + path);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingBottom: bottom, paddingHorizontal: 18, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <StackBack route={route} navigation={navigation} />
        {token ? (
          <View style={[s.profile, { backgroundColor: C.y }]}>
            <View style={s.ring} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={s.av}>
                {m && m.avatar ? <Image source={{ uri: m.avatar }} style={{ width: 62, height: 62 }} /> : <T w="b" size={22} color="#fff">{(m && m.initials) || '•'}</T>}
              </View>
              <View style={{ flex: 1 }}>
                <T w="b" size={19} color="#141414" lines={1}>{(m && m.name) || ''}</T>
                <T size={13.5} color="rgba(20,20,20,.7)" lines={1}>{(m && (m.email || m.phone)) || ''}</T>
              </View>
            </View>
            <View style={s.stats}>
              {[
                [counts.publish || 0, t('My ads')],
                [app.saved.length, t('Saved ads')],
                [counts.unread || 0, t('New messages')],
              ].map(([n, l], k) => (
                <View key={k} style={[s.stat, { backgroundColor: 'rgba(255,255,255,.55)' }]}>
                  <T w="b" size={19} color="#141414">{String(n)}</T>
                  <T size={11.5} color="rgba(20,20,20,.7)" center lines={1}>{l}</T>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={[s.profile, { backgroundColor: C.card, borderWidth: 1, borderColor: C.line }]}>
            <T w="b" size={20}>{t('Your SajiloWay account')}</T>
            <T size={14} color={C.g} style={{ marginTop: 4 }}>{t('Sign in to post ads, chat and save your favourites.')}</T>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Button kind="dk" title={t('Log in')} onPress={() => navigation.navigate('Login', { mode: 'in' })} full={false} style={{ flex: 1, paddingHorizontal: 12 }} />
              <Button kind="y" title={t('Create account')} onPress={() => navigation.navigate('Login', { mode: 'up' })} full={false} style={{ flex: 1.45, paddingHorizontal: 12 }} />
            </View>
          </View>
        )}

        <Group title={t('Appearance')}>
          <View style={{ padding: 10 }}>
            <Segmented
              value={themeMode}
              onChange={setThemeMode}
              items={[
                { value: 'light', label: t('Light'), icon: 'sun' },
                { value: 'dark', label: t('Dark'), icon: 'moon' },
                { value: 'auto', label: t('Auto'), icon: 'auto' },
              ]}
            />
            <T size={12} color={C.g} center style={{ marginTop: 8 }}>{t('Auto follows your phone’s setting.')}</T>
          </View>
        </Group>

        <Group title={t('Language')}>
          <View style={{ padding: 10 }}>
            <Segmented value={lang} onChange={changeLang} items={[{ value: 'en', label: 'English' }, { value: 'ne', label: 'नेपाली' }]} />
          </View>
        </Group>

        {token ? (
          <Group title={t('Your account')}>
            <Row icon="ads" label={t('My ads')} onPress={web('/account/#ads')} />
            <Row icon="chat" label={t('Messages')} onPress={web('/account/#chat')} />
            <Row icon="user" label={t('Profile')} onPress={web('/account/#profile')} />
            <Row icon="devices" label={t('Devices signed in')} onPress={web('/account/#devices')} last />
          </Group>
        ) : null}

        <Group title={t('App')}>
          <Row icon="bell" label={t('Notifications')} sub={t('Choose what this phone should tell you about.')} onPress={() => setNotifOpen(true)} />
          <Row icon="help" label={t('Help & support')} onPress={web('/help/')} />
          <Row icon="doc" label={t('Terms & privacy')} onPress={web('/terms-of-service/')} last />
        </Group>

        {token ? (
          <Group>
            <Row icon="out" label={t('Sign out')} onPress={out} danger right={null} last />
          </Group>
        ) : null}

        <T size={12} color={C.g3} center style={{ marginTop: 22 }}>
          SajiloWay · {t('Version %s', (Constants.expoConfig && Constants.expoConfig.version) || APP_VERSION)}
        </T>
      </ScrollView>

      <TopBar>
        <TopPill style={{ paddingLeft: 16 }}>
          <T w="b" size={18} lines={1} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.5 }}>{t('Settings')}</T>
        </TopPill>
      </TopBar>
      <NotifSheet open={notifOpen} onClose={() => setNotifOpen(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  profile: { borderRadius: 28, padding: 18, overflow: 'hidden' },
  ring: { position: 'absolute', right: -60, top: -70, width: 200, height: 200, borderRadius: 100, borderWidth: 32, borderColor: 'rgba(0,0,0,.05)' },
  av: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#141414', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  stats: { flexDirection: 'row', gap: 8, marginTop: 16 },
  stat: { flex: 1, alignItems: 'center', borderRadius: 18, paddingVertical: 10 },
  group: { borderRadius: 24, borderWidth: 1, paddingHorizontal: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 8 },
  ic: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
