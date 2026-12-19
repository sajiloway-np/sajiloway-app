// Preserve the app's resting styles. Only the pressed state is platform-specific.
import React from 'react';
import { Platform, Pressable as Control, StyleSheet } from 'react-native';
import { TapFeedback } from '../haptics';
import { C } from '../theme';

const feedback = StyleSheet.create({
  pressed: { opacity: 0.85 },
  clip: { overflow: 'hidden' },
});

/** @type {typeof Control} */
const Pressable = Platform.OS === 'web' ? Control : React.forwardRef(function NativePressable(
  { style, android_ripple, ...props }, ref
) {
  const feedbackTap = React.useContext(TapFeedback);
  if (props.disabled || !(props.onPress || props.onLongPress)) {
    return <Control {...props} ref={ref} style={style} />;
  }
  // Fire on a completed press only. A scroll, a cancelled drag and a
  // disabled or pending action should never cause an impact.
  const { onPress, accessibilityState } = props;
  const press = feedbackTap && onPress && !accessibilityState?.busy && !accessibilityState?.disabled
    ? event => { feedbackTap(); return onPress(event); }
    : onPress;
  if (Platform.OS === 'ios') {
    // Retain custom animated feedback where a control already provides it.
    const iosStyle = typeof style === 'function' ? style : ({ pressed }) => [style, pressed && feedback.pressed];
    return <Control {...props} ref={ref} onPress={press} style={iosStyle} />;
  }

  const resting = typeof style === 'function' ? style({ pressed: false }) : style;
  const { backgroundColor, borderRadius, overflow } = StyleSheet.flatten(resting) || {};
  const dark = backgroundColor === C.dk || backgroundColor === C.black ||
    (C.scheme === 'dark' && backgroundColor !== C.y && backgroundColor !== '#ffffff');
  const ripple = android_ripple ?? {
    borderless: false, foreground: true,
    color: dark ? 'rgba(255,255,255,0.2)' : 'rgba(20,20,20,0.14)',
  };
  return <Control {...props} ref={ref} onPress={press} android_ripple={ripple}
    style={borderRadius && !overflow ? [resting, feedback.clip] : resting} />;
});

export default Pressable;
