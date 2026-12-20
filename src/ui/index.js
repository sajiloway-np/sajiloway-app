// Shared building blocks in the SajiloWay style (light and dark).
import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Pressable from './Pressable';
import { Image } from 'expo-image';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, R, shadow, themed, getScheme } from '../theme';
import { ff, useFontsReady } from '../fonts';
import { getLang, t } from '../i18n';
import Icon from './Icon';
import NativeSegments from './NativeSegments';
import useSegmentSwipe from './useSegmentSwipe';
import WingLoader from './WingLoader';
import { useGlassSelection, useTapAction } from '../haptics';
import { GlassLayer } from './GlassLayer';
import { LOGO } from '../logoData';

export { Icon, LOGO };

const DEVANAGARI = /[ऀ-ॿ]/;
const ND = Platform.OS !== 'web';

/** Text in Inter; Nepali text uses the phone's Devanagari font, with room for the marks above and below. */
const WEIGHT = { r: '400', m: '500', s: '600', b: '700' };
export function T({ w = 'r', size = 15, color = undefined, style = undefined, children, lines = undefined, center = false, ...rest }) {
  const fonts = useFontsReady();
  const ne = typeof children === 'string' ? DEVANAGARI.test(children) : getLang() === 'ne';
  const geom = fonts && !ne;
  const s = [
    { fontFamily: geom ? ff(w) : undefined, fontWeight: geom ? undefined : WEIGHT[w], fontSize: size, color: color || C.k, lineHeight: Math.round(size * (ne ? 1.55 : 1.32)) },
    center && { textAlign: 'center' },
    style,
  ];
  return (
    <Text style={s} numberOfLines={lines} maxFontSizeMultiplier={1.4} {...rest}>
      {children}
    </Text>
  );
}

/** Frosted glass (header, menu, buttons over photos). Android: a soft see-through colour. */
export function Glass({ style, children = undefined, intensity = 60, solid = false, pointerEvents = undefined, tint = undefined }) {
  if (Platform.OS === 'android' || solid) {
    return (
      <View pointerEvents={pointerEvents} style={[{ backgroundColor: C.glassSolid }, style]}>
        {children}
      </View>
    );
  }
  return (
    <BlurView pointerEvents={pointerEvents} intensity={intensity} tint={tint || (getScheme() === 'dark' ? 'dark' : 'light')} style={[{ overflow: 'hidden', backgroundColor: C.glass }, style]}>
      {children}
    </BlurView>
  );
}

/**
 * An arrow (↗ or →) that tilts and moves forward while its button is pressed (like the website's category tiles).
 * Use inside a Pressable's children function: {({ pressed }) => <GoArrow pressed={pressed} />}
 */
export function GoArrow({ pressed, name = 'arrow', size = 16, color, width = 2 }) {
  const [a] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(a, { toValue: pressed ? 1 : 0, useNativeDriver: Platform.OS !== 'web', speed: 28, bounciness: pressed ? 4 : 10 }).start();
  }, [pressed, a]);
  const up = name === 'arrow'; // ↗ tilts to → and moves forward (as on the website's category tiles); → moves forward
  return (
    <Animated.View style={{ transform: [{ translateX: a.interpolate({ inputRange: [0, 1], outputRange: [0, 3] }) }, { rotate: a.interpolate({ inputRange: [0, 1], outputRange: ['0deg', up ? '45deg' : '0deg'] }) }] }}>
      <Icon name={name} size={size} color={color || C.k} width={width} />
    </Animated.View>
  );
}

/**
 * @typedef {Object} ButtonProps
 * @property {string} title
 * @property {import('react-native').PressableProps['onPress']} onPress
 * @property {'y'|'dk'|'k'|'o'|'g'|'link'|'w'} [kind]
 * @property {string} [testID]
 * @property {string} [icon]
 * @property {string} [iconRight]
 * @property {boolean} [glass]
 * @property {boolean} [back]
 * @property {boolean} [small]
 * @property {boolean} [busy]
 * @property {boolean} [disabled]
 * @property {boolean} [full]
 * @property {string} [color]
 * @property {import('react-native').ViewProps['style']} [style]
 */
export const Button = memo(/** @param {ButtonProps} props */ function Button({ title, testID, onPress, kind = 'y', icon, iconRight, small, glass, back, busy, disabled, style, full = true, color }) {
  const press = useTapAction(onPress, !!back || icon === 'back');
  const bg = { y: C.y, dk: C.dk, k: C.dk, o: C.card, g: C.soft, link: 'transparent', w: '#ffffff' }[kind];
  const fg = color || { y: C.yInk, dk: C.onDk, k: C.onDk, o: C.k, g: C.k, link: C.k, w: '#141414' }[kind];
  return (
    <Pressable testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy: !!busy, disabled: !!(disabled || busy) }}
      disabled={disabled || busy}
      onPress={press}
      style={({ pressed }) => [
        st0.btn,
        {
          backgroundColor: glass ? 'transparent' : bg, height: small ? 40 : 52,
          paddingHorizontal: small ? (full ? 8 : 16) : 22,
          alignSelf: full ? 'stretch' : 'flex-start',
        },
        kind === 'o' && { borderWidth: 1.5, borderColor: C.line2 },
        (disabled || busy) && { opacity: 0.55 },
        pressed && { transform: [{ scale: 0.97 }], opacity: 0.92 },
        style,
      ]}
    >
      {({ pressed }) => (
        <>
          {glass && <ControlMaterial radius={small ? 20 : 26} color={bg} />}
          {icon ? <Icon name={icon} size={small ? 17 : 19} color={fg} width={1.9} /> : null}
          <T w="s" size={small ? 14 : 15.5} color={fg} lines={1}
            adjustsFontSizeToFit={ND} minimumFontScale={0.78} style={{ flexShrink: 1 }}>
            {title}
          </T>
          {iconRight ? <GoArrow pressed={pressed} name={iconRight} size={small ? 16 : 18} color={fg} /> : null}
        </>
      )}
    </Pressable>
  );
});

// A solid material is retained when the user requests less transparency.
export function ControlMaterial({ radius, color, dark = false }) {
  return <>
    <GlassLayer radius={radius} color={color} dark={dark} interactive
      fallbackColor={color + (color === C.y ? 'dc' : 'c9')} />
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius,
      borderWidth: 1, borderColor: dark ? '#ffffff38' : C.k + '1f' }]} />
  </>;
}

export function ClearIcon({ size = 18, dark = false }) {
  const d = size + 8;
  return <View pointerEvents="none" style={[st0.center, { width: d, height: d, borderRadius: d / 2 }]}>
    <ControlMaterial radius={d / 2} color={dark ? C.dk : C.soft} dark={dark} />
    <Icon name="close" size={size} color={dark ? C.onDk : C.k} width={2} />
  </View>;
}

/** Round icon button (back, share, heart …). bg: 'card' | 'soft' | 'glass' | 'dk' | 'y' | colour */
export function IconButton({ name, onPress, size = 42, color = undefined, bg = 'card', label = undefined, fill = false, border = false, style = undefined, width = 1.8 }) {
  const glass = name === 'close' || bg === 'glass';
  const press = useTapAction(onPress, name === 'back');
  const bgc = { card: C.card, soft: C.soft, dk: C.dk, y: C.y, glass: 'transparent' }[bg] || bg;
  const fg = color || (bg === 'dk' ? C.onDk : bg === 'y' ? C.yInk : C.k);
  const inner = <Icon name={name} size={size * 0.46} color={fg} fill={fill} width={width} />;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label || name} onPress={press} hitSlop={6} style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2 }, pressed && { opacity: 0.7, transform: [{ scale: 0.95 }] }, style]}>
      {glass ? (
        <View style={[st0.center, { width: size, height: size, borderRadius: size / 2 }]}>
          <ControlMaterial radius={size / 2} color={bg === 'dk' ? C.dk : C.card} dark={bg === 'dk'} />
          {inner}
        </View>
      ) : (
        <View style={[st0.center, { width: size, height: size, borderRadius: size / 2, backgroundColor: bgc }, (border || bg === 'card') && { borderWidth: 1, borderColor: C.line }]}>{inner}</View>
      )}
    </Pressable>
  );
}

/** The round dark ✕ that closes pop-ups. */
export function CloseX({ onPress, size = 56, style = undefined }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t('Close')} hitSlop={8} style={({ pressed }) => [st0.center, { width: size, height: size, borderRadius: size / 2 }, shadow(), pressed && { transform: [{ scale: 0.94 }] }, style]}>
      <ControlMaterial radius={size / 2} color={C.dk} dark />
      <Icon name="close" size={size * 0.38} color={C.onDk} width={2.2} />
    </Pressable>
  );
}

/** Small pill choice (filters, sort, places). */
export function Chip({ label, choice = false, on = false, onPress, icon = undefined, onClear = false, style = undefined, kind = undefined }) {
  const s = st();
  return (
    <Pressable onPress={onPress} accessibilityRole={choice && ND ? 'radio' : 'button'}
      accessibilityState={choice && ND ? { checked: !!on } : { selected: !!on }}
      style={({ pressed }) => [
        s.chip, choice && ND && { height: undefined, minHeight: 38, maxWidth: '100%', paddingVertical: 6 },
        on && { backgroundColor: C.dk, borderColor: C.dk },
        kind === 'soft' && !on && { backgroundColor: C.soft, borderColor: C.soft },
        pressed && { opacity: 0.8 }, style,
      ]}>
      {icon ? <Icon name={icon} size={16} color={on ? C.onDk : C.k} width={1.8} /> : null}
      <T w="m" size={13.5} color={on ? C.onDk : C.k} lines={choice && ND ? undefined : 1} style={choice && ND ? { flexShrink: 1 } : { maxWidth: 200 }}>
        {label}
      </T>
      {onClear && on ? <ClearIcon dark size={14} /> : null}
    </Pressable>
  );
}

export function Choices({ items, value, onChange, gap = 7, clearable = false }) {
  const buttons = <View accessibilityRole={ND ? 'radiogroup' : undefined} style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
    {items.map(it => <Chip key={it.value} choice label={it.label} on={it.value === value} onPress={() => onChange(it.value)} />)}
  </View>;
  if (!ND || clearable || items.length > 3) return buttons;
  return <NativeSegments chips items={items} value={value} onChange={onChange}>{buttons}</NativeSegments>;
}

/** Choose one of a few (Light / Dark / Auto, English / नेपाली). */
export function Segmented({ items, value, onChange, style = undefined }) {
  const select = useGlassSelection(value, onChange);
  const swipe = useSegmentSwipe(items.findIndex(it => it.value === value), items.length, i => select(items[i].value));
  const buttons = (
    <View {...swipe} style={[{ flexDirection: 'row', borderRadius: R.pill, padding: 4, gap: 4 }, style]} accessibilityRole="radiogroup">
      <GlassLayer radius={23} color={C.soft} />
      {items.map((it) => {
        const on = it.value === value;
        return (
          <Pressable key={it.value} onPress={() => select(it.value)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={[st0.center, { flex: 1, flexDirection: 'row', gap: 6, minHeight: 38, borderRadius: R.pill, paddingHorizontal: ND ? 4 : 10 }, on && [{ backgroundColor: ND ? C.y : C.card }, shadow()]]}>
            {it.icon ? <Icon name={it.icon} size={16} color={on ? (ND ? C.yInk : C.k) : C.g} width={1.9} /> : null}
            <T w={on ? 's' : 'm'} size={13} color={on ? (ND ? C.yInk : C.k) : C.g} center lines={ND ? undefined : 1} style={ND && { flexShrink: 1 }}>
              {it.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
  if (!ND || items.some(it => it.icon)) return buttons;
  return <NativeSegments items={items} value={value} onChange={select}>{buttons}</NativeSegments>;
}

export function Input({ icon = undefined, style = undefined, inputStyle = undefined, right = undefined, inputRef = undefined, ...rest }) {
  const s = st();
  const [focus, setFocus] = useState(false);
  return (
    <View style={[s.input, focus && { borderColor: C.k }, style]}>
      {icon ? <Icon name={icon} size={19} color={C.g} /> : null}
      <TextInput
        ref={inputRef}
        allowFontScaling={false}
        placeholderTextColor={C.g3}
        keyboardAppearance={getScheme()}
        selectionColor={C.k}
        style={[s.inputText, { fontFamily: ff('r') }, Platform.OS === 'web' && { outlineStyle: 'none' }, inputStyle]}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        {...rest}
      />
      {right}
    </View>
  );
}

export function Card({ style = undefined, children, pad = 18 }) {
  const s = st();
  return <View style={[s.card, { padding: pad }, style]}>{children}</View>;
}

/** Section title with "See all ↗". */
export function Section({ title, sub = undefined, action = undefined, onAction = undefined, children, style = undefined, live = false }) {
  const s = st();
  return (
    <View style={[{ marginTop: 30 }, style]}>
      <View style={s.secHead}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {live ? <LiveDot /> : null}
            <T w="b" size={20} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.4 }}>
              {title}
            </T>
          </View>
          {sub ? (
            <T size={13} color={C.g} style={{ marginTop: 2 }}>
              {sub}
            </T>
          ) : null}
        </View>
        {action ? (
          <Pressable onPress={onAction} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessibilityRole="button">
            {({ pressed }) => (
              <>
                <T w="s" size={13.5} color={C.g}>
                  {action}
                </T>
                <GoArrow pressed={pressed} size={14} color={C.g} />
              </>
            )}
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** A small red "live" dot that gently pulses. */
export function LiveDot() {
  const [a] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(a, { toValue: 1, duration: 1400, useNativeDriver: ND }));
    loop.start();
    return () => loop.stop();
  }, [a]);
  return (
    <View style={{ width: 10, height: 10, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: C.green, opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }), transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] }) }] }} />
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.green }} />
    </View>
  );
}

// Share the pulse across loading cards and pages.
// Stop it as soon as the last placeholder has left the screen.
const pulse = new Animated.Value(0.6);
let consumers = 0;
let animation;
function joinPulse() {
  if (++consumers === 1) {
    const fade = toValue => Animated.timing(pulse, { toValue, duration: 650, useNativeDriver: ND, isInteraction: false });
    animation = Animated.loop(Animated.sequence([fade(1), fade(0.45)]));
    animation.start();
  }
  return () => {
    if (--consumers === 0) {
      animation.stop();
      pulse.setValue(0.6);
    }
  };
}

/** @param {{ w?: import('react-native').DimensionValue, h?: number, r?: number, style?: import('react-native').ViewProps['style'] }} props */
export function Skel({ w = '100%', h = 14, r = 8, style }) {
  useEffect(joinPulse, []);
  return <Animated.View testID="skeleton" pointerEvents="none" style={[{ width: w, height: h, borderRadius: r, backgroundColor: C.line2, opacity: pulse }, style]} />;
}

export function CardSkel({ width }) {
  const s = st();
  return (
    <View style={[s.ad, { width }]}>
      <Skel h={width * 0.78} r={0} />
      <View style={{ padding: 12, gap: 8 }}>
        <Skel w="40%" h={10} />
        <Skel w="85%" />
        <Skel w="55%" h={12} />
      </View>
    </View>
  );
}

/** Friendly empty / error message with an optional button. */
export function Empty({ icon = 'search', title, text = undefined, button = undefined, onPress = undefined, style = undefined }) {
  return (
    <View style={[{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 28 }, style]}>
      <View style={[st0.center, { width: 72, height: 72, borderRadius: 36, backgroundColor: C.y }]}>
        <Icon name={icon} size={30} color={C.yInk} />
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

export function Loading({ style = undefined, compact = false }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={t('Loading…')} pointerEvents="none"
      style={[st0.center, { width: '100%', minHeight: compact ? 80 : 160, padding: compact ? 10 : 20 }, style]}>
      <WingLoader size={compact ? 56 : 80} />
    </View>
  );
}

export function AdPhoto({ uri = undefined, style, rk = undefined, onLoad = undefined }) {
  if (uri) return <Image source={{ uri }} style={[{ backgroundColor: C.soft }, style]}
    contentFit="cover" transition={150} recyclingKey={rk} onLoad={onLoad} />;
  return (
    <View style={[st0.center, { backgroundColor: C.ySoft }, style]}>
      <Image source={LOGO} style={{ width: '34%', aspectRatio: 1, opacity: 0.9 }} contentFit="contain" />
    </View>
  );
}

/** The photos of an ad on its card: swipe sideways through them; the dots show which one you are on. */
function CardPhotos({ ad, w, h }) {
  const s = st();
  const [i, setI] = useState(0);
  const ims = ad.ims && ad.ims.length > 1 ? ad.ims.slice(0, 6) : null;
  if (!ims) return <AdPhoto uri={ad.img} rk={String(ad.id)} style={{ width: w, height: h }} />;
  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const k = Math.round(e.nativeEvent.contentOffset.x / w);
          if (k !== i) setI(k);
        }}
        style={{ width: w, height: h }}
      >
        {ims.map((u, k) => (
          <AdPhoto key={k} uri={u} rk={ad.id + '-' + k} style={{ width: w, height: h }} />
        ))}
      </ScrollView>
      <View style={s.dots} pointerEvents="none">
        {ims.map((_, k) => <View key={k} style={[s.dot, k === i && { width: 12, backgroundColor: '#fff' }]} />)}
      </View>
    </View>
  );
}

function Heart({ saved, onSave }) {
  return (
    <Pressable onPress={onSave} hitSlop={8} style={[st0.center, st0.heart, { backgroundColor: C.card }, shadow()]} accessibilityRole="button" accessibilityLabel={t('Save')} accessibilityState={{ selected: !!saved }}>
      <Icon name="heart" size={17} color={saved ? C.red : C.k} fill={saved} width={1.9} />
    </Pressable>
  );
}

/**
 * One ad, like the website's cards.
 * @typedef {Object} AdCardProps
 * @property {{ id: number|string, t: string, img?: string, cn?: string, s?: string, so?: boolean|number, f?: boolean|number, pf?: string, p?: string|number, pu?: string, l?: string, w?: string }} ad
 * @property {number} width
 * @property {import('react-native').PressableProps['onPress']} onPress
 * @property {boolean} [saved]
 * @property {() => void} [onSave]
 * @property {'grid'|'list'|'mini'} [look] Two-column grid, photo-left list or compact 3×2 cards.
 */
export const AdCard = memo(/** @param {AdCardProps} props */ function AdCard({ ad, width, onPress, saved, onSave, look = 'grid' }) {
  const s = st();
  const sold = !!ad.so;
  const badges = (
    <>
      {ad.f ? (
        <View style={[s.badge, { backgroundColor: C.y }]}>
          <Icon name="star" size={11} color={C.yInk} fill width={1.4} />
        </View>
      ) : null}
      {sold ? (
        <View style={[s.badge, { backgroundColor: C.dk, left: ad.f ? 36 : 8 }]}>
          <T w="s" size={10.5} color={C.onDk}>{t('Sold')}</T>
        </View>
      ) : null}
    </>
  );
  const price = (size) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' }}>
      <T w="b" size={size} lines={1} adjustsFontSizeToFit={ND} minimumFontScale={0.8} style={{ flexShrink: 1 }}>{ad.pf || ad.p}</T>
      {ad.pu ? <T size={11.5} color={C.g} lines={1}>{' ' + ad.pu}</T> : null}
    </View>
  );

  if (look === 'mini') {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.ad, { width, padding: 5, borderRadius: 18 }, pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] }]} accessibilityRole="button" accessibilityLabel={ad.t}>
        <View style={{ borderRadius: 13, overflow: 'hidden' }}>
          <AdPhoto uri={ad.img} rk={String(ad.id)} style={{ width: '100%', aspectRatio: 1 }} />
          {badges}
        </View>
        <View style={{ paddingHorizontal: 4, paddingTop: 6, paddingBottom: 4 }}>
          {price(13)}
          <T size={11.5} color={C.g} lines={1}>{ad.t}</T>
        </View>
      </Pressable>
    );
  }

  if (look === 'list') {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.ad, { width, flexDirection: 'row', padding: 8, gap: 12 }, pressed && { opacity: 0.92 }]} accessibilityRole="button" accessibilityLabel={ad.t}>
        <View style={{ width: 118, borderRadius: 14, overflow: 'hidden' }}>
          <AdPhoto uri={ad.img} rk={String(ad.id)} style={{ width: 118, height: 118 }} />
          {badges}
        </View>
        <View style={{ flex: 1, paddingVertical: 4, paddingRight: 34 }}>
          {ad.cn ? <T w="b" size={10.5} color={C.g2} lines={1} style={s.cat}>{ad.cn}</T> : null}
          <T w="s" size={14} lines={2} style={{ marginTop: 2 }}>{ad.t}</T>
          {ad.s ? <T size={12} color={C.g} lines={1} style={{ marginTop: 2 }}>{ad.s}</T> : null}
          <View style={{ marginTop: 'auto' }}>{price(15)}</View>
          <View style={s.where}>
            <Icon name="pin" size={12} color={C.g2} />
            <T size={11.5} color={C.g2} lines={1} style={{ flexShrink: 1 }}>{[ad.l, ad.w].filter(Boolean).join(' · ')}</T>
          </View>
        </View>
        {onSave ? <View style={{ position: 'absolute', top: 10, right: 10 }}><Heart saved={saved} onSave={onSave} /></View> : null}
      </Pressable>
    );
  }

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.ad, { width }, pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] }]} accessibilityRole="button" accessibilityLabel={ad.t}>
      <View style={{ padding: 6, paddingBottom: 0 }}>
        <View style={{ borderRadius: 15, overflow: 'hidden' }}>
          <CardPhotos ad={ad} w={width - 14} h={Math.round((width - 14) / 1.08)} />
          {badges}
        </View>
        {onSave ? <View style={{ position: 'absolute', top: 14, right: 14 }}><Heart saved={saved} onSave={onSave} /></View> : null}
      </View>
      <View style={{ padding: 11, paddingTop: 9 }}>
        {ad.cn ? <T w="b" size={10.5} color={C.g2} lines={1} style={s.cat}>{ad.cn}</T> : null}
        <T w="s" size={13.5} lines={2} style={{ marginTop: 3, minHeight: 36 }}>{ad.t}</T>
        {ad.s ? <T size={11.5} color={C.g} lines={1} style={{ marginTop: 2 }}>{ad.s}</T> : null}
        <View style={{ marginTop: 6 }}>{price(15)}</View>
        <View style={s.where}>
          <Icon name="pin" size={12} color={C.g2} />
          <T size={11.5} color={C.g2} lines={1} style={{ flexShrink: 1 }}>{[ad.l, ad.w].filter(Boolean).join(' · ')}</T>
        </View>
      </View>
    </Pressable>
  );
});

/** Banner / advertise card (home slides, listings and ad banners from the dashboard). */
export function BannerCard({ item, onPress, ratio = 16 / 9, contentWidth = undefined, style = undefined, home = false }) {
  const tap = useTapAction((item?.link && item.link !== '#') || item?.app ? onPress : undefined);
  if (!item) return null;
  // On a 320px phone the 268px Home slide has only 151px for a full
  // three-line Nepali title and eyebrow. Save vertical space without
  // resizing the type. Let longer copy grow all narrow slides together.
  const narrowHome = home && contentWidth > 0 && contentWidth < 288;
  const inline = !home && !!contentWidth;
  const frame = narrowHome ? { minHeight: contentWidth / ratio } : { aspectRatio: ratio };
  if (item.type === 'banner' && item.img) {
    const caption = item.showText && (item.title || item.text);
    const learnMore = !home && ratio > 1 && tap && caption;
    return (
      <Pressable onPress={tap} style={[frame, { borderRadius: 20, overflow: 'hidden', backgroundColor: C.soft }, style]}
        accessibilityRole={tap ? 'link' : 'image'} accessibilityLabel={[t('Sponsored'), item.title || item.advertiser, item.showText && item.text].filter(Boolean).join(', ')}>
        {({ pressed }) => (
          <>
        <Image source={{ uri: item.img }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        {caption ? (
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingRight: home && tap ? 62 : 16, backgroundColor: 'rgba(0,0,0,.42)' }}>
            {!home && ratio >= 1 && <T w="s" size={11} color="#fff">{t('Sponsored')}</T>}
            {item.title ? <T w="b" size={17} color="#fff" lines={2}>{item.title}</T> : null}
            {item.text ? <T size={13} color="#fff" lines={2}>{item.text}</T> : null}
            {learnMore ? <View style={[st0.bannerBtn, { backgroundColor: C.y }]}><T w="s" size={13} color={C.yInk}>{t('Learn more')}</T></View> : null}
          </View>
        ) : null}
        {home && tap ? <View style={[st0.center, st0.go, { backgroundColor: '#fff' }]}><GoArrow pressed={pressed} size={18} color="#141414" /></View> : null}
          </>
        )}
      </Pressable>
    );
  }
  const textFrame = inline ? { minHeight: contentWidth / ratio } : frame;
  const points = Array.isArray(item.points) ? item.points.filter(Boolean) : [];
  // Same looks as the website's slides: yellow, dark, light, image.
  const look = { yellow: [C.y, '#141414', 'rgba(20,20,20,.68)'], dark: ['#0a0a0a', '#fff', 'rgba(255,255,255,.72)'], light: ['#fff3a6', '#141414', 'rgba(20,20,20,.65)'], image: ['#0a0a0a', '#fff', 'rgba(255,255,255,.8)'] }[item.style] || [C.y, '#141414', 'rgba(20,20,20,.68)'];
  return (
    <Pressable onPress={tap} style={[textFrame, { borderRadius: 20, overflow: 'hidden', backgroundColor: look[0],
      paddingHorizontal: 18, paddingVertical: narrowHome ? 12 : 18, justifyContent: 'flex-end' }, style]} accessibilityRole={tap ? 'link' : 'text'}>
      {({ pressed }) => (
        <>
      <View style={[st0.rings, { borderColor: item.style === 'dark' || item.style === 'image' ? 'rgba(255,221,0,.12)' : 'rgba(0,0,0,.05)' }]} />
      {item.style === 'image' && item.img ? (
        <>
          <Image source={{ uri: item.img }} style={StyleSheet.absoluteFill} contentFit="cover" />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,.42)' }]} />
        </>
      ) : null}
      {item.eyebrow ? (
        <T w="b" size={11} color={look[2]} style={{ textTransform: getLang() === 'ne' ? 'none' : 'uppercase', letterSpacing: getLang() === 'ne' ? 0 : 0.8, marginBottom: 6 }} lines={1}>
          {item.eyebrow}
        </T>
      ) : null}
      <T w="b" size={21} color={look[1]} lines={inline ? undefined : 3} style={{ maxWidth: '80%', letterSpacing: getLang() === 'ne' ? 0 : -0.4 }}>
        {item.title}
      </T>
      {item.text ? <T size={13} color={look[2]} lines={inline ? undefined : 2} style={{ marginTop: 4, maxWidth: '80%' }}>{item.text}</T> : null}
      {inline && points.length > 0 ? (
        <View style={{ marginTop: 10, gap: 5 }}>
          {points.map((point, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="check" size={14} color={look[1]} />
              <T w="m" size={13} color={look[1]} style={{ flex: 1 }}>{point}</T>
            </View>
          ))}
        </View>
      ) : null}
      {item.button && tap ? (
        <View style={[st0.bannerBtn, { backgroundColor: item.style === 'yellow' ? '#141414' : C.y }]}>
          <T w="s" size={13} color={item.style === 'yellow' ? '#fff' : '#141414'} lines={1} adjustsFontSizeToFit minimumFontScale={0.78}>{item.button}</T>
        </View>
      ) : tap ? (
        <View style={[st0.center, st0.go, { backgroundColor: '#fff' }]}><GoArrow pressed={pressed} size={18} color="#141414" /></View>
      ) : null}
        </>
      )}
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
  const [a] = useState(() => new Animated.Value(0));
  const timer = useRef(null);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    toastFn = (m) => {
      setMsg(m);
      if (timer.current) clearTimeout(timer.current);
      Animated.timing(a, { toValue: 1, duration: 180, useNativeDriver: ND }).start();
      timer.current = setTimeout(() => Animated.timing(a, { toValue: 0, duration: 180, useNativeDriver: ND }).start(() => setMsg('')), 2500);
    };
    return () => {
      toastFn = null;
    };
  }, [a]);
  if (!msg) return null;
  return (
    <Animated.View pointerEvents="none" style={[st0.toast, { backgroundColor: C.dk, bottom: insets.bottom + 104, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }, shadow()]}>
      <T w="m" size={14} color={C.onDk} center>{msg}</T>
    </Animated.View>
  );
}

/** Back button shown when a menu-bar page is opened as a normal page. */
export function StackBack({ route, navigation, style = undefined }) {
  if (ND || !route?.params?.stacked) return null;
  return <IconButton name="back" onPress={() => navigation.goBack()} label={t('Back')} style={[{ marginBottom: 10 }, style]} />;
}

/** Space at the bottom so the floating menu never covers the last item. */
export function useBottomGap(extra = 0) {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 10) + 96 + extra;
}

// Styles without colours (same in both looks).
export const st0 = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  btn: { borderRadius: R.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  heart: { width: 34, height: 34, borderRadius: 17 },
  go: { position: 'absolute', right: 14, bottom: 14, width: 40, height: 40, borderRadius: 20 },
  rings: { position: 'absolute', right: -60, top: -70, width: 210, height: 210, borderRadius: 105, borderWidth: 34 },
  bannerBtn: { alignSelf: 'flex-start', marginTop: 12, height: 38, paddingHorizontal: 18, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '86%', paddingHorizontal: 18, paddingVertical: 12, borderRadius: R.pill },
});

// Styles with colours (made once for light and once for dark).
export const st = themed((C) => ({
  chip: { height: 38, paddingHorizontal: 15, borderRadius: R.pill, borderWidth: 1, borderColor: C.line2, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: { height: 52, borderRadius: R.pill, borderWidth: 1.5, borderColor: C.line2, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 10 },
  inputText: { flex: 1, height: '100%', fontSize: 15.5, color: C.k },
  card: { backgroundColor: C.card, borderRadius: R.card, borderWidth: 1, borderColor: C.line },
  secHead: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 18, marginBottom: 14, gap: 10 },
  ad: { backgroundColor: C.card, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  badge: { position: 'absolute', top: 8, left: 8, height: 24, minWidth: 24, paddingHorizontal: 7, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cat: { textTransform: 'uppercase', letterSpacing: 0.6 },
  where: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 },
  dots: { position: 'absolute', bottom: 8, alignSelf: 'center', flexDirection: 'row', gap: 4, backgroundColor: 'rgba(0,0,0,.28)', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 4 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.6)' },
}));
