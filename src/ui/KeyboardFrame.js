// Full-screen forms resize with the Android window. iOS needs the keyboard
// inset explicitly, including a sheet's distance from the top of the screen.
import React from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

export default function KeyboardFrame({ offset = 0, ...props }) {
  if (Platform.OS === 'ios') {
    return <KeyboardAvoidingView {...props} behavior="padding" keyboardVerticalOffset={offset} />;
  }
  return <View {...props} />;
}
