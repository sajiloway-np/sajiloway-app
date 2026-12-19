// Simple Android menus use a Material 3 sheet. The rows stay in React Native
// so the selected values, fonts, icons and callbacks match the other screens.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import Sheet from './Sheet';
import { CloseX, T } from './index';

// Only Android can mount the Compose host. Some preview runtimes cannot
// resolve Expo UI subpaths, in which case the same choices use our RN modal.
function materialControls() {
  if (Platform.OS !== 'android') return null;
  try {
    return require('@expo/ui/jetpack-compose');
  } catch {
    return null;
  }
}
const material = materialControls();

export default function ChoiceSheet({ open, title, children, onClose }) {
  if (!material?.ModalBottomSheet || !material.Host || !material.RNHostView) {
    return <Sheet open={open} title={title} onClose={onClose}>{children}</Sheet>;
  }
  return <MaterialChoices open={open} title={title} onClose={onClose}>{children}</MaterialChoices>;
}

function MaterialChoices({ open, title, children, onClose }) {
  const { Host, ModalBottomSheet, RNHostView } = material;
  const { height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const ref = useRef(null);
  const hiding = useRef(null);
  const [mounted, setMounted] = useState(open);
  // Keep Compose mounted through its own dismissal animation.
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    const sheet = ref.current;
    if (open) {
      // A quick second tap can reopen the same host while Compose is hiding.
      if (sheet && hiding.current === sheet) sheet.expand().catch(() => {});
      hiding.current = null;
      return;
    }
    if (!sheet) return;
    hiding.current = sheet;
    let cancelled = false;
    const finish = () => {
      if (cancelled) return;
      hiding.current = null;
      setMounted(false);
    };
    sheet.hide().then(finish, finish);
    return () => { cancelled = true; };
  }, [open]);
  if (!mounted) return null;
  return <Host style={StyleSheet.absoluteFill} pointerEvents="none" seedColor={C.y}
    colorScheme={C.scheme === 'dark' ? 'dark' : 'light'}>
    <ModalBottomSheet ref={ref} containerColor={C.card} contentColor={C.k} scrimColor={C.shade}
      skipPartiallyExpanded onDismissRequest={() => { onClose(); setMounted(false); }}>
      <RNHostView matchContents={{ vertical: true }}>
        {/* Compose supplies the safe insets and drag handle. Let only the options scroll on short screens. */}
        <View style={{ width: '100%', maxHeight: height - top - bottom - 48, paddingHorizontal: 20, paddingBottom: 16 }}>
          <T w="b" size={19} accessibilityRole="header" style={{ marginBottom: 10 }}>{title}</T>
          <ScrollView nestedScrollEnabled style={{ maxHeight: height * 0.65 }}>{children}</ScrollView>
          <CloseX onPress={onClose} size={52} style={{ alignSelf: 'center', marginTop: 10 }} />
        </View>
      </RNHostView>
    </ModalBottomSheet>
  </Host>;
}
