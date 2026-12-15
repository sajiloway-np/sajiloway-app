// Account: sign in / create account, then profile menu, language, notifications, sign out.
import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { C, R } from '../theme';
import { t } from '../i18n';
import { post } from '../api';
import { useApp, TYPES } from '../state';
import { SITE, APP_VERSION } from '../config';
import { openWeb } from '../links';
import { askNotifications, notifState, openSettings, testNotification } from '../device';
import { Button, Card, Icon, Input, T, toast , StackBack } from '../ui';
import Sheet from '../ui/Sheet';

const NOTIF_LABELS = {
  chat: 'New messages',
  my_ads: 'My ads (live, needs changes, expiring)',
  comments: 'Comments on my ads',
  saved: 'Saved ads (price drops, sold)',
  near: 'New ads near me (once a day)',
  news: 'Offers & news',
};

export function SignInForm({ onDone, startMode = 'in' }) {
  const app = useApp();
  const [mode, setMode] = useState(startMode);
  const [v, setV] = useState({ login: '', password: '', name: '', email: '', phone: '', terms: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (x) => setV({ ...v, [k]: x });

  const go = async () => {
    setErr('');
    setBusy(true);
    try {
      const base = { device_id: app.deviceId(), platform: Platform.OS === 'ios' ? 'ios' : 'android' };
      const r =
        mode === 'in'
          ? await post('/app/signin', { ...base, login: v.login.trim(), password: v.password })
          : await post('/app/signup', { ...base, name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), password: v.password, terms: v.terms ? 1 : 0 });
      await app.signedIn(r.token, r.me);
      onDone && onDone();
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };

  return (
    <View>
      {mode === 'in' ? (
        <>
          <Input icon="user" placeholder={t('Email or phone')} value={v.login} onChangeText={set('login')} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" autoComplete="username" />
          <Input icon="shield" placeholder={t('Password')} value={v.password} onChangeText={set('password')} secureTextEntry textContentType="password" autoComplete="password" style={{ marginTop: 10 }} onSubmitEditing={go} returnKeyType="go" />
          <Pressable onPress={() => openWeb(SITE + '/signin/?action=lostpassword')} hitSlop={8} style={{ alignSelf: 'flex-end', marginTop: 10 }}>
            <T w="s" size={13.5} color={C.g}>{t('Forgot password?')}</T>
          </Pressable>
        </>
      ) : (
        <>
          <Input icon="user" placeholder={t('Full name')} value={v.name} onChangeText={set('name')} textContentType="name" autoComplete="name" />
          <Input icon="doc" placeholder={t('Email')} value={v.email} onChangeText={set('email')} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" style={{ marginTop: 10 }} />
          <Input icon="call" placeholder={t('Phone')} value={v.phone} onChangeText={set('phone')} keyboardType="phone-pad" textContentType="telephoneNumber" autoComplete="tel" style={{ marginTop: 10 }} />
          <Input icon="shield" placeholder={t('Password (at least 8 characters)')} value={v.password} onChangeText={set('password')} secureTextEntry textContentType="newPassword" autoComplete="new-password" style={{ marginTop: 10 }} />
          <Pressable onPress={() => setV({ ...v, terms: !v.terms })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }} accessibilityRole="checkbox" accessibilityState={{ checked: v.terms }}>
            <View style={[s.box, v.terms && { backgroundColor: C.k, borderColor: C.k }]}>{v.terms ? <Icon name="check" size={15} color="#fff" width={2.4} /> : null}</View>
            <T size={13.5} style={{ flex: 1 }}>
              {t('I accept the terms and privacy policy')}{' '}
              <T size={13.5} w="s" style={{ textDecorationLine: 'underline' }} onPress={() => openWeb(SITE + '/terms-of-service/')}>↗</T>
            </T>
          </Pressable>
        </>
      )}
      {err ? (
        <View style={s.err}>
          <T w="m" size={13.5} color={C.red}>{err}</T>
        </View>
      ) : null}
      <Button title={mode === 'in' ? t('Sign in') : t('Create account')} busy={busy} onPress={go} style={{ marginTop: 16 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 14, flexWrap: 'wrap' }}>
        <T size={14} color={C.g}>{mode === 'in' ? t('New to SajiloWay?') : t('Already have an account?')}</T>
        <Pressable onPress={() => { setErr(''); setMode(mode === 'in' ? 'up' : 'in'); }} hitSlop={8}>
          <T w="s" size={14} style={{ textDecorationLine: 'underline' }}>{mode === 'in' ? t('Create account') : t('Sign in')}</T>
        </Pressable>
      </View>
    </View>
  );
}

/** Which notifications this phone gets (saved on the website for this phone). */
export function NotifSheet({ open, onClose }) {
  const { notif, setNotifPrefs } = useApp();
  const [state, setState] = useState('');
  React.useEffect(() => {
    if (open) notifState().then(setState);
  }, [open]);
  return (
    <Sheet open={open} onClose={onClose} title={t('Notifications')}>
      <T size={14} color={C.g} style={{ marginBottom: 6 }}>{t('Choose what this phone should tell you about.')}</T>
      {state === 'denied' ? (
        <Card style={{ backgroundColor: C.ySoft, borderColor: C.ySoft2, marginVertical: 8 }} pad={14}>
          <T size={13.5}>{t('Notifications are off for this app. Turn them on in your phone settings.')}</T>
          <Button small kind="k" title={t('Open settings')} onPress={openSettings} full={false} style={{ marginTop: 10 }} />
        </Card>
      ) : state === 'prompt' ? (
        <Button small icon="bell" title={t('Turn on notifications')} onPress={async () => setState(await askNotifications())} style={{ marginVertical: 8 }} />
      ) : null}
      {TYPES.map((k) => (
        <View key={k} style={s.row}>
          <T w="m" style={{ flex: 1 }}>{t(NOTIF_LABELS[k])}</T>
          <Switch value={!!notif[k]} onValueChange={(x) => setNotifPrefs({ ...notif, [k]: x })} trackColor={{ true: C.k, false: C.line2 }} thumbColor={Platform.OS === 'android' ? (notif[k] ? C.y : '#fff') : undefined} ios_backgroundColor={C.line2} />
        </View>
      ))}
      {state === 'granted' ? (
        <Button small kind="o" icon="bell" title={t('Send me a test')} full={false} style={{ marginTop: 14, alignSelf: 'center' }} onPress={() => testNotification('SajiloWay', t('This is how SajiloWay notifications look.'))} />
      ) : null}
    </Sheet>
  );
}

function Row({ icon, label, onPress, right, danger }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.menu, pressed && { backgroundColor: C.soft }]} accessibilityRole="button">
      <View style={s.menuIc}>
        <Icon name={icon} size={20} color={danger ? C.red : C.k} />
      </View>
      <T w="m" size={15.5} color={danger ? C.red : C.k} style={{ flex: 1 }}>{label}</T>
      {right !== undefined ? right : <Icon name="next" size={18} color={C.g3} />}
    </Pressable>
  );
}

export default function Account({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const app = useApp();
  const { token, me, lang, changeLang, signOut } = app;
  const [notifOpen, setNotifOpen] = useState(false);
  const m = me && me.me;
  const counts = (me && me.counts) || {};

  const out = () => {
    const go = () => signOut();
    if (Platform.OS === 'web') return go();
    Alert.alert(t('Sign out of this phone?'), '', [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Sign out'), style: 'destructive', onPress: go },
    ]);
  };

  const web = (path) => () => openWeb(SITE + path);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 120, paddingHorizontal: 18, width: '100%', maxWidth: 640, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <StackBack route={route} navigation={navigation} />
      <T w="b" size={26} style={{ marginBottom: 14 }}>{t('Account')}</T>

      {token ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={s.avatar}>
              {m && m.avatar ? <Image source={{ uri: m.avatar }} style={{ width: 60, height: 60 }} /> : <T w="b" size={22}>{(m && m.initials) || '•'}</T>}
            </View>
            <View style={{ flex: 1 }}>
              <T w="b" size={18} lines={1}>{(m && m.name) || ''}</T>
              <T size={13.5} color={C.g} lines={1}>{(m && (m.email || m.phone)) || ''}</T>
            </View>
          </View>
          <View style={s.stats}>
            {[
              [counts.publish || 0, t('My ads')],
              [app.saved.length, t('Saved ads')],
              [counts.unread || 0, t('New messages')],
            ].map(([n, l], k) => (
              <View key={k} style={s.stat}>
                <T w="b" size={20}>{String(n)}</T>
                <T size={12} color={C.g} center lines={2}>{l}</T>
              </View>
            ))}
          </View>
        </Card>
      ) : (
        <Card>
          <T size={14.5} color={C.g} style={{ marginBottom: 14 }}>{t('Sign in to post ads, chat and save your favourites.')}</T>
          <SignInForm />
        </Card>
      )}

      <Card pad={6} style={{ marginTop: 16 }}>
        {token ? (
          <>
            <Row icon="ads" label={t('My ads')} onPress={web('/account/#ads')} />
            <Row icon="chat" label={t('Messages')} onPress={web('/account/#chat')} />
          </>
        ) : null}
        <Row icon="heart" label={t('Saved ads')} onPress={() => navigation.navigate('Saved')} />
        {token ? (
          <>
            <Row icon="user" label={t('Profile')} onPress={web('/account/#profile')} />
            <Row icon="devices" label={t('Devices signed in')} onPress={web('/account/#devices')} />
          </>
        ) : null}
      </Card>

      <Card pad={6} style={{ marginTop: 16 }}>
        <Row
          icon="globe"
          label={t('Language')}
          onPress={() => changeLang(lang === 'ne' ? 'en' : 'ne')}
          right={
            <View style={s.seg}>
              {[['en', 'English'], ['ne', 'नेपाली']].map(([k, l]) => (
                <Pressable key={k} onPress={() => changeLang(k)} style={[s.segBtn, lang === k && { backgroundColor: C.k }]} accessibilityRole="radio" accessibilityState={{ checked: lang === k }}>
                  <T w="s" size={12.5} color={lang === k ? '#fff' : C.k}>{l}</T>
                </Pressable>
              ))}
            </View>
          }
        />
        <Row icon="bell" label={t('Notifications')} onPress={() => setNotifOpen(true)} />
        <Row icon="help" label={t('Help & support')} onPress={web('/help/')} />
        <Row icon="doc" label={t('Terms & privacy')} onPress={web('/terms-of-service/')} />
      </Card>

      {token ? (
        <Card pad={6} style={{ marginTop: 16 }}>
          <Row icon="out" label={t('Sign out')} onPress={out} danger right={null} />
        </Card>
      ) : null}

      <T size={12} color={C.g3} center style={{ marginTop: 20 }}>
        SajiloWay · {t('Version %s', (Constants.expoConfig && Constants.expoConfig.version) || APP_VERSION)}
      </T>
      <NotifSheet open={notifOpen} onClose={() => setNotifOpen(false)} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: C.line2, alignItems: 'center', justifyContent: 'center' },
  err: { marginTop: 12, backgroundColor: '#fdecea', borderRadius: 14, padding: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderBottomWidth: 1, borderBottomColor: C.line },
  menu: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 12, borderRadius: 16 },
  menuIc: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: C.y, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  stats: { flexDirection: 'row', marginTop: 16, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  seg: { flexDirection: 'row', backgroundColor: C.soft, borderRadius: R.pill, padding: 3 },
  segBtn: { paddingHorizontal: 11, height: 30, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
});
