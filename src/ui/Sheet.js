// Pop-up that slides up from the bottom, closed with the round dark ✕ (or by tapping outside / swiping down).
// Bottom row: [left button]  ✕  [right button]
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { T, CloseX } from './index';
import { t } from '../i18n';

const ND = Platform.OS !== 'web';

export default function Sheet({ open, onClose, title, children, left, right, scroll = true, tall }) {
  const insets = useSafeAreaInsets();
  const [shown, setShown] = useState(open);
  const a = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (open) {
      setShown(true);
      drag.setValue(0);
      Animated.timing(a, { toValue: 1, duration: 240, useNativeDriver: ND }).start();
    } else if (shown) {
      Animated.timing(a, { toValue: 0, duration: 190, useNativeDriver: ND }).start(() => setShown(false));
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (e, g) => g.dy > 6,
        onPanResponderMove: (e, g) => drag.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (e, g) => (g.dy > 110 || g.vy > 0.8 ? onClose() : Animated.spring(drag, { toValue: 0, useNativeDriver: ND, bounciness: 0 }).start()),
      }),
    [onClose] // eslint-disable-line react-hooks/exhaustive-deps
  );
  if (!shown) return null;
  const H = Dimensions.get('window').height;
  const Body = scroll ? ScrollView : View;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: C.shade, opacity: a }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('Close')} />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents="box-none">
        <Animated.View
          style={[
            s.sheet,
            { backgroundColor: C.card, maxHeight: H * (tall ? 0.92 : 0.86), paddingBottom: Math.max(insets.bottom, 14) },
            tall && { height: H * 0.92 },
            { transform: [{ translateY: Animated.add(a.interpolate({ inputRange: [0, 1], outputRange: [H * 0.6, 0] }), drag) }] },
          ]}
        >
          <View {...pan.panHandlers} style={{ paddingTop: 10, paddingBottom: 6 }}>
            <View style={[s.grab, { backgroundColor: C.line2 }]} />
            {title ? (
              <T w="b" size={19} center lines={1} style={{ marginTop: 12, paddingHorizontal: 24 }}>
                {title}
              </T>
            ) : null}
          </View>
          <Body style={tall ? { flex: 1 } : undefined} contentContainerStyle={scroll ? { paddingHorizontal: 20, paddingBottom: 16 } : undefined} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </Body>
          <View style={s.foot}>
            <View style={{ flex: 1 }}>{left}</View>
            <CloseX onPress={onClose} size={52} />
            <View style={{ flex: 1 }}>{right}</View>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  sheet: { borderTopLeftRadius: 30, borderTopRightRadius: 30, width: '100%', maxWidth: 640, alignSelf: 'center' },
  grab: { width: 42, height: 5, borderRadius: 3, alignSelf: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 10 },
});
