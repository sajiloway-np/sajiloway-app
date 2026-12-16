// Sign in / join (pop-up, and the last welcome screen): live ads fanned out on top, then the choices.
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, shadow } from '../theme';
import { getLang, t } from '../i18n';
import { useData } from '../cache';
import { useApp } from '../state';
import { AdPhoto, Button, LiveDot, LOGO, T, toast } from '../ui';
import { SignInForm } from '../ui/forms';
import { GOOGLE_G } from '../ui/googleMark';

/** Three live ads, side by side like a little hand of cards (the middle one on top). */
export function LiveFan({ width, small }) {
  // Same list as the home page's live listings (already on the phone – no extra wait).
  const N = useData('/listings', { per_page: 14, sort: 'new' }, { ttl: 60 * 1000 });
  const ads = N.data && N.data.items ? N.data.items.slice(0, 3) : [];
  const cw = Math.min(width * (small ? 0.27 : 0.4), small ? 118 : 180);
  const ch = cw * 1.22;
  const pose = [
    { rotate: '-8deg', translateX: -cw * 0.66, translateY: 12 },
    { rotate: '8deg', translateX: cw * 0.66, translateY: 12 },
    { rotate: '0deg', translateX: 0, translateY: -4 },
  ];
  return (
    <View style={{ height: ch + 44, alignItems: 'center', justifyContent: 'center' }}>
      {[0, 1, 2].map((k) => {
        const ad = ads[k === 2 ? 0 : k + 1] || ads[0];
        const p = pose[k];
        return (
          <View key={k} style={[s.card, { width: cw, height: ch, borderColor: C.card, transform: [{ translateX: p.translateX }, { translateY: p.translateY }, { rotate: p.rotate }] }, shadow()]}>
            {ad ? <AdPhoto uri={ad.img} rk={'fan' + ad.id} style={StyleSheet.absoluteFill} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: C.ySoft }]} />}
            <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,.72)']} locations={[0.45, 1]} style={StyleSheet.absoluteFill} />
            {ad ? (
              <View style={{ position: 'absolute', left: 10, right: 10, bottom: 10 }}>
                <T w="b" size={small ? 11 : 13} color="#fff" lines={2}>{ad.t}</T>
                <T size={small ? 10 : 11.5} color="rgba(255,255,255,.85)" lines={1}>{ad.pf || ad.p}</T>
              </View>
            ) : null}
          </View>
        );
      })}
      <View style={[s.live, { backgroundColor: C.card }, shadow()]}>
        <LiveDot />
        <T w="s" size={12}>{t('Live on SajiloWay')}</T>
      </View>
    </View>
  );
}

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

/** Everything on the login page (also the 4th welcome screen). onDone: after signing in. onBrowse: "Browse first". */
export function LoginBody({ width, mode, setMode, onDone, onBrowse }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <Image source={LOGO} style={{ width: 34, height: 34 }} contentFit="contain" />
        <T w="b" size={22} style={{ letterSpacing: -0.4 }}>SajiloWay</T>
      </View>
      <LiveFan width={width} small={!!mode} />
      <T w="b" size={mode ? 26 : 29} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.8, marginTop: 8 }}>
        {mode === 'up' ? t('Create your account') : mode === 'in' ? t('Welcome back') : t('Join SajiloWay.\nBuy and sell anything in Nepal!')}
      </T>
      <T size={15} color={C.g} style={{ marginTop: 8 }}>
        {mode ? t('Post ads, chat with buyers and save your favourites.') : t('A marketplace to buy, sell and connect with people near you.')}
      </T>
      <View style={{ marginTop: 22 }}>
        {mode ? (
          <SignInForm startMode={mode} onMode={setMode} onDone={onDone} />
        ) : (
          <>
            <Button kind="dk" icon="doc" title={t('Sign up with email')} onPress={() => setMode('up')} />
            <GoogleButton style={{ marginTop: 10 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 18 }}>
              <T size={14} color={C.g}>{t('Already have an account?')}</T>
              <Pressable onPress={() => setMode('in')} hitSlop={8}>
                <T w="s" size={14} color={C.blue}>{t('Log in')}</T>
              </Pressable>
            </View>
            {onBrowse ? <Button kind="link" title={t('Browse first')} onPress={onBrowse} style={{ marginTop: 6 }} /> : null}
          </>
        )}
      </View>
    </View>
  );
}

export default function Login({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const W = Math.min(width, 560);
  const [mode, setMode] = useState((route.params && route.params.mode) || '');
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 30, paddingBottom: 40 + insets.bottom, width: W, alignSelf: 'center', paddingHorizontal: 22 }}>
          <LoginBody width={W} mode={mode} setMode={setMode} onDone={() => navigation.goBack()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  card: { position: 'absolute', borderRadius: 24, overflow: 'hidden', borderWidth: 3 },
  live: { position: 'absolute', bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 8, height: 32, paddingHorizontal: 13, borderRadius: 16 },
  google: { height: 52, borderRadius: 999, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
});
