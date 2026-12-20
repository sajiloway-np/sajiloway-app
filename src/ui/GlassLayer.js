import React, { createContext, useContext, useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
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
const EdgeSettings = createContext(null);

// Mask the material in SwiftUI itself. A mask on a React Native parent of
// a UIKit BlurView can prevent the underlying visual effect from rendering.
function nativeEdge() {
  if (Platform.OS !== 'ios') return null;
  try {
    const { Host, Mask, Rectangle } = require('@expo/ui/swift-ui');
    const { foregroundStyle } = require('@expo/ui/swift-ui/modifiers');
    if (Host && Mask?.Content && Rectangle && foregroundStyle) {
      return { Host, Mask, Rectangle, foregroundStyle };
    }
  } catch {
    // A preview client without the SwiftUI subpaths can still draw the fade.
  }
  return null;
}
const edge = nativeEdge();

// The light iOS material already brightens the content beneath it. Fade
// both layers toward the controls. Without blur, protect the clock with tint.
const edgeFades = {
  light: {
    mask: ['e6', 'c9', 'a0', '50'],
    tint: ['36', '26', '15', '08'],
    top: ['c6', 'c2', 'be', '48'],
    bottom: ['94', '7c', '50', '21'],
  },
  dark: {
    mask: ['ff', 'fa', 'e6', '99'],
    tint: ['66', '4d', '2b', '10'],
    top: ['d0', 'ce', 'c6', '70'],
    bottom: ['cc', 'b8', '88', '40'],
  },
};

const reducedTint = ['ff', 'fa', 'dd', '89'];
const fullMask = ['ff', 'ff', 'f9', 'c0'];

function percent(value) {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 50;
}

// Keep the original gradients at 50%. Interpolate each stop independently
// so the inner edge always finishes clear of the buttons and header.
/** @returns {[string, string, string, string, string]} */
function fadeColors(bg, normal, strongest, strength) {
  const stop = i => {
    const base = parseInt(normal[i], 16);
    const alpha = strength <= 50 ? base * strength / 50
      : base + (parseInt(strongest[i], 16) - base) * (strength - 50) / 50;
    return bg + Math.round(alpha).toString(16).padStart(2, '0');
  };
  return [stop(0), stop(1), stop(2), stop(3), bg + '00'];
}

export function ScrollEdge({ height, bottom = false, lightSurface = false }) {
  const reduced = useContext(ReduceTransparency);
  const side = bottom ? 'bottom' : 'top';
  const settings = useContext(EdgeSettings)?.[side];
  if (Platform.OS === 'web' || !(height > 0)) return null;
  const blur = reduced ? 50 : percent(settings?.blur);
  const opacity = reduced ? 100 : 100 - percent(settings?.transparency);
  const material = !reduced && edge && blur > 0;
  if (!material && opacity === 0) return null;
  const scheme = lightSurface ? 'light' : getScheme();
  const bg = lightSurface ? '#ffffff' : C.bg;
  const start = { x: 0.5, y: bottom ? 1 : 0 };
  const end = { x: 0.5, y: bottom ? 0 : 1 };
  const fade = edgeFades[scheme];
  // On gradient-only clients adjust the spread inside the same safe area.
  const spread = blur <= 50 ? 0.4 + blur * 0.012 : 1 + (blur - 50) * 0.005;
  const colors = fadeColors(bg, edge ? fade.tint : fade[side], reducedTint, opacity);
  return (
    <View style={[styles.edge, bottom ? { bottom: 0, height } : { top: 0, height }]}
      pointerEvents="none" accessible={false} accessibilityElementsHidden>
      {material && <EdgeMaterial scheme={scheme} start={start} end={end} blur={blur} />}
      {opacity > 0 && <LinearGradient style={StyleSheet.absoluteFill} start={start} end={end}
        locations={edge ? undefined : [0, 0.25 * spread, 0.5 * spread, 0.75 * spread, 1]}
        colors={colors} />}
    </View>
  );
}

function EdgeMaterial({ scheme, start, end, blur }) {
  const { Host, Mask, Rectangle, foregroundStyle } = edge;
  const material = blur < 25 ? 'ultraThin' : blur <= 60 ? 'thin' : blur <= 85 ? 'regular' : 'thick';
  return (
    <Host style={StyleSheet.absoluteFill} pointerEvents="none" ignoreSafeArea="all" colorScheme={scheme}>
      <Mask>
        <Rectangle modifiers={[foregroundStyle({ type: 'material', material })]} />
        <Mask.Content>
          <Rectangle modifiers={[foregroundStyle({
            type: 'linearGradient', startPoint: start, endPoint: end,
            colors: fadeColors('#000000', edgeFades[scheme].mask, fullMask, blur),
          })]} />
        </Mask.Content>
      </Mask>
    </Host>
  );
}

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

// Share the accessibility preference without adding a native view above the page.
// Floating headers and menus own their own edges. There is no window overlay.
export function GlassProvider({ children, edges }) {
  return (
    <EdgeSettings.Provider value={edges}>
      {Platform.OS === 'ios' ? <IOSGlassProvider>{children}</IOSGlassProvider> : children}
    </EdgeSettings.Provider>
  );
}

function IOSGlassProvider({ children }) {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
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

  return <ReduceTransparency.Provider value={reduced}>{children}</ReduceTransparency.Provider>;
}

const styles = StyleSheet.create({
  edge: { position: 'absolute', left: 0, right: 0, overflow: 'hidden' },
  clip: { overflow: 'hidden' },
});
