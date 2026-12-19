import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { BlurTargetView, BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, getScheme } from '../theme';

// An iOS 26 phone can still run a client built without the glass API.
function nativeGlass() {
  if (Platform.OS !== 'ios') return null;
  try {
    const glass = require('expo-glass-effect');
    return glass.isGlassEffectAPIAvailable() && glass.isLiquidGlassAvailable() ? glass.GlassView : null;
  } catch {
    return null;
  }
}
const LiquidGlass = nativeGlass();
const ReduceTransparency = createContext(false);

// Keep layout, text, touch handling and accessibility on the original control.
// Only the material behind it changes. Colors come from the current palette.
export function GlassLayer({ radius, color, dark = false, interactive = false, fallbackColor = color }) {
  const reduced = useContext(ReduceTransparency);
  const frame = [StyleSheet.absoluteFill, { borderRadius: radius }];
  if (Platform.OS !== 'ios' || reduced) {
    return <View pointerEvents="none" style={[frame, { backgroundColor: reduced ? color : fallbackColor }]} />;
  }
  // Keep the yellow Post button light enough for its dark icon in both themes.
  const accent = color === C.y;
  const scheme = accent ? 'light' : dark ? 'dark' : getScheme();
  if (LiquidGlass) {
    // Use tint instead of changing the opacity of UIVisualEffectView.
    return <LiquidGlass pointerEvents="none" style={frame} colorScheme={scheme}
      glassEffectStyle="regular" tintColor={color + (accent ? 'e6' : dark ? 'aa' : '50')} isInteractive={interactive} />;
  }
  return (
    <BlurView pointerEvents="none" intensity={66} tint={scheme} style={[frame, styles.clip]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: color + (accent ? 'e6' : dark ? 'bf' : '82') }]} />
    </BlurView>
  );
}

// Insets make space for the clock and indicators, but do not obscure text
// scrolling beneath them. Place one non-interactive layer after all screens.
export function StatusBlur({ children }) {
  const { top } = useSafeAreaInsets();
  const target = useRef(null);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let current = true;
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', enabled => {
      current = false;
      setReduced(enabled);
    });
    AccessibilityInfo.isReduceTransparencyEnabled().then(enabled => {
      if (current) setReduced(enabled);
    }).catch(() => {});
    return () => { current = false; sub.remove(); };
  }, []);

  if (Platform.OS === 'web') return children;
  const android = Platform.OS === 'android';
  const useTarget = android && Number(Platform.Version) >= 31 && !!BlurTargetView;
  const blur = !reduced && (!android || useTarget);
  return (
    <ReduceTransparency.Provider value={reduced}>
      {useTarget ? <BlurTargetView ref={target} style={styles.scene}>{children}</BlurTargetView> : children}
      {top > 0 && (
        <View pointerEvents="none" accessible={false} style={[styles.status, { height: top }]}>
          {blur && <BlurView style={StyleSheet.absoluteFill} intensity={84} tint={getScheme()}
            {...(useTarget ? { blurTarget: target, blurMethod: 'dimezisBlurViewSdk31Plus' } : {})} />}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: reduced ? C.bg : blur ? C.glass : C.glassSolid }]} />
        </View>
      )}
    </ReduceTransparency.Provider>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  scene: { flex: 1 },
  status: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
});
