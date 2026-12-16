// Sign in / join (pop-up, and the last welcome screen): the logo and live ads on top, then the choices.
import { useSheetScroll } from '../navigator';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, shadow } from '../theme';
import { getLang, t } from '../i18n';
import { useData } from '../cache';
import { useApp } from '../state';
import { Button, LiveDot, LOGO, T, toast } from '../ui';
import { SignInForm } from '../ui/forms';
import { GOOGLE_G } from '../ui/googleMark';
import LiveStack from '../ui/LiveStack';

/** Sign in with Google (works in the real app once Google is connected on the website). */
export function GoogleButton({ style }) {
  const { config } = useApp();
  const on = !!(config && config.google && config.google.enabled);
  return (
    <Pressable
      onPress={() => toast(on ? t('Google sign-in opens in the real app.') : t('Google sign-in is being set up – use email for now.'))}
      accessibilityRole="button"
      accessibilityLabel={t('Continue with Google')}
      style={({ pressed }) => [s.google, { backgroundColor: C.card, borderColor: C.line2 }, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }, style]}
    >
      <Image source={GOOGLE_G} style={{ width: 22, height: 22 }} contentFit="contain" />
      <T w="s" size={15.5}>{t('Continue with Google')}</T>
    </Pressable>
  );
}

/** The live ads at the top of the login screen – the same cards as on the home page, a little smaller. */
function LiveTop({ width }) {
  // Same list as the home page's live listings (already on the phone – no extra wait).
  const N = useData('/listings', { per_page: 14, sort: 'new' }, { ttl: 60 * 1000 });
  const ads = useMemo(() => (N.data && N.data.items ? N.data.items.slice(0, 8) : []), [N.data]);
  return (
    <View style={{ alignItems: 'center' }}>
      <LiveStack ads={ads} loading={!N.data && !N.error} width={width} compact />
      {ads.length ? (
        <View style={[s.live, { backgroundColor: C.card }, shadow()]}>
          <LiveDot />
          <T w="s" size={12}>{t('Live on SajiloWay')}</T>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Everything on the login page (also the 4th welcome screen). onDone: after signing in. onBrowse: "Browse first".
 * The logo and the live ads stay at the top; the part below changes (choices → log in → create account) with a short slide.
 */
export function LoginBody({ width, mode, setMode, onDone, onBrowse }) {
  const a = useRef(new Animated.Value(1)).current;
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
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <Image source={LOGO} style={{ width: 34, height: 34 }} contentFit="contain" />
        <T w="b" size={22} style={{ letterSpacing: -0.4 }}>SajiloWay</T>
      </View>
      <View style={{ marginTop: 18 }}>
        <LiveTop width={width} />
      </View>
      <Animated.View style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
        <T w="b" size={mode ? 26 : 29} style={{ letterSpacing: ne ? 0 : -0.8, marginTop: 14 }}>
          {mode === 'up' ? t('Create your account') : mode === 'in' ? t('Welcome back') : t('Join SajiloWay.\nBuy and sell anything in Nepal!')}
        </T>
        <T size={15} color={C.g} style={{ marginTop: 8 }}>
          {mode ? t('Post ads, chat with buyers and save your favourites.') : t('A marketplace to buy, sell and connect with people near you.')}
        </T>
        <View style={{ marginTop: 22 }}>
          {mode ? (
            <>
              <SignInForm key={mode} startMode={mode} onMode={setMode} onDone={onDone} />
              <Button kind="link" icon="back" title={t('Other ways to sign in')} onPress={() => setMode('')} style={{ marginTop: 6 }} />
            </>
          ) : (
            <>
              <Button kind="dk" icon="user" title={t('Log in')} onPress={() => setMode('in')} />
              <GoogleButton style={{ marginTop: 10 }} />
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 18 }}>
                <T size={14} color={C.g}>{t('New to SajiloWay?')}</T>
                <Pressable onPress={() => setMode('up')} hitSlop={8} accessibilityRole="button">
                  <T w="s" size={14} color={C.blue}>{t('Create account')}</T>
                </Pressable>
              </View>
              {onBrowse ? <Button kind="link" title={t('Browse first')} onPress={onBrowse} style={{ marginTop: 6 }} /> : null}
            </>
          )}
        </View>
      </Animated.View>
    </View>
  );
}

export default function Login({ navigation, route }) {
  const sheetScroll = useSheetScroll(); // at the top, dragging down closes the pop-up
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const W = Math.min(width, 560);
  const [mode, setMode] = useState((route.params && route.params.mode) || '');
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView {...sheetScroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 30, paddingBottom: 40 + insets.bottom, width: W, alignSelf: 'center', paddingHorizontal: 22 }}>
          <LoginBody width={W} mode={mode} setMode={setMode} onDone={() => navigation.goBack()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  live: { marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 8, height: 32, paddingHorizontal: 13, borderRadius: 16 },
  google: { height: 52, borderRadius: 999, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
});
