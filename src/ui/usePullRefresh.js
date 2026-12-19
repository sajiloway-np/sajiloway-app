// Pull the page, never a nested list or form control. Native uses the platform
// control. On web a non-passive touch listener must own the downward drag.
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, RefreshControl, View } from 'react-native';
import { C, shadow } from '../theme';
import { t } from '../i18n';
import { toast } from './index';

const WEB = Platform.OS === 'web';
const THRESHOLD = 68;
const HOLD = 52;

// Move the content inside the scroll viewport. This keeps the glass header,
// menu and scroll position fixed, and does not compete with swipe-back.
function pullMotion(root) {
  const body = root.firstElementChild || root;
  const before = body.style.translate;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let y = 0, frame = null, disposed = false;
  const paint = value => {
    y = value;
    body.style.translate = y ? '0 ' + y.toFixed(2) + 'px' : before;
  };
  const stop = () => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  };
  return {
    follow(distance) {
      stop();
      // Dampen longer drags, without stopping when the threshold is crossed.
      paint(128 * (1 - Math.exp(-Math.max(distance, 0) / 128)));
    },
    settle(target) {
      if (disposed) return;
      stop();
      if (reduceMotion || Math.abs(y - target) < 0.5) return paint(target);
      const start = performance.now(), from = y;
      const tick = now => {
        const time = Math.max(0, (now - start) / (target ? 145 : 230));
        if (time >= 1) { frame = null; paint(target); return; }
        paint(target + (from - target) * (1 - time) ** 3);
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    },
    dispose() {
      disposed = true;
      stop();
      paint(0);
    },
  };
}

function mayPull(root, target) {
  if (root.scrollTop > 1 || !root.contains(target)) return false;
  const control = target.closest?.('input, textarea, select, [contenteditable=true], [role=slider], [role=switch], [role=dialog], .sw-overlay');
  if (control && root.contains(control)) return false;
  // Pictures and sliders still allow a vertical pull. Scrollable inner panes
  // such as lists of options keep their own vertical gestures.
  for (let el = target; el && el !== root; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return false;
  }
  return true;
}

function bind(root, progress, refresh, busy) {
  const motion = pullMotion(root);
  let drag = null;
  let suppress = false;
  const before = root.style.overscrollBehaviorY;
  root.style.overscrollBehaviorY = 'contain';
  const off = [];
  function listen(node, name, fn, passive = false) {
    node.addEventListener(name, fn, { capture: true, passive });
    off.push(() => node.removeEventListener(name, fn, true));
  }
  function cancel() {
    if (drag?.active) { progress(0); motion.settle(0); }
    drag = null;
  }
  function start(e, point, id) {
    suppress = false;
    cancel();
    if (busy.current || !mayPull(root, e.target)) return;
    drag = { x: point.clientX, y: point.clientY, id, active: false };
  }
  function move(e, point) {
    const dy = point.clientY - drag.y;
    const dx = Math.abs(point.clientX - drag.x);
    if (!drag.active) {
      if (Math.max(dx, Math.abs(dy)) < 8) return;
      if (dy <= dx * 1.3 || root.scrollTop > 1 || e.defaultPrevented) return cancel();
      drag.active = suppress = true;
      if (e.pointerId != null && root.setPointerCapture) root.setPointerCapture(e.pointerId);
    }
    if (e.cancelable) e.preventDefault();
    motion.follow(dy);
    progress(Math.min(1, Math.max(0, dy / THRESHOLD)));
  }
  function end(e, point) {
    const dy = point.clientY - drag.y;
    const ready = drag.active && dy >= THRESHOLD && dy > Math.abs(point.clientX - drag.x) && root.scrollTop <= 1;
    if (drag.active && e.cancelable) e.preventDefault();
    if (!ready) return cancel();
    drag = null;
    progress(0);
    motion.settle(HOLD);
    refresh().finally(() => motion.settle(0));
  }
  listen(root, 'touchstart', e => {
    if (e.touches.length === 1) start(e, e.touches[0], 'touch');
    else cancel();
  }, true);
  listen(root, 'touchmove', e => {
    if (drag?.id !== 'touch') return;
    if (e.touches.length === 1) move(e, e.touches[0]);
    else cancel();
  });
  listen(root, 'touchend', e => {
    if (drag?.id === 'touch') end(e, e.changedTouches[0]);
  });
  listen(root, 'touchcancel', cancel, true);
  listen(root, 'pointerdown', e => {
    if (e.pointerType === 'touch' || !e.isPrimary || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    start(e, e, e.pointerId);
  }, true);
  listen(window, 'pointermove', e => { if (drag?.id === e.pointerId) move(e, e); });
  listen(window, 'pointerup', e => { if (drag?.id === e.pointerId) end(e, e); });
  listen(window, 'pointercancel', e => { if (drag?.id === e.pointerId) cancel(); }, true);
  listen(window, 'blur', e => { if (e.target === window) cancel(); }, true);
  listen(root, 'dragstart', e => { if (drag) e.preventDefault(); });
  listen(root, 'selectstart', e => { if (drag && drag.id !== 'touch') e.preventDefault(); });
  listen(root, 'click', e => {
    if (!suppress || !e.detail) return;
    suppress = false;
    e.preventDefault();
    e.stopPropagation();
  });
  return () => {
    off.forEach(remove => remove());
    root.style.overscrollBehaviorY = before;
    cancel();
    motion.dispose();
  };
}

// Spread props on the outer vertical scroller and place indicator beside it.
// The scroller keeps its own ref, layout, onScroll and testID.
export function usePullRefresh(onRefresh, top = 64, enabled = true) {
  const id = 'sw-pull-' + useId();
  const [refreshing, setRefreshing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [amount] = useState(() => new Animated.Value(0));
  const busy = useRef(false);
  const mounted = useRef(false);
  const callback = useRef(onRefresh);
  const binding = useRef(null);
  const active = enabled && typeof onRefresh === 'function';
  const refresh = useCallback(async () => {
    if (busy.current || !callback.current || !mounted.current) return;
    busy.current = true;
    setRefreshing(true);
    try {
      await callback.current();
    } catch (error) {
      if (mounted.current) toast(error?.message || t('Something went wrong. Please try again.'));
    } finally {
      busy.current = false;
      if (mounted.current) setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      binding.current?.remove();
      binding.current = null;
    };
  }, []);
  // A page can swap its loader for a list or replace its list on layout change.
  // Bind only when the underlying element changes, even with inline callbacks.
  useEffect(() => {
    callback.current = active ? onRefresh : null;
    if (!WEB || typeof document === 'undefined') return;
    const node = active ? document.getElementById(id) : null;
    if (binding.current?.node === node) return;
    binding.current?.remove();
    const progress = value => {
      if (!mounted.current) return;
      amount.setValue(value);
      setDragging(value > 0);
    };
    binding.current = node ? { node, remove: bind(node, progress, refresh, busy) } : null;
  });

  const props = !active ? {} : WEB ? { nativeID: id } : {
    alwaysBounceVertical: true,
    refreshControl: <RefreshControl refreshing={refreshing} onRefresh={refresh}
      tintColor={C.k} colors={[C.yInk]} progressBackgroundColor={C.y} progressViewOffset={top} />,
  };
  const indicator = WEB && active && (dragging || refreshing) ? (
    <Animated.View pointerEvents="none" testID="pull-refresh" accessibilityRole="progressbar" accessibilityLabel={t('Refresh')}
      style={[shadow(), { position: 'absolute', zIndex: 30, top: top + (HOLD - 36) / 2, alignSelf: 'center', width: 36, height: 36, borderRadius: 18,
        alignItems: 'center', justifyContent: 'center', backgroundColor: C.y,
        transform: refreshing ? [] : [
          { translateY: amount.interpolate({ inputRange: [0, 1], outputRange: [-18, 0] }) },
          { scale: amount.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) },
        ] }]}>
      {refreshing ? <ActivityIndicator color={C.yInk} size="small" /> : (
        <Animated.View style={{ alignItems: 'center', transform: [{ rotate: amount.interpolate({
          inputRange: [0, 0.75, 1], outputRange: ['0deg', '0deg', '180deg'],
        }) }] }}>
          <View style={{ height: 14, width: 2, backgroundColor: C.yInk }} />
          <View style={{ marginTop: -10, width: 10, height: 10, borderColor: C.yInk, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '45deg' }] }} />
        </Animated.View>
      )}
    </Animated.View>
  ) : null;
  return { props, indicator, refreshing, refresh };
}
