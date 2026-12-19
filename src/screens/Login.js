import { usePullRefresh } from '../ui/usePullRefresh';
import { useSheetScroll } from '../navigator';
import KeyboardFrame from '../ui/KeyboardFrame';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Pressable from '../ui/Pressable';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { getLang, t } from '../i18n';
import TopBar, { TopBtn, useTopGap } from '../ui/TopBar';
import { useApp } from '../state';
import { ApiError, post } from '../api';
import { googleCredential } from '../googleSignIn';
import { Button, LOGO, T, toast } from '../ui';
import { SignInForm } from '../ui/forms';
import { GOOGLE_G } from '../ui/googleMark';


export function GoogleButton({ style, onEmail, onDone, active = true }) {
  const app = useApp();
  const google = app.config?.google;
  const attempt = useRef(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => () => { attempt.current?.abort(); }, [active]);
  if (google?.enabled === false) return null;

  const offerEmail = (message) => {
    if (Platform.OS === 'web') {
      toast(message);
      onEmail();
      return;
    }
    Alert.alert(t('Continue with Google'), message, [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('Log in with email'), onPress: onEmail },
    ]);
  };
  const login = async () => {
    if (!active || attempt.current) return;
    const request = new AbortController();
    attempt.current = request;
    setBusy(true);
    try {
      const { status, idToken } = await googleCredential(google);
      if (request.signal.aborted || status === 'cancelled') return;
      const ne = getLang() === 'ne';
      if (status === 'preview') return offerEmail(ne
        ? 'यो पूर्वावलोकनमा Google बाट लग इन गर्न मिल्दैन। इमेल प्रयोग गर्नुहोस्।'
        : 'Google sign-in needs the installed SajiloWay app. Please use email in this preview.');
      if (status === 'unconfigured') return offerEmail(ne
        ? 'यो एपमा Google बाट लग इन गर्ने सुविधा अझै तयार छैन। इमेल प्रयोग गर्नुहोस्।'
        : 'Google sign-in isn’t set up for this app yet. Please use email.');
      if (!idToken) return offerEmail(t('Google sign-in is unavailable. You can log in with email.'));
      const session = await post('/app/google', {
        id_token: idToken, device_id: app.deviceId(), platform: Platform.OS,
      }, { signal: request.signal });
      if (request.signal.aborted) return;
      if (!session?.token || !session.me) return offerEmail(t('Google sign-in is unavailable. You can log in with email.'));
      await app.signedIn(session.token, session.me);
      if (!request.signal.aborted) onDone?.();
    } catch (error) {
      // Only show the website's user-facing messages. SDK errors may contain private data.
      if (!request.signal.aborted) offerEmail(error instanceof ApiError ? error.message
        : t('Google sign-in is unavailable. You can log in with email.'));
    } finally {
      attempt.current = null;
      setBusy(false);
    }
  };
  return (
    <Pressable
      onPress={login}
      disabled={!active || busy}
      accessibilityState={{ busy, disabled: !active || busy }}
      accessibilityRole="button"
      accessibilityLabel={t('Continue with Google')}
      style={({ pressed }) => [s.google, { backgroundColor: C.card, borderColor: C.line2 }, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }, style]}
    >
      <Image source={GOOGLE_G} style={{ width: 22, height: 22 }} contentFit="contain" />
      <T w="s" size={15.5}>{t('Continue with Google')}</T>
    </Pressable>
  );
}

export function LoginBody({ mode, setMode, onDone, onGoHome = undefined, active = true }) {
  const [a] = useState(() => new Animated.Value(1));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    a.setValue(0);
    Animated.timing(a, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [mode, a]);
  const ne = getLang() === 'ne';
  return (
    <View testID="auth-content" style={{ flexShrink: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <Image source={LOGO} style={{ width: 34, height: 34 }} contentFit="contain" />
        <T w="b" size={22} style={{ letterSpacing: -0.4 }}>SajiloWay</T>
      </View>

      <Animated.View style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
        <T center w="b" size={mode ? 26 : 29} style={{ letterSpacing: ne ? 0 : -0.8, marginTop: 32 }}>
          {mode === 'up' ? t('Create your account') : mode === 'in' ? t('Welcome back') : t('Join SajiloWay.\nBuy and sell anything in Nepal!')}
        </T>
        <T center size={15} color={C.g} style={{ marginTop: 8 }}>
          {mode ? t('Post ads, chat with buyers and save your favourites.') : t('A marketplace to buy, sell and connect with people near you.')}
        </T>
        <View style={{ marginTop: 22 }}>
          {mode ? (
            <>
              <SignInForm key={mode} startMode={mode} onMode={setMode} onDone={onDone} active={active} />
              <Button kind="link" icon="back" title={t('Other ways to sign in')} onPress={() => setMode('')} style={{ marginTop: 6 }} />
            </>
          ) : (
            <>
              <Button kind="dk" icon="user" title={t('Log in')} onPress={() => setMode('in')} />
              <GoogleButton style={{ marginTop: 10 }} onEmail={() => setMode('in')} onDone={onDone} active={active} />
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 18 }}>
                <T size={14} color={C.g}>{t('New to SajiloWay?')}</T>
                <Pressable onPress={() => setMode('up')} hitSlop={8} accessibilityRole="button">
                  <T w="s" size={14} color={C.blue}>{t('Create account')}</T>
                </Pressable>
              </View>
              {onGoHome ? (
                <Button testID="go-home" title={t('Go to homepage')} small full={false} color="#000000"
                  onPress={onGoHome} style={{ alignSelf: 'center', paddingHorizontal: 14, marginTop: 14 }} />
              ) : null}
            </>
          )}
        </View>
      </Animated.View>
    </View>
  );
}

export default function Login({ navigation, route, active }) {
  const popup = route.name === 'SettingsLogin';
  const top = useTopGap(12);
  const { loadConfig } = useApp();
  // Settings opens a sheet where a downward drag means dismiss.
  const pull = usePullRefresh(() => loadConfig(true), top, !popup);
  const sheetScroll = useSheetScroll();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState((route.params && route.params.mode) || '');
  return (
    <View testID={popup ? "settings-login" : "login-page"} style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardFrame offset={popup ? insets.top + 34 : 0} style={{ flex: 1 }}>
        <ScrollView {...sheetScroll} {...pull.props} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
          {/* Split free space evenly. Keep the back and close controls clear when the form needs to scroll. */}
          <View style={[s.spacer, { minHeight: popup ? 30 : top }]} />
          <LoginBody mode={mode} setMode={setMode} onDone={() => navigation.goBack()} active={active} />
          <View style={[s.spacer, { minHeight: (popup ? 94 : 40) + insets.bottom }]} />
        </ScrollView>
      </KeyboardFrame>
      {pull.indicator}
      {!popup && <TopBar><TopBtn name="back" label={t('Back')} onPress={() => navigation.goBack()} /></TopBar>}
    </View>
  );
}

const s = StyleSheet.create({
  content: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 22 },
  spacer: { flexGrow: 1, flexBasis: 0 },
  google: { height: 52, borderRadius: 999, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
});
