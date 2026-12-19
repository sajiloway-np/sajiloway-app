// Pop-up that slides up from the bottom, closed with the round dark ✕ (or by tapping outside / swiping down).
// Bottom row: [left button]  ✕  [right button]
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { C, getScheme } from '../theme';
import { T, CloseX } from './index';
import { t } from '../i18n';

const ND = Platform.OS !== 'web';
/** @satisfies {Pick<React.CSSProperties, 'overscrollBehavior'>} */
const webScroll = { overscrollBehavior: 'none' };

// The responder and the scroll event share a position without re-rendering
// the sheet on every scroll frame, even when the parent changes onClose.
function createScrollTracker() {
  let atTop = true;
  let atEnd = true;
  return {
    reset() { atTop = true; atEnd = true; },
    onScroll(e) {
      const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
      atTop = contentOffset.y <= 1;
      if (contentSize && layoutMeasurement) atEnd = contentSize.height - contentOffset.y - layoutMeasurement.height < 40;
    },
    atEnd: () => atEnd,
    capture(e, g) {
      return g.numberActiveTouches === 1 && atTop && g.dy > 8 && g.dy > Math.abs(g.dx) * 1.3;
    },
  };
}

// Hold off on full-screen campaigns while a picker, login or reminder is visible.
const openSheets = new Set();
const listeners = new Set();
export function useSheetOpen() {
  return React.useSyncExternalStore(subscribe, hasSheet, hasSheet);
}
function hasSheet() { return openSheets.size > 0; }
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export default function Sheet({ open, onClose, onBack = onClose, onDismiss = undefined, title, children, left = null, right = null, scroll = true, scrollKey = undefined, tall = false, bottom = null, followEnd = false }) {
  const insets = useSafeAreaInsets();
  const { height: H } = useWindowDimensions();
  // On short phones let the last filter row fit above the fixed actions.
  // The handle and the top inset stay outside the card.
  const compactLimit = Math.min(540, H - insets.top - 26);
  const maxHeight = tall ? H * 0.9 : Math.max(H * 0.84, compactLimit);
  const [shown, setShown] = useState(open);
  React.useLayoutEffect(() => {
    if (!shown) return;
    const id = {};
    openSheets.add(id);
    listeners.forEach(fn => fn());
    return () => {
      openSheets.delete(id);
      listeners.forEach(fn => fn());
    };
  }, [shown]);
  const [a] = useState(() => new Animated.Value(0));
  const [drag] = useState(() => new Animated.Value(0));
  const [tracker] = useState(createScrollTracker);
  const body = useRef(null);
  // A live conversation should follow new rows only while reading the latest one.
  const follow = () => {
    if (tracker.atEnd()) body.current?.scrollToEnd({ animated: false });
  };
  // Mount on open, but keep the sheet visible until its exit animation finishes.
  if (open && !shown) setShown(true);
  // Each picker level mounts a new scroll view at the top without replaying the sheet animation.
  useEffect(() => {
    if (open) tracker.reset();
  }, [open, scrollKey, tracker]);
  useEffect(() => {
    if (!shown) return;
    if (open) drag.setValue(0);
    const animation = Animated.timing(a, { toValue: open ? 1 : 0, duration: open ? 240 : 190, useNativeDriver: ND });
    animation.start(({ finished }) => {
      if (finished && !open) setShown(false);
    });
    return () => animation.stop();
  }, [open, shown, a, drag]);
  // Like iPhone sheets: once the list is at the top, dragging down anywhere moves the pop-up and closes it.
  const cardPan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: tracker.capture,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (e, g) => drag.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (e, g) => (g.dy > 110 || g.vy > 0.55 ? onClose() : Animated.spring(drag, { toValue: 0, useNativeDriver: ND, bounciness: 0 }).start()),
        onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: ND, bounciness: 0 }).start(),
      }),
    [onClose, drag, tracker]
  );
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (e, g) => g.dy > 6,
        onPanResponderMove: (e, g) => drag.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (e, g) => (g.dy > 110 || g.vy > 0.8 ? onClose() : Animated.spring(drag, { toValue: 0, useNativeDriver: ND, bounciness: 0 }).start()),
        onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: ND, bounciness: 0 }).start(),
      }),
    [onClose, drag]
  );
  // Keep the iOS Modal mounted to receive UIKit's completion before opening a sibling sheet.
  if (!shown && !(Platform.OS === 'ios' && onDismiss)) return null;
  const Body = scroll ? ScrollView : View;
  return (
    <Modal transparent visible={shown} animationType="none" onDismiss={onDismiss}
      onRequestClose={Platform.OS === 'android' ? onBack : onClose} statusBarTranslucent navigationBarTranslucent>
      {/* the page behind: blurred and dimmed */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: a }]}>
        {Platform.OS === 'android' ? null : <BlurView intensity={22} tint={getScheme() === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: C.shade, opacity: 0.75 }]} />
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('Close')} />
      </Animated.View>
      {/* Android's native Modal uses adjustResize. Only iOS needs extra keyboard padding. */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'flex-end', paddingTop: ND ? insets.top : 0,
          paddingLeft: ND ? insets.left : 0, paddingRight: ND ? insets.right : 0 }} pointerEvents="box-none">
        <Animated.View accessibilityViewIsModal onAccessibilityEscape={onBack}
          style={{ width: '100%', maxWidth: 640, flexShrink: 1, alignSelf: 'center', transform: [{ translateY: Animated.add(a.interpolate({ inputRange: [0, 1], outputRange: [H * 0.6, 0] }), drag) }] }}>
        {/* grab bar above the card – swipe it down to close */}
        <View {...pan.panHandlers} style={{ height: 26, alignItems: 'center', justifyContent: 'center' }}>
          <View style={[s.grab, { backgroundColor: 'rgba(255,255,255,.92)' }]} />
        </View>
        <View
          {...cardPan.panHandlers}
          style={[
            s.sheet,
            { backgroundColor: C.card, flexShrink: 1, maxHeight, paddingBottom: Math.max(insets.bottom, 14) },
            tall && { height: H * 0.9 },
          ]}
        >
          <View {...pan.panHandlers} style={{ paddingTop: 20, paddingBottom: 6 }}>
            {title ? (
              <T w="b" size={19} accessibilityRole="header" center={Platform.OS !== 'android'} style={{ paddingHorizontal: 24 }}>
                {title}
              </T>
            ) : null}
          </View>
          <Body
            key={scrollKey}
            {...(scroll && followEnd && { ref: body, onContentSizeChange: follow, onLayout: follow })}
            style={{ ...(tall && { flex: 1 }), ...(scroll && Platform.OS === 'web' && webScroll) }}
            {...(scroll ? { scrollEventThrottle: 16, onScroll: tracker.onScroll } : {})}
            contentContainerStyle={scroll ? { paddingHorizontal: 20, paddingBottom: 16 } : undefined} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </Body>
          {bottom}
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
