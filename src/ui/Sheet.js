// Pop-up that slides up from the bottom, closed with the round dark ✕ (or by tapping outside / swiping down).
// Bottom row: [left button]  ✕  [right button]
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { C, getScheme } from '../theme';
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
      atTop.current = true;
      Animated.timing(a, { toValue: 1, duration: 240, useNativeDriver: ND }).start();
    } else if (shown) {
      Animated.timing(a, { toValue: 0, duration: 190, useNativeDriver: ND }).start(() => setShown(false));
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const atTop = useRef(true); // the list inside is scrolled to the very top
  // Like iPhone sheets: once the list is at the top, dragging down anywhere moves the pop-up and closes it.
  const cardPan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (e, g) => atTop.current && g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.3,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (e, g) => drag.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (e, g) => (g.dy > 110 || g.vy > 0.55 ? onClose() : Animated.spring(drag, { toValue: 0, useNativeDriver: ND, bounciness: 0 }).start()),
        onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: ND, bounciness: 0 }).start(),
      }),
    [onClose] // eslint-disable-line react-hooks/exhaustive-deps
  );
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
      {/* the page behind: blurred and dimmed */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: a }]}>
        {Platform.OS === 'android' ? null : <BlurView intensity={22} tint={getScheme() === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: C.shade, opacity: 0.75 }]} />
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('Close')} />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents="box-none">
        <Animated.View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', transform: [{ translateY: Animated.add(a.interpolate({ inputRange: [0, 1], outputRange: [H * 0.6, 0] }), drag) }] }}>
        {/* grab bar above the card – swipe it down to close */}
        <View {...pan.panHandlers} style={{ height: 26, alignItems: 'center', justifyContent: 'center' }}>
          <View style={[s.grab, { backgroundColor: 'rgba(255,255,255,.92)' }]} />
        </View>
        <View
          {...cardPan.panHandlers}
          style={[
            s.sheet,
            { backgroundColor: C.card, maxHeight: H * (tall ? 0.9 : 0.84), paddingBottom: Math.max(insets.bottom, 14) },
            tall && { height: H * 0.9 },
          ]}
        >
          <View {...pan.panHandlers} style={{ paddingTop: 20, paddingBottom: 6 }}>
            {title ? (
              <T w="b" size={19} center lines={1} style={{ paddingHorizontal: 24 }}>
                {title}
              </T>
            ) : null}
          </View>
          <Body
            style={[tall ? { flex: 1 } : null, scroll && Platform.OS === 'web' ? { overscrollBehavior: 'none' } : null]}
            {...(scroll ? { scrollEventThrottle: 16, onScroll: (e) => (atTop.current = e.nativeEvent.contentOffset.y <= 1) } : {})}
            contentContainerStyle={scroll ? { paddingHorizontal: 20, paddingBottom: 16 } : undefined} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </Body>
          <View style={s.foot}>
            <View style={{ flex: 1 }}>{left}</View>
            <CloseX onPress={onClose} size={52} />
            <View style={{ flex: 1 }}>{right}</View>
          </View>
        </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  sheet: { borderTopLeftRadius: 40, borderTopRightRadius: 40, width: '100%', overflow: 'hidden' },
  grab: { width: 42, height: 5, borderRadius: 3, alignSelf: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 10 },
});
