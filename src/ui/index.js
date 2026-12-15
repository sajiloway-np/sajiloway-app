// Shared building blocks in the SajiloWay style.
import React, { memo, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, R, shadow } from '../theme';
import { getLang, t } from '../i18n';
import Icon from './Icon';

export { Icon };

const DEVANAGARI = /[ऀ-ॿ]/;

/** Text in Inter; Nepali text uses the phone's Devanagari font, with room for the marks above and below. */
export function T({ w = 'r', size = 15, color = C.k, style, children, lines, center, ...rest }) {
  const ne = typeof children === 'string' ? DEVANAGARI.test(children) : getLang() === 'ne';
  const s = [
    { fontFamily: ne ? undefined : F[w], fontWeight: ne ? { r: '400', m: '500', s: '600', b: '700' }[w] : undefined, fontSize: size, color, lineHeight: Math.round(size * (ne ? 1.55 : 1.35)) },
    center && { textAlign: 'center' },
    style,
  ];
  return (
    <Text style={s} numberOfLines={lines} maxFontSizeMultiplier={1.4} {...rest}>
      {children}
    </Text>
  );
}

/** Pill button. kind: 'y' (yellow) | 'k' (dark) | 'o' (outline) | 'g' (soft grey) | 'link' */
export const Button = memo(function Button({ title, onPress, kind = 'y', icon, small, busy, disabled, style, full = true, color }) {
  const bg = { y: C.y, k: C.k, o: C.card, g: C.soft, link: 'transparent' }[kind];
  const fg = color || { y: C.k, k: '#fff', o: C.k, g: C.k, link: C.k }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        st.btn,
        { backgroundColor: bg, height: small ? 40 : 52, paddingHorizontal: small ? 16 : 22, alignSelf: full ? 'stretch' : 'flex-start' },
        kind === 'o' && { borderWidth: 1.5, borderColor: C.line2 },
        (disabled || busy) && { opacity: 0.55 },
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={small ? 17 : 20} color={fg} width={1.9} /> : null}
          <T w="s" size={small ? 14 : 15.5} color={fg} lines={1} style={{ flexShrink: 1 }}>
            {title}
          </T>
        </>
      )}
    </Pressable>
  );
});

/** Round icon button (back, share, heart …). */
export function IconButton({ name, onPress, size = 42, color = C.k, bg = C.card, label, fill, border = true, style }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label || name}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' },
        border && { borderWidth: 1, borderColor: C.line },
        pressed && { opacity: 0.7 },
        style,
      ]}
    >
      <Icon name={name} size={size * 0.48} color={color} fill={fill} width={1.8} />
    </Pressable>
  );
}

/** Small pill choice (filters, sort, categories). */
export function Chip({ label, on, onPress, icon, onClear, style }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      style={({ pressed }) => [st.chip, on && { backgroundColor: C.k, borderColor: C.k }, pressed && { opacity: 0.8 }, style]}
    >
      {icon ? <Icon name={icon} size={16} color={on ? '#fff' : C.k} width={1.8} /> : null}
      <T w="m" size={13.5} color={on ? '#fff' : C.k} lines={1} style={{ maxWidth: 190 }}>
        {label}
      </T>
      {onClear && on ? <Icon name="close" size={14} color="#fff" width={2} /> : null}
    </Pressable>
  );
}

export function Input({ icon, style, inputStyle, right, inputRef, ...rest }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[st.input, focus && { borderColor: C.k }, style]}>
      {icon ? <Icon name={icon} size={19} color={C.g} /> : null}
      <TextInput
        ref={inputRef}
        placeholderTextColor={C.g3}
        style={[st.inputText, Platform.OS === 'web' && { outlineStyle: 'none' }, inputStyle]}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        {...rest}
      />
      {right}
    </View>
  );
}

export function Card({ style, children, pad = 18 }) {
  return <View style={[st.card, { padding: pad }, style]}>{children}</View>;
}

export function Section({ title, action, onAction, children, style }) {
  return (
    <View style={[{ marginTop: 26 }, style]}>
      <View style={st.secHead}>
        <T w="b" size={19} style={{ flex: 1 }}>
          {title}
        </T>
        {action ? (
          <Pressable onPress={onAction} hitSlop={8}>
            <T w="s" size={14} color={C.g}>
              {action}
            </T>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** Grey shimmering placeholder while loading. */
export function Skel({ w = '100%', h = 14, r = 8, style }) {
  const a = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 650, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(a, { toValue: 0.5, duration: 650, useNativeDriver: Platform.OS !== 'web' }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [a]);
  return <Animated.View style={[{ width: w, height: h, borderRadius: r, backgroundColor: C.line, opacity: a }, style]} />;
}

export function CardSkel({ width }) {
  return (
    <View style={[st.ad, { width }]}>
      <Skel h={width * 0.75} r={0} />
      <View style={{ padding: 12, gap: 8 }}>
        <Skel w="85%" />
        <Skel w="55%" h={16} />
        <Skel w="40%" h={11} />
      </View>
    </View>
  );
}

/** Friendly empty / error message with an optional button. */
export function Empty({ icon = 'search', title, text, button, onPress, style }) {
  return (
    <View style={[{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 28 }, style]}>
      <View style={st.emptyIc}>
        <Icon name={icon} size={30} color={C.k} />
      </View>
      <T w="b" size={18} center style={{ marginTop: 16 }}>
        {title}
      </T>
      {text ? (
        <T size={14.5} color={C.g} center style={{ marginTop: 6, maxWidth: 320 }}>
          {text}
        </T>
      ) : null}
      {button ? <Button title={button} onPress={onPress} small full={false} style={{ marginTop: 18, alignSelf: 'center' }} /> : null}
    </View>
  );
}

export function Loading({ style }) {
  return (
    <View style={[{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }, style]}>
      <ActivityIndicator color={C.k} />
    </View>
  );
}

/** One ad in a grid (same card as the website). */
export const AdCard = memo(function AdCard({ ad, width, onPress, saved, onSave }) {
  const sold = !!ad.so;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.ad, { width }, pressed && { opacity: 0.92 }]} accessibilityRole="button" accessibilityLabel={ad.t}>
      <View>
        {ad.img ? (
          <Image source={{ uri: ad.img }} style={{ width: '100%', aspectRatio: 4 / 3, backgroundColor: C.soft }} contentFit="cover" transition={150} recyclingKey={String(ad.id)} />
        ) : (
          <View style={{ width: '100%', aspectRatio: 4 / 3, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="camera" size={30} color={C.g3} />
          </View>
        )}
        {ad.f ? (
          <View style={[st.badge, { backgroundColor: C.y }]}>
            <T w="s" size={11}>★</T>
          </View>
        ) : null}
        {sold ? (
          <View style={[st.badge, { backgroundColor: C.k, left: ad.f ? 38 : 8 }]}>
            <T w="s" size={11} color="#fff">{t('Sold')}</T>
          </View>
        ) : null}
        {onSave ? (
          <Pressable onPress={onSave} hitSlop={8} style={st.heart} accessibilityRole="button" accessibilityLabel={t('Save')} accessibilityState={{ selected: !!saved }}>
            <Icon name="heart" size={18} color={saved ? C.red : C.k} fill={saved} width={1.8} />
          </Pressable>
        ) : null}
      </View>
      <View style={{ padding: 11, paddingTop: 9 }}>
        <T w="m" size={13.5} lines={2} style={{ minHeight: 36 }}>
          {ad.t}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 4, flexWrap: 'nowrap' }}>
          <T w="b" size={15} lines={1} style={{ flexShrink: 1 }}>
            {ad.pf || ad.p}
          </T>
          {ad.pu ? (
            <T size={12} color={C.g} lines={1}>
              {' ' + ad.pu}
            </T>
          ) : null}
        </View>
        <T size={11.5} color={C.g2} lines={1} style={{ marginTop: 3 }}>
          {[ad.l, ad.w].filter(Boolean).join(' · ')}
        </T>
      </View>
    </Pressable>
  );
});

/** Banner / advertise card (home slides, listings and ad banners from the dashboard). */
export function BannerCard({ item, onPress, height = 150, style }) {
  if (!item) return null;
  if (item.type === 'banner' && item.img) {
    return (
      <Pressable onPress={item.link ? onPress : undefined} style={[{ height, borderRadius: R.card, overflow: 'hidden', backgroundColor: C.soft }, style]} accessibilityRole={item.link ? 'link' : 'image'} accessibilityLabel={item.title || 'Banner'}>
        <Image source={{ uri: item.img }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        {item.showText && (item.title || item.text) ? (
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 14, backgroundColor: 'rgba(20,20,20,.45)' }}>
            {item.title ? <T w="b" size={16} color="#fff" lines={1}>{item.title}</T> : null}
            {item.text ? <T size={13} color="#fff" lines={2}>{item.text}</T> : null}
          </View>
        ) : null}
      </Pressable>
    );
  }
  const theme = { yellow: [C.y, C.k, 'rgba(20,20,20,.65)'], dark: [C.k, '#fff', 'rgba(255,255,255,.7)'], light: [C.card, C.k, C.g], image: [C.k, '#fff', 'rgba(255,255,255,.8)'] }[item.style] || [C.y, C.k, C.g];
  return (
    <Pressable onPress={item.link ? onPress : undefined} style={[{ minHeight: height, borderRadius: R.card, overflow: 'hidden', backgroundColor: theme[0], padding: 20, justifyContent: 'center' }, item.style === 'light' && { borderWidth: 1, borderColor: C.line }, style]} accessibilityRole={item.link ? 'link' : 'text'}>
      {item.style === 'image' && item.img ? (
        <>
          <Image source={{ uri: item.img }} style={StyleSheet.absoluteFill} contentFit="cover" />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(20,20,20,.45)' }]} />
        </>
      ) : null}
      {item.eyebrow ? (
        <T w="s" size={12} color={theme[2]} style={{ textTransform: getLang() === 'ne' ? 'none' : 'uppercase', letterSpacing: getLang() === 'ne' ? 0 : 0.6 }} lines={1}>
          {item.eyebrow}
        </T>
      ) : null}
      <T w="b" size={19} color={theme[1]} lines={3} style={{ marginTop: 4, maxWidth: 420 }}>
        {item.title}
      </T>
      {item.text ? (
        <T size={13.5} color={theme[2]} lines={2} style={{ marginTop: 4 }}>
          {item.text}
        </T>
      ) : null}
      {item.button && item.link ? (
        <View style={[st.bannerBtn, { backgroundColor: item.style === 'yellow' ? C.k : C.y }]}>
          <T w="s" size={13} color={item.style === 'yellow' ? '#fff' : C.k} lines={1}>
            {item.button}
          </T>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Small message that slides up from the bottom for 2.5 seconds. */
let toastFn = null;
export function toast(msg) {
  if (toastFn) toastFn(msg);
}
export function ToastHost() {
  const [msg, setMsg] = useState('');
  const a = useRef(new Animated.Value(0)).current;
  const timer = useRef(null);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    toastFn = (m) => {
      setMsg(m);
      if (timer.current) clearTimeout(timer.current);
      Animated.timing(a, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== 'web' }).start();
      timer.current = setTimeout(() => Animated.timing(a, { toValue: 0, duration: 180, useNativeDriver: Platform.OS !== 'web' }).start(() => setMsg('')), 2500);
    };
    return () => {
      toastFn = null;
    };
  }, [a]);
  if (!msg) return null;
  return (
    <Animated.View pointerEvents="none" style={[st.toast, { bottom: insets.bottom + 96, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>
      <T w="m" size={14} color="#fff" center>
        {msg}
      </T>
    </Animated.View>
  );
}

export const st = StyleSheet.create({
  btn: { borderRadius: R.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  chip: { height: 38, paddingHorizontal: 15, borderRadius: R.pill, borderWidth: 1, borderColor: C.line2, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: { height: 52, borderRadius: R.pill, borderWidth: 1.5, borderColor: C.line2, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 10 },
  inputText: { flex: 1, height: '100%', fontFamily: F.r, fontSize: 15.5, color: C.k },
  card: { backgroundColor: C.card, borderRadius: R.card, borderWidth: 1, borderColor: C.line },
  secHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, marginBottom: 12 },
  emptyIc: { width: 72, height: 72, borderRadius: 36, backgroundColor: C.y, alignItems: 'center', justifyContent: 'center' },
  ad: { backgroundColor: C.card, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  badge: { position: 'absolute', top: 8, left: 8, height: 24, minWidth: 24, paddingHorizontal: 7, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  heart: { position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,.94)', alignItems: 'center', justifyContent: 'center', ...shadow },
  bannerBtn: { alignSelf: 'flex-start', marginTop: 12, height: 36, paddingHorizontal: 16, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '86%', backgroundColor: C.k, paddingHorizontal: 18, paddingVertical: 12, borderRadius: R.pill, ...shadow },
});

/** Back button shown when a bottom-bar page is opened as a normal page (it is not in the bar). */
export function StackBack({ route, navigation, style }) {
  if (!route || !route.params || !route.params.stacked || !navigation.canGoBack()) return null;
  return <IconButton name="back" onPress={() => navigation.goBack()} label={t('Back')} style={[{ marginBottom: 10 }, style]} />;
}
