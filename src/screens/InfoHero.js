import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { T } from '../ui';
import { gray, ink, yellow } from './infoNativeStyles';

// Shared phone hero for About, Contact, Help, Privacy and Terms.
export function PageHero({ children, help = false }) {
  const size = help ? 380 : 400;
  return <LinearGradient colors={['#f7f6f1', '#fbfaf7']} style={{ overflow: 'hidden' }}>
    <LinearGradient pointerEvents="none" colors={['#fff3c4', '#fff3c400']} start={{ x: 0.92, y: 0 }} end={{ x: 0.46, y: 0.72 }}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 320 }} />
    <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2,
      bottom: help ? -180 : -200, right: help ? '16%' : '18%', backgroundColor: 'rgba(255,221,0,.16)' }} />
    {children}
  </LinearGradient>;
}

export function PageLabel({ dark = false, final = false, legal = false, children }) {
  const nepali = /[ऀ-ॿ]/.test(children);
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <View style={{ width: legal ? 22 : 28, height: 3, borderRadius: 3, backgroundColor: final ? ink : yellow }} />
    <T color={dark ? '#cfcec7' : final ? '#3a3820' : gray} size={legal ? 11 : 11.5} w={legal ? 'b' : 's'}
      style={{ textTransform: 'uppercase', letterSpacing: nepali ? 0 : 1.5, flexShrink: 1 }}>{children}</T>
  </View>;
}
