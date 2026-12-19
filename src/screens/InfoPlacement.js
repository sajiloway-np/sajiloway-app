import React, { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { T } from '../ui';
import { base64 } from '../ui/Icon';

const yellow = '#ffdd00';
const shapes = new Set('svg rect g circle path line polygon polyline ellipse text tspan'.split(' '));
const properties = new Set(('viewbox width height d fill stroke stroke-width stroke-linecap stroke-linejoin rx ry r x y x1 x2 y1 y2 ' +
  'cx cy opacity fill-opacity transform points font-size font-weight text-anchor').split(' '));
const highlighted = attrs => attrs.fill === yellow || attrs.stroke === yellow;

// Only draw the page builder's static shapes. Never pass event attributes,
// links or external resources from a page to the platform image decoder.
function markup(node, color, dim) {
  if (typeof node === 'string') return node.replace(/[<>&]/g, '');
  const [tag, attrs, children] = node;
  if (!shapes.has(tag)) return '';
  let out = tag === 'svg' ? '<svg xmlns="http://www.w3.org/2000/svg"' : '<' + tag;
  for (const [key, value] of Object.entries(attrs)) {
    const v = value === 'currentColor' ? color : value;
    if (!properties.has(key) || /[<>"&]|url\s*\(/i.test(v)) continue;
    if (dim && highlighted(attrs) && key === 'opacity') continue;
    out += ' ' + (key === 'viewbox' ? 'viewBox' : key) + '="' + v + '"';
  }
  if (dim && highlighted(attrs)) out += ' opacity=".45"';
  return out + '>' + children.map(child => markup(child, color, dim)).join('') + '</' + tag + '>';
}

// Expo Image's Android data URI loader expects base64, including for SVG.
export function svgUri(node, color = '#141414', dim = false) {
  return 'data:image/svg+xml;base64,' + base64(markup(node, color, dim));
}

// The native transform scales about the image centre, unlike the web
// layout's top-left origin. Translate the highlighted rectangle to centre.
function placement(svg, width, height) {
  const box = String(svg[1].viewbox || '').trim().split(/[ ,]+/).map(Number);
  const [x, y, w, h] = box.length === 4 && box.every(Number.isFinite) && box[2] > 0 && box[3] > 0
    ? box : [0, 0, 240, 150];
  const k = width / w;
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const [tag, a] of svg[2]) {
    if (tag !== 'rect' || !highlighted(a)) continue;
    left = Math.min(left, +a.x);
    right = Math.max(right, +a.x + +a.width);
    top = Math.min(top, +a.y);
    bottom = Math.max(bottom, +a.y + +a.height);
  }
  if (!(right > left && bottom > top)) [left, top, right, bottom] = [x, y, x + w, y + h];
  const bw = (right - left) * k, bh = (bottom - top) * k;
  const fit = Math.min(1, height / (h * k)) * 0.92;
  const zoom = Math.max(fit * 1.15, Math.min(width * 0.6 / bw, height * 0.55 / bh, 3.4));
  const dx = (w / 2 + x - (left + right) / 2) * k * zoom;
  const dy = (h / 2 + y - (top + bottom) / 2) * k * zoom;
  const below = height / 2 + bh * zoom / 2 + 12;
  const labelY = below + 34 <= height - 6 ? below : Math.max(6, height - below - 34);
  return { fit, zoom, dx, dy, labelY, imageHeight: h * k };
}

const ease = Easing.bezier(0.65, 0, 0.35, 1);
function timeline(t) {
  if (t > 0.2 && t < 0.48) return 0.2 + 0.28 * ease((t - 0.2) / 0.28);
  if (t > 0.84) return 0.84 + 0.16 * ease((t - 0.84) / 0.16);
  return t;
}

export default function InfoPlacement({ svg, label }) {
  const screen = useWindowDimensions();
  const height = screen.width <= 560 ? Math.min(screen.height * 0.44, 300) : Math.min(screen.height * 0.52, 420);
  const [width, setWidth] = useState(0);
  const [phase] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));
  const sources = useMemo(() => svg && [{ uri: svgUri(svg, undefined, true) }, { uri: svgUri(svg) }], [svg]);

  useEffect(() => {
    if (!svg || !width) return;
    const loop = (value, duration, easing) => Animated.loop(Animated.timing(value, {
      toValue: 1, duration, easing, useNativeDriver: true, isInteraction: false,
    }));
    const motion = loop(phase, 7600, timeline);
    const glow = loop(pulse, 1400, Easing.linear);
    let active = true, preference;
    function update(reduce) {
      if (!active || preference === reduce) return;
      preference = reduce;
      motion.stop();
      glow.stop();
      phase.setValue(reduce ? 0.64 : 0);
      pulse.setValue(0);
      if (!reduce) {
        motion.reset();
        glow.reset();
        motion.start();
        glow.start();
      }
    }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    AccessibilityInfo.isReduceMotionEnabled().then(
      initial => { if (preference === undefined) update(initial); },
      () => { if (preference === undefined) update(true); },
    );
    return () => {
      active = false;
      sub.remove();
      motion.stop();
      glow.stop();
    };
  }, [svg, width, height, phase, pulse]);

  if (!sources) return null;
  const { fit, zoom, dx, dy, labelY, imageHeight } = placement(svg, width || 1, height);
  const move = (from, to) => phase.interpolate({ inputRange: [0, 0.2, 0.48, 0.84, 1], outputRange: [from, from, to, to, from] });
  const shown = phase.interpolate({ inputRange: [0, 0.46, 0.54, 0.8, 0.86, 1], outputRange: [0, 0, 1, 1, 0, 0] });
  const glow = pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 1] });
  return (
    <View style={[styles.screen, { height }]} onLayout={e => setWidth(e.nativeEvent.layout.width)} accessible accessibilityLabel={label}>
      <Animated.View style={{ width, height: imageHeight, transform: [
        { translateX: move(0, dx) }, { translateY: move(0, dy) }, { scale: move(fit, zoom) },
      ] }}>
        <Image source={sources[0]} style={StyleSheet.absoluteFill} contentFit="contain" />
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: glow }]}>
          <Image source={sources[1]} style={StyleSheet.absoluteFill} contentFit="contain" />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.label, { top: labelY, opacity: shown, transform: [
        { translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
      ] }]}>
        <Animated.View style={[styles.dot, { opacity: glow }]} />
        <T size={12.5} color="#fff" w="b" center lines={1} style={{ flexShrink: 1 }}>{label}</T>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#f6f6f4', borderRadius: 14, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  label: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '96%', borderRadius: 999,
    paddingVertical: 8, paddingHorizontal: 14, backgroundColor: '#0a0a0a', elevation: 5, shadowColor: '#000',
    shadowOpacity: 0.25, shadowRadius: 13, shadowOffset: { width: 0, height: 10 } },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: yellow },
});
