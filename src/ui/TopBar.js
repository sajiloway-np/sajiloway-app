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
import { t } from '../i18n';

export const BAR_H = 64; // header height below the phone's status bar

export function useTopGap(extra = 0) {
  const insets = useSafeAreaInsets();
  return insets.top + BAR_H + extra;
}

function tint() {
  return getScheme() === 'dark' ? { backgroundColor: 'rgba(34,34,32,.72)', borderColor: 'rgba(255,255,255,.08)' } : { backgroundColor: 'rgba(255,255,255,.72)', borderColor: 'rgba(20,20,20,.06)' };
}

/** The glass pill that wraps a page heading, or the name and photo on the home page. */
export function TopPill({ children, style, onPress = undefined, label = undefined }) {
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

// Balance the available title space even when one side has two actions.
// The original glass pill can shrink, and the buttons keep their hit areas.
function CenteredTitle({ items, index }) {
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(0);
  return <>
    <View pointerEvents="box-none" style={s.side} onLayout={e => setLeft(e.nativeEvent.layout.width)}>
      {items.slice(0, index)}
    </View>
    <View pointerEvents="box-none" style={[s.title, {
      paddingLeft: Math.max(0, right - left), paddingRight: Math.max(0, left - right),
    }]}>
      {items[index]}
    </View>
    <View pointerEvents="box-none" style={s.side} onLayout={e => setRight(e.nativeEvent.layout.width)}>
      {items.slice(index + 1)}
    </View>
  </>;
}

function NativeHeader({ children }) {
  const route = useRoute();
  const navigation = useNavigation();
  /** @returns {React.ReactElement<{ name?: string, onPress?: Function }>[] } */
  const elements = nodes => React.Children.toArray(nodes).filter(React.isValidElement);
  let items = elements(children);
  // A menu item can also be pushed onto the stack. Its Back belongs in
  // the fixed header, where it stays accessible after scrolling.
  if ((route?.params?.stacked || route?.name === 'Saved') &&
      !items.some(item => item.type === TopBtn && item.props.name === 'back')) {
    items = elements([<TopBtn key="stack-back" name="back" label={t('Back')} onPress={navigation.goBack} />, children]);
  }
  // The profile pill on Home is an action, not a page title.
  const title = items.findIndex(item => item.type === TopPill && !item.props.onPress);
  if (Platform.OS === 'ios' && title >= 0) return <CenteredTitle items={items} index={title} />;
  return items;
}

export default function TopBar({ children, style = undefined }) {
  const insets = useSafeAreaInsets();
  const side = Math.max(insets.left, insets.right);
  return (
    <View pointerEvents="box-none" style={[{ position: 'absolute', left: side, right: side, top: 0, paddingTop: insets.top }, style]}>
      <View pointerEvents="box-none" style={s.row}>
        {Platform.OS === 'web' ? children : <NativeHeader>{children}</NativeHeader>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  side: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  row: { height: BAR_H, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8, width: '100%', maxWidth: 760, alignSelf: 'center' },
  pill: { minHeight: 48, borderRadius: 24, paddingLeft: 6, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, overflow: 'hidden' },
  btn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', borderWidth: 1, overflow: 'hidden' },
});
