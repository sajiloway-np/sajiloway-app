// Frosted-glass header that stays at the top while the page scrolls underneath it.
// The glass stays inside the header (nothing spills onto the page below).
import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { Glass } from './index';

export const BAR_H = 64; // header height below the phone's status bar

export function useTopGap(extra = 0) {
  const insets = useSafeAreaInsets();
  return insets.top + BAR_H + extra;
}

export default function TopBar({ children, style }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, right: 0, top: 0 }, style]}>
      <Glass style={{ paddingTop: insets.top }}>
        <View style={{ height: BAR_H, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 10, width: '100%', maxWidth: 760, alignSelf: 'center' }}>{children}</View>
      </Glass>
    </View>
  );
}
