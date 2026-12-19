// Use the same distance/flick rule for web and native drags. A desktop
// window can be much wider than the distance the user can comfortably drag.
export function shouldGoBack(distance, velocity, width) {
  return distance >= Math.min(88, width * 0.21) || (distance >= 32 && velocity >= 0.38);
}

// Page navigation on iOS starts on the screen edge. Once a touch turns
// vertical, the scroll view owns it until release, even if it later drifts.
export function iosEdgeGesture(width, back, move = null, restore = () => {}, horizontalTouch = { current: false }) {
  let eligible = false;
  let offset = 0;
  return {
    onStartShouldSetPanResponderCapture: (e, g) => {
      const x = e.nativeEvent.pageX;
      horizontalTouch.current = false;
      eligible = g.numberActiveTouches === 1 && x >= 0 && x <= 28;
      return false;
    },
    onMoveShouldSetPanResponderCapture: (_, g) => {
      if (!eligible || Math.max(Math.abs(g.dx), Math.abs(g.dy)) < 8) return false;
      eligible = !horizontalTouch.current && g.numberActiveTouches === 1 && g.dx > Math.abs(g.dy) * 1.2;
      offset = g.dx; // PanResponder resets dx when it grants the gesture.
      return eligible;
    },
    onPanResponderGrant: () => move?.(offset),
    onPanResponderStart: (_, g) => {
      if (g.numberActiveTouches > 1) {
        eligible = false;
        restore();
      }
    },
    onPanResponderMove: (_, g) => {
      if (eligible) move?.(Math.max(0, offset + g.dx));
    },
    onPanResponderRelease: (_, g) => {
      const dx = offset + g.dx;
      if (eligible && dx > Math.abs(g.dy) && shouldGoBack(dx, g.vx, width)) back();
      else restore();
    },
    onPanResponderTerminate: restore,
  };
}

function canStart(page, event) {
  const target = event.target;
  if (target.closest?.('input, textarea, select, [contenteditable=true], [role=slider], [role=dialog], [data-testid="ad-map"], .sw-overlay')) return false;
  // Give carousels and horizontal pickers their own gestures away from the edge.
  if (event.clientX > 28) {
    for (let node = target; node && node !== page; node = node.parentElement) {
      if (node.scrollWidth > node.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(node).overflowX)) return false;
    }
  }
  return true;
}

// Only the front page subscribes. Keep trackpad inertia from closing the
// page underneath it after navigation.
let ignoreWheelUntil = 0;

export function bindSwipeBack(page, slide, restore, close) {
  let drag = null;
  let wheel = 0;
  let wheelTimer;
  let closing = false;
  let suppressClick = false;
  const listeners = [];
  function listen(node, type, fn, passive = false) {
    node.addEventListener(type, fn, { capture: true, passive });
    listeners.push(() => node.removeEventListener(type, fn, true));
  }

  function finish() {
    closing = true;
    close();
  }
  function cancel() {
    const moved = drag?.active || wheel;
    drag = null;
    wheel = 0;
    clearTimeout(wheelTimer);
    if (moved && !closing) restore();
  }
  function begin(e, point, id) {
    if (closing) return;
    suppressClick = false;
    if (drag || wheel) cancel();
    if (!canStart(page, point)) return;
    drag = { id, x: point.clientX, y: point.clientY, time: e.timeStamp, active: false };
  }
  function move(e, point) {
    const dx = point.clientX - drag.x;
    const dy = Math.abs(point.clientY - drag.y);
    if (!drag.active) {
      if (Math.max(Math.abs(dx), dy) < 8) return;
      if (dx <= 0 || dy > dx) return cancel();
      drag.active = true;
      suppressClick = true;
      if (e.pointerId != null && page.hasPointerCapture && !page.hasPointerCapture(e.pointerId)) {
        page.setPointerCapture(e.pointerId);
      }
    }
    if (e.cancelable) e.preventDefault();
    slide(Math.max(0, dx));
  }
  function release(e, point) {
    if (!drag) return;
    const dx = point.clientX - drag.x;
    const dy = Math.abs(point.clientY - drag.y);
    const speed = dx / Math.max(1, e.timeStamp - drag.time);
    const active = drag.active || (dx >= 32 && dx > dy);
    drag = null;
    if (!active) return;
    suppressClick = true;
    if (e.cancelable) e.preventDefault();
    if (dx > dy && shouldGoBack(dx, speed, page.clientWidth)) finish();
    else restore();
  }

  // Touch listeners allow an intentional horizontal drag to cancel browser
  // panning. Copy the coordinates because Safari can reuse Touch objects.
  listen(page, 'touchstart', e => {
    if (e.touches.length !== 1) return cancel();
    begin(e, e.touches[0], 'touch');
  }, true);
  listen(page, 'touchmove', e => {
    if (drag?.id !== 'touch') return;
    if (e.touches.length !== 1) return cancel();
    move(e, e.touches[0]);
  });
  listen(page, 'touchend', e => {
    if (drag?.id === 'touch') release(e, e.changedTouches[0]);
  });
  listen(page, 'touchcancel', cancel);

  // A laptop drag, pen, or touchscreen that emits only pointer events.
  listen(page, 'pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    begin(e, e, e.pointerId);
  });
  listen(window, 'pointermove', e => {
    if (drag?.id === e.pointerId) move(e, e);
  });
  listen(window, 'pointerup', e => {
    if (drag?.id === e.pointerId) release(e, e);
  });
  listen(window, 'pointercancel', e => {
    if (drag?.id === e.pointerId) cancel();
  });
  // Mouse down also moves focus away from the last button or input. Its
  // blur bubbles through the capture phase and must not cancel this drag.
  listen(window, 'blur', e => { if (e.target === window) cancel(); });
  listen(page, 'dragstart', e => { if (drag) e.preventDefault(); });
  listen(page, 'selectstart', e => { if (drag && drag.id !== 'touch') e.preventDefault(); });
  listen(page, 'click', e => {
    if (!suppressClick || !e.detail) return;
    suppressClick = false;
    e.preventDefault();
    e.stopPropagation();
  });

  listen(page, 'wheel', e => {
    if (closing || drag || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.5) return;
    const now = Date.now();
    if (now < ignoreWheelUntil) {
      ignoreWheelUntil = now + 180;
      return;
    }
    if (!wheel && (e.deltaX >= 0 || !canStart(page, e))) return;
    if (e.cancelable) e.preventDefault();
    wheel = Math.max(0, wheel - e.deltaX * (e.deltaMode === 1 ? 16 : 1));
    slide(wheel);
    clearTimeout(wheelTimer);
    if (shouldGoBack(wheel, 0, page.clientWidth)) {
      ignoreWheelUntil = now + 360;
      finish();
    } else {
      wheelTimer = setTimeout(cancel, 160);
    }
  });
  return () => {
    listeners.forEach(remove => remove());
    cancel();
  };
}
