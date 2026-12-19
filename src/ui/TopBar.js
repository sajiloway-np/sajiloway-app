// The header at the top of each page. No strip across the screen: only its contents have a background –
// the heading (or the person's name and photo) sits in a rounded glass pill and the buttons are glass circles.
// Over the plain page they look soft and light; when the page scrolls underneath they turn see-through.
import React, { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Pressable from './Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, getScheme } from '../theme';
import { Glass, Icon, T } from './index';
import { useNavigation, useRoute } from '../navigator';
import { getLang, t } from '../i18n';

export const BAR_H = 64; // header height below the phone's status bar

export function useTopGap(extra = 0) {
  const insets = useSafeAreaInsets();
  return insets.top + BAR_H + extra;
}

function tint() {
  return getScheme() === 'dark' ? { backgroundColor: 'rgba(34,34,32,.72)', borderColor: 'rgba(255,255,255,.08)' } : { backgroundColor: 'rgba(255,255,255,.72)', borderColor: 'rgba(20,20,20,.06)' };
}

/** The glass pill that wraps a page heading, or the name and photo on the home page. */
export function TopPill({ children, style = undefined, onPress = undefined, label = undefined }) {
  const inner = (
    <Glass intensity={40} style={[s.pill, tint(), style]}>
      {children}
    </Glass>
  );
  if (!onPress) return <View style={{ flexShrink: 1 }}>{inner}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [{ flexShrink: 1, borderRadius: 24 }, pressed && { opacity: 0.85 }]}>
      {inner}
    </Pressable>
  );
}

/** A round glass header button: an icon, or a short text (e.g. the language "ने" / "EN"). */
export function TopBtn({ name = undefined, text = undefined, onPress, label, fill = undefined, color = undefined }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={label || name} style={({ pressed }) => [{ borderRadius: 23 }, pressed && { transform: [{ scale: 0.93 }] }]}>
      <Glass intensity={40} style={[s.btn, tint()]}>
        {name ? <Icon name={name} size={20} color={color || C.k} fill={fill} width={1.9} /> : <T w="b" size={text && text.length > 2 ? 12 : 14}>{text}</T>}
      </Glass>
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
  const minimum = getLang() === 'ne' ? 128 : 96;
  const balance = Math.min(Math.abs(left - right), Math.max(0, available - minimum));
  const colors = tint();
  return <>
    <View pointerEvents="box-none" style={s.buttons} onLayout={e => setLeft(e.nativeEvent.layout.width)}>
      {back}
    </View>
    <View pointerEvents="box-none" style={s.slot} onLayout={e => setAvailable(e.nativeEvent.layout.width)}>
      <View pointerEvents="box-none" style={[s.center, left < right ? { marginLeft: balance } : { marginRight: balance }]}>
        {/* The text sizes the pill. Native blur stays behind it as a separate layer. */}
        <View accessible accessibilityRole="header" style={[s.pill, s.heading, s.iosTitle, twoLines && s.twoLines, { borderColor: colors.borderColor }]}>
          <Glass pointerEvents="none" intensity={40} style={[StyleSheet.absoluteFill, { backgroundColor: colors.backgroundColor }]} />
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
  // Stacked menu pages need their own fixed Back button on mobile.
  const stacked = Platform.OS !== 'web' && (route?.params?.stacked || route?.name === 'Saved');
  const goBack = onBack || (stacked ? navigation?.goBack : undefined);
  const back = goBack && <TopBtn name="back" label={t('Back')} onPress={goBack} />;
  return (
    <View pointerEvents="box-none" style={[{ position: 'absolute', left: side, right: side, top: 0, paddingTop: insets.top }, style]}>
      <View pointerEvents="box-none" style={s.row}>
        {heading && Platform.OS === 'ios' ? (
          <IOSHeader heading={heading} back={back} twoLines={twoLines}>{children}</IOSHeader>
        ) : (
          <>
            {back}
            {heading && <TopPill style={[s.heading, twoLines && s.twoLines]}>{heading}</TopPill>}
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
