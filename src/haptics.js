import { createContext } from 'react';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export const HAPTIC_LEVELS = ['subtle', 'default', 'strong'];

// A dedicated context lets every control use the saved strength without
// subscribing each button to unrelated account, feed and inbox changes.
/** @type {import('react').Context<(() => void) | null>} */
export const TapFeedback = createContext(null);

// Preview and committed taps use the same feedback. Android's system effects
// respect device settings and may vary by phone.
export async function tapHaptic(enabled, level) {
  if (!enabled) return;
  try {
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined') navigator.vibrate?.(level === 'subtle' ? 6 : level === 'strong' ? 22 : 12);
    } else if (Platform.OS === 'android') {
      const effects = Haptics.AndroidHaptics;
      const modern = Platform.Version >= 34;
      const style = {
        subtle: modern ? effects.Segment_Frequent_Tick : effects.Clock_Tick,
        default: modern ? effects.Segment_Tick : effects.Virtual_Key,
        strong: Platform.Version >= 30 ? effects.Confirm : effects.Long_Press,
      };
      await Haptics.performAndroidHapticsAsync(style[level] || style.default);
    } else {
      const { Light, Medium, Heavy } = Haptics.ImpactFeedbackStyle;
      await Haptics.impactAsync(level === 'subtle' ? Light : level === 'strong' ? Heavy : Medium);
    }
  } catch {
    // Missing haptic hardware or browser support must never interrupt a tap.
  }
}
