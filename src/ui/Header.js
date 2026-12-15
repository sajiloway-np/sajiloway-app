// Top bar for inner screens: back button, title, buttons on the right.
import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { C } from '../theme';
import { T, IconButton } from './index';
import { t } from '../i18n';

export default function Header({ title, right, back = true, transparent, onBack }) {
  const insets = useSafeAreaInsets();
  const nav = useNavigation();
  return (
    <View style={{ paddingTop: insets.top + 6, paddingBottom: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: transparent ? 'transparent' : C.bg }}>
      {back && (nav.canGoBack() || onBack) ? <IconButton name="back" onPress={onBack || (() => nav.goBack())} label={t('Back')} /> : null}
      <T w="b" size={20} lines={1} style={{ flex: 1, marginLeft: back ? 2 : 4 }}>
        {title || ''}
      </T>
      {right}
    </View>
  );
}
