// First-run welcome: 1 welcome → 2 location → 3 notifications → 4 sign in / create account / browse.
// The words come from the dashboard (SajiloWay → Website → App → Settings → Welcome screens).
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { t } from '../i18n';
import { useApp } from '../state';
import { locate, askNotifications } from '../device';
import * as store from '../storage';
import { Image } from 'expo-image';
import { Button, Icon, IconButton, LOGO, T, toast } from '../ui';
import { LoginBody } from './Login';

const STD = {
  en: {
    w1t: 'Welcome to SajiloWay', w1p: 'Buy and sell anything across Nepal – cars, homes, phones and more. Free and easy.',
    w2t: 'Ads near you', w2p: 'Allow your location to see ads around you first. It stays on your phone.',
    w3t: 'Never miss a message', w3p: 'Get a notification when a buyer or seller messages you, when your ad goes live, and when saved ads get cheaper.',
    w4t: 'Your account', w4p: 'Sign in to post ads, chat and save your favourites.',
  },
  ne: {
    w1t: 'SajiloWay मा स्वागत छ', w1p: 'नेपालभर जे पनि किन्नुहोस् र बेच्नुहोस् – गाडी, घर, फोन र अझ धेरै। निःशुल्क र सजिलो।',
    w2t: 'तपाईं नजिकका विज्ञापन', w2p: 'आफ्नो वरपरका विज्ञापन पहिले हेर्न स्थान अनुमति दिनुहोस्। यो तपाईंको फोनमै रहन्छ।',
    w3t: 'कुनै सन्देश नछुटाउनुहोस्', w3p: 'खरिदकर्ता वा बिक्रेताले सन्देश पठाउँदा, तपाईंको विज्ञापन लाइभ हुँदा र सेभ गरिएका विज्ञापन सस्तो हुँदा सूचना पाउनुहोस्।',
    w4t: 'तपाईंको खाता', w4p: 'विज्ञापन राख्न, च्याट गर्न र मनपर्ने सेभ गर्न साइन इन गर्नुहोस्।',
  },
};
const ICONS = ['home', 'pin', 'bell', 'user'];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const app = useApp();
  const { config, lang, changeLang, savePlace, finishOnboarding } = app;
  const w = Object.assign({}, STD[lang], (config && config.welcome) || {});
  const [i, setI] = useState(0);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState('');
  const ref = useRef(null);

  const go = (n) => {
    setI(n);
    try {
      ref.current && ref.current.scrollTo({ x: n * width, animated: true });
    } catch (e) {
      // Not needed: carry on quietly.
    }
  };

  const allowLocation = async () => {
    setBusy(true);
    await store.set('asked_loc', Date.now());
    const r = await locate(true);
    setBusy(false);
    if (r.status === 'on') savePlace(r.place);
    else if (r.status === 'denied') toast(t('Location is turned off for this app. You can allow it later in your phone settings.'));
    else if (r.status === 'out') toast(t('You seem to be outside Nepal, so we will show ads from all over Nepal.'));
    go(2);
  };

  const allowNotifications = async () => {
    setBusy(true);
    await store.set('asked_push', Date.now());
    const r = await askNotifications();
    setBusy(false);
    if (r === 'denied') toast(t('Notifications are turned off for this app. You can allow them later in your phone settings.'));
    app.register();
    go(3);
  };

  const skip = async (n, key) => {
    await store.set(key, Date.now());
    go(n);
  };

  const pages = [
    { t: w.w1t, p: w.w1p, main: [t('Get started'), () => go(1)] },
    { t: w.w2t, p: w.w2p, main: [t('Allow location'), allowLocation], alt: [t('Not now'), () => skip(2, 'asked_loc')] },
    { t: w.w3t, p: w.w3p, main: [t('Turn on notifications'), allowNotifications], alt: [t('Not now'), () => skip(3, 'asked_push')] },
    { t: w.w4t, p: w.w4p },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: C.y }}>
      <View style={[s.top, { paddingTop: insets.top + 10 }]}>
        {i > 0 ? (
          <IconButton name="back" bg="rgba(255,255,255,.7)" color="#141414" size={38} label={t('Back')} onPress={() => (form && i === 3 ? setForm('') : go(i - 1))} style={{ marginRight: 12 }} />
        ) : null}
        <View style={s.dots}>
          {pages.map((_, k) => (
            <View key={k} style={[s.dot, k === i && { width: 22, backgroundColor: '#141414' }]} />
          ))}
        </View>
        <Pressable onPress={() => changeLang(lang === 'ne' ? 'en' : 'ne')} style={s.lang} accessibilityRole="button">
          <T w="s" size={13} color="#141414">{lang === 'ne' ? 'English' : 'नेपाली'}</T>
        </Pressable>
      </View>
      <ScrollView ref={ref} horizontal pagingEnabled scrollEnabled={false} showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false} style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
        {pages.map((pg, k) =>
          k === 3 ? (
            <KeyboardAvoidingView key={k} behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ width, flex: 1 }}>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }} keyboardShouldPersistTaps="handled">
                <View style={[s.panel, { backgroundColor: C.bg, paddingHorizontal: 20 }]}>
                  <LoginBody width={Math.min(width, 560) - 72} mode={form} setMode={setForm} onDone={finishOnboarding} onBrowse={finishOnboarding} />
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          ) : (
            <KeyboardAvoidingView key={k} behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ width, flex: 1 }}>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: 24, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 170 }}>
                  <View style={s.hero}>
                    {k === 0 ? <Image source={LOGO} style={{ width: 104, height: 104 }} contentFit="contain" /> : <Icon name={ICONS[k]} size={64} color="#141414" width={1.4} />}
                  </View>
                </View>
                <View style={[s.panel, { backgroundColor: C.card }]}>
                  <T w="b" size={26} style={{ letterSpacing: lang === 'ne' ? 0 : -0.5 }}>{pg.t}</T>
                  <T size={15.5} color={C.g} style={{ marginTop: 8 }}>{pg.p}</T>
                  <View style={{ marginTop: 22, gap: 10 }}>
                    <Button title={pg.main[0]} kind="dk" busy={busy && i === k} onPress={pg.main[1]} />
                    {pg.alt ? <Button title={pg.alt[0]} kind="link" onPress={pg.alt[1]} /> : null}
                  </View>
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          )
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingBottom: 6, minHeight: 44 },
  dots: { flex: 1, flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(20,20,20,.25)' },
  lang: { height: 38, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.7)', alignItems: 'center', justifyContent: 'center' },
  hero: { width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,.6)', alignItems: 'center', justifyContent: 'center' },
  panel: { borderRadius: 28, padding: 24 },
});
