// Sign in / join page (pop-up): live ads fanned out at the top, then the buttons – like your reference.
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, shadow } from '../theme';
import { getLang, t } from '../i18n';
import { useData } from '../cache';
import { useApp } from '../state';
import { AdPhoto, Button, CloseX, LiveDot, LOGO, T } from '../ui';
import { SignInForm } from '../ui/forms';

/** Three live ads, fanned out like cards in a hand. */
export function LiveFan({ width, small }) {
  // Same list as the home page's live listings (already on the phone – no extra wait).
  const N = useData('/listings', { per_page: 14, sort: 'new' }, { ttl: 60 * 1000 });
  const ads = N.data && N.data.items ? N.data.items.slice(0, 3) : [];
  const cw = Math.min(width * (small ? 0.27 : 0.42), small ? 120 : 190);
  const ch = cw * 1.18;
  const pose = [
    { rotate: '-9deg', translateX: -cw * 0.62, translateY: 14 },
    { rotate: '8deg', translateX: cw * 0.62, translateY: 10 },
    { rotate: '0deg', translateX: 0, translateY: -6 },
  ];
  const order = [0, 1, 2]; // the middle one last = on top
  return (
    <View style={{ height: ch + 40, alignItems: 'center', justifyContent: 'center' }}>
      {order.map((k) => {
        const ad = ads[k === 2 ? 0 : k + 1] || ads[0];
        const p = pose[k];
        return (
          <View key={k} style={[s.card, { width: cw, height: ch, transform: [{ translateX: p.translateX }, { translateY: p.translateY }, { rotate: p.rotate }] }, shadow()]}>
            {ad ? <AdPhoto uri={ad.img} rk={'fan' + ad.id} style={StyleSheet.absoluteFill} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: C.ySoft }]} />}
            <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,.72)']} locations={[0.45, 1]} style={StyleSheet.absoluteFill} />
            {ad ? (
              <View style={{ position: 'absolute', left: 12, right: 12, bottom: 12 }}>
                <T w="b" size={small ? 11 : 13.5} color="#fff" lines={2}>{ad.t}</T>
                <T size={11.5} color="rgba(255,255,255,.85)" lines={1}>{ad.pf || ad.p}</T>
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

export default function Login({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const W = Math.min(width, 560);
  const [form, setForm] = useState((route.params && route.params.mode) || '');
  const done = () => navigation.goBack();

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 30, paddingBottom: 120 + insets.bottom, width: W, alignSelf: 'center', paddingHorizontal: 22 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Image source={LOGO} style={{ width: 34, height: 34 }} contentFit="contain" />
            <T w="b" size={22} style={{ letterSpacing: -0.4 }}>SajiloWay</T>
          </View>

          <LiveFan width={W} small={!!form} />

          <T w="b" size={form ? 26 : 30} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.8, marginTop: 8 }}>
            {form === 'up' ? t('Create your account') : form === 'in' ? t('Welcome back') : t('Join SajiloWay.\nBuy and sell anything in Nepal!')}
          </T>
          <T size={15} color={C.g} style={{ marginTop: 8 }}>
            {form ? t('Post ads, chat with buyers and save your favourites.') : t('A marketplace to buy, sell and connect with people near you.')}
          </T>

          <View style={{ marginTop: 22 }}>
            {form ? (
              <SignInForm startMode={form} onMode={setForm} onDone={done} />
            ) : (
              <>
                <Button kind="dk" icon="doc" title={t('Sign up with email')} onPress={() => setForm('up')} />
                <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 18 }}>
                  <T size={14} color={C.g}>{t('Already have an account?')}</T>
                  <Pressable onPress={() => setForm('in')} hitSlop={8}>
                    <T w="s" size={14} color={C.blue}>{t('Log in')}</T>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <View style={[s.foot, { paddingBottom: Math.max(insets.bottom, 14) }]} pointerEvents="box-none">
        <CloseX onPress={() => navigation.goBack()} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { position: 'absolute', borderRadius: 24, overflow: 'hidden', borderWidth: 3, borderColor: '#fff' },
  live: { position: 'absolute', bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 8, height: 32, paddingHorizontal: 13, borderRadius: 16 },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingTop: 10 },
});
