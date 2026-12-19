// Full-screen forms resize with the Android window. iOS needs the keyboard
// inset explicitly, including a sheet's distance from the top of the screen.
import React from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

export default function KeyboardFrame({ offset = 0, ...props }) {
  if (Platform.OS === 'ios') {
    // RN writes its own paddingBottom, even with the keyboard hidden. Keep
    // the caller's safe padding and absolute controls inside the resized area.
    return <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={offset}>
      <View {...props} />
    </KeyboardAvoidingView>;
  }
  return <View {...props} />;
}
