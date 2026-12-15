// Bottom sheet that slides up (pickers, filters, report).
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { T, IconButton } from './index';
import { t } from '../i18n';

const ND = Platform.OS !== 'web';

export default function Sheet({ open, onClose, title, children, footer, scroll = true, tall }) {
  const insets = useSafeAreaInsets();
  const [shown, setShown] = useState(open);
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (open) {
      setShown(true);
      Animated.timing(a, { toValue: 1, duration: 220, useNativeDriver: ND }).start();
    } else if (shown) {
      Animated.timing(a, { toValue: 0, duration: 180, useNativeDriver: ND }).start(() => setShown(false));
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!shown) return null;
  const H = Dimensions.get('window').height;
  const Body = scroll ? ScrollView : View;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(20,20,20,.45)', opacity: a }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('Close')} />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents="box-none">
        <Animated.View
          style={[
            s.sheet,
            { maxHeight: H * (tall ? 0.92 : 0.82), paddingBottom: Math.max(insets.bottom, 12) },
            tall && { height: H * 0.92 },
            { transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [H * 0.5, 0] }) }] },
          ]}
        >
          <View style={s.grab} />
          <View style={s.head}>
            <T w="b" size={18} style={{ flex: 1 }} lines={1}>
              {title}
            </T>
            <IconButton name="close" size={36} onPress={onClose} label={t('Close')} />
          </View>
          <Body style={tall ? { flex: 1 } : undefined} contentContainerStyle={scroll ? { paddingHorizontal: 18, paddingBottom: 12 } : undefined} keyboardShouldPersistTaps="handled">
            {children}
          </Body>
          {footer ? <View style={{ paddingHorizontal: 18, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line }}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, width: '100%', maxWidth: 640, alignSelf: 'center' },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: C.line2, alignSelf: 'center', marginTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 8, paddingBottom: 10 },
});
