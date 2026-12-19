// Sign in / create account form, and the notification choices pop-up (used by Login, Settings, Onboarding).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import Pressable from './Pressable';
import BrandSwitch from './BrandSwitch';
import { pairedFill, updateField } from './signInFields';
import { C } from '../theme';
import { t } from '../i18n';
import { post } from '../api';
import { useApp, TYPES } from '../state';
import { SITE } from '../config';
import { openWeb, sitePage } from '../links';
import { askNotifications, notifState, openSettings, testNotification } from '../device';
import { Button, GoArrow, Icon, Input, T } from './index';
import Sheet from './Sheet';

const NOTIF_LABELS = {
  chat: 'New messages',
  my_ads: 'My ads (live, needs changes, expiring)',
  comments: 'Comments on my ads',
  saved: 'Saved ads (price drops, sold)',
  near: 'New ads near me (once a day)',
  news: 'Offers & news',
};

export function SignInForm({ onDone, startMode = 'in', onMode, active = true }) {
  const app = useApp();
  const [mode, setModeState] = useState(startMode);
  const [v, setV] = useState({ login: '', password: '', name: '', email: '', phone: '', terms: false, filled: null });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const passwordInput = useRef(null);
  const inFlight = useRef(false);
  const attempted = useRef(false);
  const visible = useRef(active);
  useEffect(() => {
    visible.current = active;
    return () => { visible.current = false; };
  }, [active]);
  const set = (k) => (x) => {
    const now = Date.now();
    const nativeSignIn = mode === 'in' && Platform.OS !== 'web';
    setV(prev => updateField(prev, k, x, nativeSignIn, now));
  };
  const setMode = (m) => {
    setErr('');
    setModeState(m);
    onMode && onMode(m);
  };

  const go = useCallback(async () => {
    if (!visible.current || inFlight.current) return;
    inFlight.current = true;
    attempted.current = true;
    setErr('');
    setBusy(true);
    try {
      const base = { device_id: app.deviceId(), platform: Platform.OS === 'ios' ? 'ios' : 'android' };
      const r =
        mode === 'in'
          ? await post('/app/signin', { ...base, login: v.login.trim(), password: v.password })
          : await post('/app/signup', { ...base, name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), password: v.password, terms: v.terms ? 1 : 0 });
      await app.signedIn(r.token, r.me);
      if (visible.current) onDone?.();
    } catch (e) {
      setErr(e.message);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [app, mode, onDone, v]);

  useEffect(() => {
    // Native text changes have no universal autofill flag. Only consider a
    // paired bulk fill and let edits, dismissal or a manual tap cancel it.
    if (mode !== 'in' || attempted.current || !pairedFill(v.filled)) return;
    if (!active) {
      attempted.current = true;
      return;
    }
    const timer = setTimeout(() => {
      if (!attempted.current) go();
    }, 180);
    return () => clearTimeout(timer);
  }, [active, go, mode, v.filled]);

  return (
    <View>
      {mode === 'in' ? (
        <>
          <Input icon="user" placeholder={t('Email or phone')} accessibilityLabel={t('Email or phone')}
            value={v.login} onChangeText={set('login')} autoCapitalize="none" autoCorrect={false}
            keyboardType="email-address" autoComplete="username" importantForAutofill="yes"
            returnKeyType="next" onSubmitEditing={() => passwordInput.current?.focus()} />
          <Input icon="shield" placeholder={t('Password')} accessibilityLabel={t('Password')}
            value={v.password} onChangeText={set('password')} secureTextEntry autoCapitalize="none" autoCorrect={false}
            inputRef={passwordInput} autoComplete="current-password" importantForAutofill="yes"
            style={{ marginTop: 10 }} onSubmitEditing={go} returnKeyType="go" />
          <Pressable onPress={() => openWeb(SITE + '/signin/?action=lostpassword', t('Forgot password?'))} hitSlop={8} style={{ alignSelf: 'flex-end', marginTop: 10 }}>
            <T w="s" size={13.5} color={C.g}>{t('Forgot password?')}</T>
          </Pressable>
        </>
      ) : (
        <>
          <Input icon="user" placeholder={t('Full name')} value={v.name} onChangeText={set('name')} textContentType="name" autoComplete="name" />
          <Input icon="doc" placeholder={t('Email')} value={v.email} onChangeText={set('email')} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" style={{ marginTop: 10 }} />
          <Input icon="call" placeholder={t('Phone')} value={v.phone} onChangeText={set('phone')} keyboardType="phone-pad" textContentType="telephoneNumber" autoComplete="tel" style={{ marginTop: 10 }} />
          <Input icon="shield" placeholder={t('Password (at least 8 characters)')} value={v.password} onChangeText={set('password')} secureTextEntry textContentType="newPassword" autoComplete="new-password" style={{ marginTop: 10 }} />
          <Pressable onPress={() => setV(prev => ({ ...prev, terms: !prev.terms }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }} accessibilityRole="checkbox" accessibilityState={{ checked: v.terms }}>
            <View style={[{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: C.line2, alignItems: 'center', justifyContent: 'center' }, v.terms && { backgroundColor: C.dk, borderColor: C.dk }]}>{v.terms ? <Icon name="check" size={15} color="#fff" width={2.4} /> : null}</View>
            <T size={13.5} style={{ flex: 1 }}>
              {t('I accept the terms and privacy policy')}{' '}
            </T>
            <Pressable onPress={() => openWeb(sitePage(app.config, 'terms'), t('Terms of service'))} hitSlop={10} accessibilityRole="link" accessibilityLabel={t('Terms of service')} style={({ pressed }) => [{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.7 }]}>
              {({ pressed }) => <GoArrow pressed={pressed} size={15} color={C.k} />}
            </Pressable>
          </Pressable>
        </>
      )}
      {err ? (
        <View style={{ marginTop: 12, backgroundColor: C.scheme === 'dark' ? '#3a1d1e' : '#fdecea', borderRadius: 14, padding: 12 }}>
          <T w="m" size={13.5} color={C.red}>{err}</T>
        </View>
      ) : null}
      <Button kind="dk" title={mode === 'in' ? t('Sign in') : t('Create account')} busy={busy} onPress={go} style={{ marginTop: 16 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 14, flexWrap: 'wrap' }}>
        <T size={14} color={C.g}>{mode === 'in' ? t('New to SajiloWay?') : t('Already have an account?')}</T>
        <Pressable onPress={() => setMode(mode === 'in' ? 'up' : 'in')} hitSlop={8}>
          <T w="s" size={14} style={{ textDecorationLine: 'underline' }}>{mode === 'in' ? t('Create account') : t('Sign in')}</T>
        </Pressable>
      </View>
    </View>
  );
}

/** Which notifications this phone gets (saved on the website for this phone). */
export function NotifSheet({ open, onClose }) {
  const { config, notif, setNotifPrefs, register } = useApp();
  const enabled = config?.push?.enabled !== false;
  const [state, setState] = useState('');
  useEffect(() => {
    if (open && enabled) notifState().then(setState);
  }, [open, enabled]);
  if (!enabled) return null;
  const allowNotifications = async () => {
    const result = await askNotifications();
    setState(result);
    if (result === 'granted') register();
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('Notifications')}>
      <T size={14} color={C.g} center style={{ marginBottom: 6 }}>{t('Choose what this phone should tell you about.')}</T>
      {state === 'denied' ? (
        <View style={{ backgroundColor: C.ySoft, borderRadius: 18, padding: 14, marginVertical: 8 }}>
          <T size={13.5}>{t('Notifications are off for this app. Turn them on in your phone settings.')}</T>
          <Button small kind="dk" title={t('Open settings')} onPress={openSettings} full={false} style={{ marginTop: 10 }} />
        </View>
      ) : state === 'prompt' ? (
        <Button small icon="bell" title={t('Turn on notifications')} onPress={allowNotifications} style={{ marginVertical: 8 }} />
      ) : null}
      {TYPES.map((k) => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line }}>
          <T w="m" style={{ flex: 1, minWidth: 0 }}>{t(NOTIF_LABELS[k])}</T>
          <BrandSwitch label={t(NOTIF_LABELS[k])} value={!!notif[k]} onValueChange={(x) => setNotifPrefs({ ...notif, [k]: x })} />
        </View>
      ))}
      {state === 'granted' ? (
        <Button small kind="o" icon="bell" title={t('Send me a test')} full={false} style={{ marginTop: 14, alignSelf: 'center' }} onPress={() => testNotification('SajiloWay', t('This is how SajiloWay notifications look.'))} />
      ) : null}
    </Sheet>
  );
}
