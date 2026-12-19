// Keep long choices, icons and optional, tap-again-to-clear fields in the
// branded row. Native segmented controls only support short, exclusive choices.
import React, { useContext } from 'react';
import { TapFeedback } from '../haptics';
import { Platform, View, useWindowDimensions } from 'react-native';
import { ff, useFontsReady } from '../fonts';
import { C, getScheme, R } from '../theme';

function controls() {
  try {
    if (Platform.OS === 'ios') return { ios: require('@react-native-segmented-control/segmented-control').default };
    if (Platform.OS === 'android') return { android: require('@expo/ui/jetpack-compose') };
  } catch {
    // Some preview clients can't resolve native modules or Compose subpaths.
  }
  return null;
}
const native = controls();

export default function NativeSegments({ items, value, onChange, chips = false, children }) {
  const { width, fontScale } = useWindowDimensions();
  const fonts = useFontsReady();
  const tap = useContext(TapFeedback);
  if (!native || items.length < 2 || items.length > 3 || items.some(it => it.icon)) return children;
  // Allow space for sheet/card insets, and the Material selection mark.
  const segment = (Math.min(width, 640) - (chips ? 76 : 68)) / items.length;
  const inset = Platform.OS === 'android' ? 40 : 16;
  if (items.some(it => !it.label || String(it.label).length * 7 * Math.max(1, fontScale) + inset > segment)) return children;
  const active = C.y;
  const inactive = chips ? C.card : C.soft;
  const ink = C.yInk;
  const muted = chips ? C.k : C.g;
  const select = item => {
    if (!item || item.value === value) return;
    tap?.();
    onChange(item.value);
  };
  const size = chips ? 13.5 : 13;
  if (native.ios) {
    // UIKit looks up PostScript names directly. An Expo family alias can
    // return nil here and drop the selected foreground color along with it.
    const useGeom = fonts && items.some(item => !/[ऀ-ॿ]/.test(item.label));
    const regular = useGeom ? { fontFamily: 'Geom-Medium' } : {};
    const selected = useGeom ? { fontFamily: 'Geom-SemiBold' } : {};
    // Use the package's public props. Its legacy NativeMethods base predates React 19.
    const Control = /** @type {React.ComponentType<import('@react-native-segmented-control/segmented-control').SegmentedControlProps>} */ (native.ios);
    return <View style={{ borderRadius: R.pill, overflow: 'hidden', backgroundColor: inactive }}>
      <Control values={items.map(item => String(item.label))} selectedIndex={items.findIndex(item => item.value === value)}
        onChange={event => select(items[event.nativeEvent.selectedSegmentIndex])}
        appearance={getScheme()} tintColor={active} backgroundColor={inactive}
        fontStyle={{ color: muted, fontSize: size, ...regular }}
        activeFontStyle={{ color: ink, fontSize: size, ...selected }}
        style={{ height: chips ? 38 : 46 }} />
    </View>;
  }
  if (!native.android) return children;
  const { Host, SingleChoiceSegmentedButtonRow, SegmentedButton, Text } = native.android;
  if (!Host || !SingleChoiceSegmentedButtonRow || !SegmentedButton?.Label || !Text) return children;
  const colors = {
    activeContainerColor: active, inactiveContainerColor: inactive,
    activeContentColor: ink, inactiveContentColor: muted,
    activeBorderColor: active, inactiveBorderColor: C.line2,
  };
  return <Host style={{ width: '100%', height: 48 }} colorScheme={getScheme()} seedColor={C.y} ignoreSafeAreaKeyboardInsets>
    <SingleChoiceSegmentedButtonRow>
      {items.map(item => {
        const selected = item.value === value;
        const family = fonts && !/[ऀ-ॿ]/.test(item.label) ? ff(selected ? 's' : 'm') : undefined;
        return <SegmentedButton key={item.value} selected={selected} colors={colors} onClick={() => select(item)}>
          <SegmentedButton.Label>
            <Text style={{ fontSize: size, fontFamily: family }} color={selected ? ink : muted}>{String(item.label)}</Text>
          </SegmentedButton.Label>
        </SegmentedButton>;
      })}
    </SingleChoiceSegmentedButtonRow>
  </Host>;
}
