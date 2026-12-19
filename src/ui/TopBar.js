// The header at the top of each page. No strip across the screen: only its contents have a background –
// the heading (or the person's name and photo) sits in a rounded glass pill and the buttons are glass circles.
// Over the plain page they look soft and light; when the page scrolls underneath they turn see-through.
import React, { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Pressable from './Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, getScheme } from '../theme';
import { Glass, Icon, T } from './index';
import { GlassLayer } from './GlassLayer';
import { TapFeedback } from '../haptics';
import { useNavigation, useRoute } from '../navigator';
import { getLang, t } from '../i18n';
import { needsHeaderBack, titleMargins } from './headerLayout';

export const BAR_H = 64; // header height below the phone's status bar

export function useTopGap(extra = 0) {
  const insets = useSafeAreaInsets();
  return insets.top + BAR_H + extra;
}

function tint() {
  return getScheme() === 'dark' ? { backgroundColor: 'rgba(34,34,32,.72)', borderColor: 'rgba(255,255,255,.08)' } : { backgroundColor: 'rgba(255,255,255,.72)', borderColor: 'rgba(20,20,20,.06)' };
}

function Surface({ style, children, interactive = false }) {
  if (Platform.OS !== 'ios') return <Glass intensity={40} style={[tint(), style]}>{children}</Glass>;
  return (
    <View style={[style, { borderColor: tint().borderColor }]}>
      <GlassLayer radius={StyleSheet.flatten(style).borderRadius} color={getScheme() === 'dark' ? C.soft : C.card} interactive={interactive} />
      {children}
    </View>
  );
}

/** The glass pill that wraps a page heading, or the name and photo on the home page. */
export function TopPill({ children, style = undefined, onPress = undefined, label = undefined, heading = false }) {
  const inner = (
    <Surface style={[s.pill, style]} interactive={!!onPress}>
      {children}
    </Surface>
  );
  if (!onPress) return <View accessible={heading || undefined} accessibilityRole={heading ? 'header' : undefined} style={{ flexShrink: 1 }}>{inner}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [{ flexShrink: 1, borderRadius: 24 }, pressed && { opacity: 0.85 }]}>
      {inner}
    </Pressable>
  );
}

/** A round glass header button: an icon, or a short text (e.g. the language "ने" / "EN"). */
export function TopBtn({ name = undefined, text = undefined, onPress, label, fill = undefined, color = undefined }) {
  const tap = React.useContext(TapFeedback);
  const language = text === 'EN' || text === 'ने';
  const select = language && tap && onPress ? event => { const result = onPress(event); tap(); return result; } : onPress;
  return (
    <Pressable onPress={select} hitSlop={6} accessibilityRole="button" accessibilityLabel={label || name} style={({ pressed }) => [{ borderRadius: 23 }, pressed && { transform: [{ scale: 0.93 }] }]}>
      <Surface style={s.btn} interactive>
        {name ? <Icon name={name} size={20} color={color || C.k} fill={fill} width={1.9} /> : <T w="b" size={text && text.length > 2 ? 12 : 14}>{text}</T>}
      </Surface>
    </Pressable>
  );
}

// Only measure the controls. A flexible spacer in an action group would
// incorrectly consume the title's space when the groups are unequal.
function IOSHeader({ back, children, heading, twoLines }) {
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(0);
  const [available, setAvailable] = useState(0);
  // Center when possible. Narrow phones keep room for the label even
  // when there are two buttons on the right (e.g. My ads).
  const margins = titleMargins(left, right, available, getLang());
  const colors = tint();
  return <>
    <View pointerEvents="box-none" style={s.buttons} onLayout={e => setLeft(e.nativeEvent.layout.width)}>
      {back}
    </View>
    <View pointerEvents="box-none" style={s.slot} onLayout={e => setAvailable(e.nativeEvent.layout.width)}>
      <View pointerEvents="box-none" style={[s.center, margins]}>
        {/* The text sizes the pill. Native blur stays behind it as a separate layer. */}
        <View accessible accessibilityRole="header" style={[s.pill, s.heading, s.iosTitle, twoLines && s.twoLines, { borderColor: colors.borderColor }]}>
          <GlassLayer radius={s.pill.borderRadius} color={getScheme() === 'dark' ? C.soft : C.card} />
          {heading}
        </View>
      </View>
    </View>
    <View pointerEvents="box-none" style={s.buttons} onLayout={e => setRight(e.nativeEvent.layout.width)}>
      {children}
    </View>
  </>;
}

export default function TopBar({ children = undefined, heading = undefined, twoLines = false, onBack = undefined, style = undefined }) {
  const insets = useSafeAreaInsets();
  const route = useRoute();
  const navigation = useNavigation();
  const side = Math.max(insets.left, insets.right);
  const goBack = onBack || (needsHeaderBack(Platform.OS, route) ? navigation?.goBack : undefined);
  const back = goBack && <TopBtn name="back" label={t('Back')} onPress={goBack} />;
  return (
    <View pointerEvents="box-none" style={[{ position: 'absolute', left: side, right: side, top: 0, paddingTop: insets.top }, style]}>
      <View pointerEvents="box-none" style={s.row}>
        {heading && Platform.OS === 'ios' ? (
          <IOSHeader heading={heading} back={back} twoLines={twoLines}>{children}</IOSHeader>
        ) : (
          <>
            {back}
            {heading && <TopPill heading style={[s.heading, twoLines && s.twoLines]}>{heading}</TopPill>}
            {heading && children && <View style={{ flex: 1 }} />}
            {children}
          </>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  slot: { flex: 1 },
  center: { alignItems: 'center' },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iosTitle: { maxWidth: '100%' },
  heading: { paddingLeft: 16 },
  twoLines: { paddingVertical: 4 },
  row: { height: BAR_H, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8, width: '100%', maxWidth: 760, alignSelf: 'center' },
  pill: { minHeight: 48, borderRadius: 24, paddingLeft: 6, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, overflow: 'hidden' },
  btn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', borderWidth: 1, overflow: 'hidden' },
});
