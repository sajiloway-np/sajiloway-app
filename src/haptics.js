import { createContext, useContext } from 'react';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export const HAPTIC_LEVELS = ['subtle', 'default', 'strong'];

// Explicit opt-in for glass selectors, Back, banners and Home categories.
// The provider applies the same user preference to all of them.
/** @type {import('react').Context<(() => void) | null>} */
export const TapFeedback = createContext(null);

export function useTapAction(action, enabled = true) {
  const feedback = useContext(TapFeedback);
  return enabled && feedback && action ? (...args) => {
    feedback();
    return action(...args);
  } : action;
}

// Both a tap and a completed swipe use the same selection callback.
export function useGlassSelection(value, change) {
  const feedback = useContext(TapFeedback);
  return next => {
    if (next === value) return;
    feedback?.();
    change(next);
  };
}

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
