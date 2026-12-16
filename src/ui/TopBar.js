// The header at the top of each page. No strip across the screen: only its contents have a background –
// the heading (or the person's name and photo) sits in a rounded glass pill and the buttons are glass circles.
// Over the plain page they look soft and light; when the page scrolls underneath they turn see-through.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, getScheme } from '../theme';
import { Glass, Icon, T } from './index';

export const BAR_H = 64; // header height below the phone's status bar

export function useTopGap(extra = 0) {
  const insets = useSafeAreaInsets();
  return insets.top + BAR_H + extra;
}

function tint() {
  return getScheme() === 'dark' ? { backgroundColor: 'rgba(34,34,32,.72)', borderColor: 'rgba(255,255,255,.08)' } : { backgroundColor: 'rgba(255,255,255,.72)', borderColor: 'rgba(20,20,20,.06)' };
}

/** The glass pill that wraps a page heading, or the name and photo on the home page. */
export function TopPill({ children, style, onPress, label }) {
  const inner = (
    <Glass intensity={40} style={[s.pill, tint(), style]}>
      {children}
    </Glass>
  );
  if (!onPress) return <View style={{ flexShrink: 1 }}>{inner}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [{ flexShrink: 1 }, pressed && { opacity: 0.85 }]}>
      {inner}
    </Pressable>
  );
}

/** A round glass header button: an icon, or a short text (e.g. the language "ने" / "EN"). */
export function TopBtn({ name, text, onPress, label, fill, color }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={label || name} style={({ pressed }) => [pressed && { transform: [{ scale: 0.93 }] }]}>
      <Glass intensity={40} style={[s.btn, tint()]}>
        {name ? <Icon name={name} size={20} color={color || C.k} fill={fill} width={1.9} /> : <T w="b" size={text && text.length > 2 ? 12 : 14}>{text}</T>}
      </Glass>
    </Pressable>
  );
}

export default function TopBar({ children, style }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, paddingTop: insets.top }, style]}>
      <View pointerEvents="box-none" style={s.row}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { height: BAR_H, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8, width: '100%', maxWidth: 760, alignSelf: 'center' },
  pill: { minHeight: 48, borderRadius: 24, paddingLeft: 6, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, overflow: 'hidden' },
  btn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', borderWidth: 1, overflow: 'hidden' },
});
