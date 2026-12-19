import { useContext, useMemo } from 'react';
import { TapFeedback } from '../haptics';
import { PanResponder, Platform } from 'react-native';

// Icon switches keep their branded artwork. Dragging changes the choice,
// while taps, vertical scrolling and the web controls keep their own handlers.
export default function useSegmentSwipe(index, count, select) {
  const tap = useContext(TapFeedback);
  return useMemo(() => {
    if (Platform.OS === 'web' || index < 0) return {};
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, gesture) =>
        gesture.numberActiveTouches === 1 && Math.abs(gesture.dx) > 10 &&
        Math.abs(gesture.dx) > 2 * Math.abs(gesture.dy),
      onPanResponderRelease: (_, gesture) => {
        if (Math.abs(gesture.dx) < 16 || Math.abs(gesture.dx) < Math.abs(gesture.dy)) return;
        const next = index + Math.sign(gesture.dx);
        if (next >= 0 && next < count) {
          tap?.();
          select(next);
        }
      },
    }).panHandlers;
  }, [index, count, select, tap]);
}
