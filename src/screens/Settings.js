// Settings (menu bar): your account · App (language, look, notifications) · About SajiloWay (privacy, terms, about)
// · Help & support (contact, FAQ, advertise) · sign out. Website pages open inside the app.
import React, { useEffect, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Pressable from '../ui/Pressable';
import { Image } from 'expo-image';
import Constants from 'expo-constants';
import { C, getScheme } from '../theme';
import { getLang, t } from '../i18n';
import { useApp, useAccountBadges } from '../state';
import { HAPTIC_LEVELS, TapFeedback } from '../haptics';
import { APP_VERSION } from '../config';
import { LOGO } from '../logoData';
import { Button, Icon, Segmented, StackBack, T, useBottomGap } from '../ui';
import BrandSwitch from '../ui/BrandSwitch';
import { usePullRefresh } from '../ui/usePullRefresh';
import { AccountPlaceholder } from '../ui/Member';
import { NotifSheet } from '../ui/forms';
import TopBar, { useTopGap } from '../ui/TopBar';
import { SceneBody } from '../navigator';

function Row({ icon, label, sub = undefined, onPress, right = undefined, danger = false, last = false }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, danger && { justifyContent: 'center' }, !last && { borderBottomWidth: 1, borderBottomColor: C.line }, pressed && { opacity: 0.6 }]} accessibilityRole="button">
      <View style={[s.ic, { backgroundColor: danger ? (getScheme() === 'dark' ? '#3a1d1e' : '#fdecea') : C.soft }]}>
        <Icon name={icon} size={19} color={danger ? C.red : C.k} />
      </View>
      <View style={danger ? null : { flex: 1 }}>
        <T w="m" size={15.5} color={danger ? C.red : C.k}>{label}</T>
        {sub ? <T size={12.5} color={C.g}>{sub}</T> : null}
      </View>
      {right !== undefined ? right : <Icon name="next" size={17} color={C.g3} />}
    </Pressable>
  );
}

function Group({ title = undefined, children }) {
  return (
    <View style={{ marginTop: 22 }}>
      {title ? <T accessibilityRole="header" w="s" size={13} color={C.g} style={{ marginLeft: 6, marginBottom: 8 }}>{title}</T> : null}
      <View style={[s.group, { backgroundColor: C.card, borderColor: C.line }]}>{children}</View>
    </View>
  );
}

function HapticSettings({ last }) {
  const { lang, haptics, changeHaptics, hapticLevel, changeHapticLevel } = useApp();
  const label = lang === 'ne' ? 'कम्पन' : 'Haptics';
  const levels = lang === 'ne'
    ? { subtle: 'हल्का', default: 'सामान्य', strong: 'तीव्र' }
    : { subtle: 'Subtle', default: 'Default', strong: 'Strong' };
  return (
    <View style={[s.block, { borderBottomColor: C.line }, last && { borderBottomWidth: 0 }]}>
      <View style={s.blockHead}>
        {/* Keep the label tappable without nesting the native switch in a button. */}
        <Pressable onPress={() => changeHaptics(!haptics)} accessible={false} focusable={false}
          style={[s.blockHead, { flex: 1, minHeight: 38 }]}>
          <View style={[s.ic, { backgroundColor: C.soft }]}><Icon name="devices" size={19} color={C.k} /></View>
          <View style={{ flex: 1 }}>
            <T w="m" size={15.5}>{label}</T>
            {haptics && <T size={12.5} color={C.g}>{lang === 'ne' ? 'संवेदनशीलता' : 'Sensitivity'}</T>}
          </View>
        </Pressable>
        <BrandSwitch label={label} value={haptics} onValueChange={changeHaptics} />
      </View>
      {haptics && <Segmented value={hapticLevel} onChange={changeHapticLevel}
        items={HAPTIC_LEVELS.map(value => ({ value, label: levels[value] }))} />}
    </View>
  );
}

export default function Settings({ navigation, route, active }) {
  const app = useApp();
  const { token, me, lang, changeLang, signOut, themeMode, setThemeMode } = app;
  const top = useTopGap(8);
  const bottom = useBottomGap(10);
  const inset = useSafeAreaInsets();
  const p = route.params || {};
  const pushEnabled = app.config?.push?.enabled !== false;
  const [notifOpen, setNotifOpen] = useState(pushEnabled && p.open === 'notif');
  if (notifOpen && !pushEnabled) setNotifOpen(false);
  const [lastKey, setLastKey] = useState(p.key);
  // Honor each notification shortcut once without reopening on an unrelated render.
  if (lastKey !== p.key) {
    setLastKey(p.key);
    if (pushEnabled && p.open === 'notif') setNotifOpen(true);
  }
  const m = me && me.me;
  const stats = [
    ['ads', t('My ads')],
    ['saved', t('Saved ads')],
    ['unread', t('New messages')],
  ];
  useAccountBadges(active);
  const pull = usePullRefresh(() => token ? Promise.all([app.refreshAccount(), app.loadConfig(true)]) : app.loadConfig(true), top, active);

  const out = () => {
    if (Platform.OS === 'web') return signOut();
    Alert.alert(t('Sign out of this phone?'), '', [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Sign out'), style: 'destructive', onPress: signOut },
    ]);
  };
  const account = section => () => navigation.push('Account', { section });
  const [brand, setBrand] = useState(null);
  const logo = (Platform.OS === 'web' ? './' : 'https://sajiloway-np.github.io/sajiloway-app/') + 'info/header-logo.json';
  useEffect(() => {
    let active = true;
    fetch(logo).then(r => r.json()).then(uri => {
      if (active && typeof uri === 'string' && uri.startsWith('data:image/')) setBrand({ uri });
    }).catch(() => {});
    return () => { active = false; };
  }, [logo]);
  const page = key => () => navigation.push('Info', { page: key });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SceneBody>
      <ScrollView {...pull.props} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingBottom: bottom, paddingHorizontal: Math.max(18, inset.left, inset.right), width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <StackBack route={route} navigation={navigation} />
        {token && !m ? <AccountPlaceholder compact /> : token ? (
          <Pressable testID="account-card" accessibilityRole="button" accessibilityLabel={t('Your account')}
            accessibilityValue={{ text: [m.name, ...stats.map(([key, label]) => label + ' ' + (app.totals[key] ?? '–'))].join(', ') }}
            onPress={account('overview')} style={[s.profile, { backgroundColor: C.y }]}>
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
              {stats.map(([key, l]) => (
                <View key={key} style={[s.stat, { backgroundColor: 'rgba(255,255,255,.55)' }]}>
                  <T testID={'account-count-' + key} w="b" size={19} color="#141414">{String(app.totals[key] ?? '–')}</T>
                  <T size={11.5} color="rgba(20,20,20,.7)" center lines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{l}</T>
                </View>
              ))}
            </View>
          </Pressable>
        ) : (
          <View style={[s.profile, { backgroundColor: C.card, borderWidth: 1, borderColor: C.line }]}>
            <T w="b" size={20}>{t('Your SajiloWay account')}</T>
            <T size={14} color={C.g} style={{ marginTop: 4 }}>{t('Sign in to post ads, chat and save your favourites.')}</T>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Button kind="dk" title={t('Log in')} onPress={() => navigation.navigate('SettingsLogin', { mode: 'in' })} full={false} style={{ flex: 1, paddingHorizontal: 12 }} />
              <Button kind="y" title={t('Create account')} onPress={() => navigation.navigate('SettingsLogin', { mode: 'up' })} full={false} style={{ flex: 1, paddingHorizontal: 12 }} />
            </View>
          </View>
        )}

        {token ? (
          <Group title={t('Your account')}>
            <Row icon="ads" label={t('My ads')} onPress={account('ads')} />
            <Row icon="chat" label={t('Messages')} onPress={account('chat')} />
            <Row icon="user" label={t('Profile')} onPress={account('profile')} />
            <Row icon="devices" label={t('Devices signed in')} onPress={account('devices')} last />
          </Group>
        ) : null}

        {/* App: language, look, notifications */}
        <Group title={t('App')}>
          <View style={[s.block, { borderBottomColor: C.line }]}>
            <View style={s.blockHead}>
              <View style={[s.ic, { backgroundColor: C.soft }]}><Icon name="globe" size={19} color={C.k} /></View>
              <T w="m" size={15.5}>{t('Language')}</T>
            </View>
            <Segmented value={lang} onChange={changeLang} items={[{ value: 'en', label: 'English' }, { value: 'ne', label: 'नेपाली' }]} />
          </View>
          <View style={[s.block, { borderBottomColor: C.line }]}>
            <View style={s.blockHead}>
              <View style={[s.ic, { backgroundColor: C.soft }]}><Icon name={themeMode === 'dark' ? 'moon' : themeMode === 'light' ? 'sun' : 'auto'} size={19} color={C.k} /></View>
              <View style={{ flex: 1 }}>
                <T w="m" size={15.5}>{t('Appearance')}</T>
              </View>
            </View>
            <Segmented
              value={themeMode}
              onChange={setThemeMode}
              items={[
                { value: 'light', label: t('Light'), icon: 'sun' },
                { value: 'dark', label: t('Dark'), icon: 'moon' },
                { value: 'auto', label: t('Auto'), icon: 'auto' },
              ]}
            />
          </View>
          {/* Toggling off stays silent. A level change previews its new strength once. */}
          <TapFeedback.Provider value={null}><HapticSettings last={!pushEnabled} /></TapFeedback.Provider>
          {pushEnabled && <Row icon="bell" label={t('Notifications')} onPress={() => setNotifOpen(true)} last />}
        </Group>

        <Group title={t('About SajiloWay')}>
          <Row icon="shield" label={t('Privacy policy')} onPress={page('privacy')} />
          <Row icon="doc" label={t('Terms of service')} onPress={page('terms')} />
          <Row icon="info" label={t('About us')} onPress={() => navigation.navigate('About')} last />
        </Group>

        <Group title={t('Help & support')}>
          <Row icon="mail" label={t('Contact us')} onPress={page('contact')} />
          <Row icon="help" label={t('FAQ')} onPress={page('help')} />
          <Row icon="megaphone" label={t('Advertise')} onPress={page('advertise')} last />
        </Group>

        {token ? (
          <Group>
            <Row icon="out" label={t('Sign out')} onPress={out} danger right={null} last />
          </Group>
        ) : null}

        <View testID="settings-logo" style={{ marginTop: 32, alignSelf: 'center', backgroundColor: app.scheme === 'dark' ? '#fff' : 'transparent', borderRadius: 14, padding: 10 }}>
          <Image accessibilityLabel="SajiloWay" source={brand || LOGO} onError={() => setBrand(null)} style={{ width: 146, height: 40 }} contentFit="contain" />
        </View>
        <T size={12} color={C.g3} center style={{ marginTop: 8 }}>
          SajiloWay · {t('Version %s', (Constants.expoConfig && Constants.expoConfig.version) || APP_VERSION)}
        </T>
      </ScrollView>
      {pull.indicator}
      </SceneBody>

      <TopBar heading={
        <T w="b" size={18} lines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flexShrink: 1, letterSpacing: getLang() === 'ne' ? 0 : -0.5 }}>{t('Settings')}</T>
      } />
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
  block: { paddingHorizontal: 8, paddingTop: 12, paddingBottom: 14, borderBottomWidth: 1, gap: 12 },
  blockHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ic: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
