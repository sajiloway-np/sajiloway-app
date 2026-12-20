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
    mask: ['#000000e6', '#000000c9', '#000000a0', '#00000050', '#00000000'],
    tint: ['36', '26', '15', '08'],
    top: ['c6', 'c2', 'be', '48'],
    bottom: ['94', '7c', '50', '21'],
  },
  dark: {
    mask: ['#000000ff', '#000000fa', '#000000e6', '#00000099', '#00000000'],
    tint: ['66', '4d', '2b', '10'],
    top: ['d0', 'ce', 'c6', '70'],
    bottom: ['cc', 'b8', '88', '40'],
  },
};

export function ScrollEdge({ height, bottom = false, lightSurface = false }) {
  const reduced = useContext(ReduceTransparency);
  if (Platform.OS === 'web' || !(height > 0)) return null;
  const scheme = lightSurface ? 'light' : getScheme();
  const bg = lightSurface ? '#ffffff' : C.bg;
  const start = { x: 0.5, y: bottom ? 1 : 0 };
  const end = { x: 0.5, y: bottom ? 0 : 1 };
  const fade = edgeFades[scheme];
  const material = !reduced && edge;
  const tint = reduced ? ['ff', 'fa', 'dd', '89']
    : material ? fade.tint : bottom ? fade.bottom : fade.top;
  return (
    <View style={[styles.edge, bottom ? { bottom: 0, height } : { top: 0, height }]}
      pointerEvents="none" accessible={false} accessibilityElementsHidden>
      {material && <EdgeMaterial scheme={scheme} start={start} end={end} />}
      <LinearGradient style={StyleSheet.absoluteFill} start={start} end={end}
        colors={[bg + tint[0], bg + tint[1], bg + tint[2], bg + tint[3], bg + '00']} />
    </View>
  );
}

function EdgeMaterial({ scheme, start, end }) {
  const { Host, Mask, Rectangle, foregroundStyle } = edge;
  return (
    <Host style={StyleSheet.absoluteFill} pointerEvents="none" ignoreSafeArea="all" colorScheme={scheme}>
      <Mask>
        <Rectangle modifiers={[foregroundStyle({ type: 'material', material: 'thin' })]} />
        <Mask.Content>
          <Rectangle modifiers={[foregroundStyle({
            type: 'linearGradient', startPoint: start, endPoint: end,
            colors: edgeFades[scheme].mask,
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
export function GlassProvider({ children }) {
  if (Platform.OS !== 'ios') return children;
  return <IOSGlassProvider>{children}</IOSGlassProvider>;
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
