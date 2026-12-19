import React from 'react';
import { Platform, Switch } from 'react-native';
import { C } from '../theme';

export default function BrandSwitch({ label, value, onValueChange }) {
  return (
    <Switch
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
