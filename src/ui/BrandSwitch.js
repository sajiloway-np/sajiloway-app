import React from 'react';
import { Platform, Switch } from 'react-native';
import { C } from '../theme';

export default function BrandSwitch({ label, value, onValueChange }) {
  // React Native's iOS Switch defaults to alignSelf: 'flex-start', which
  // overrides the row's centering when a translated label wraps.
  return (
    <Switch
      style={{ alignSelf: 'center', flexShrink: 0 }}
      accessibilityLabel={label}
      value={value}
      onValueChange={onValueChange}
      trackColor={{ true: C.y, false: C.line2 }}
      {...Platform.select({
        ios: { ios_backgroundColor: C.line2 },
        android: { thumbColor: C.onDk },
        web: { thumbColor: C.onDk, activeThumbColor: C.onDk },
      })}
    />
  );
}
