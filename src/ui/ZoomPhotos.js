import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import Pressable from './Pressable';
import { Image } from 'expo-image';
import { getLang, t } from '../i18n';

const clamp = (v, max) => Math.max(-max, Math.min(max, v));
const zoomLimit = value => Math.max(1, Math.min(5, value));
const reset = { scale: 1, x: 0, y: 0 };
const driver = { useNativeDriver: Platform.OS !== 'web' };

// Always read both fingers in the same (untransformed) coordinate space.
function point([a, b]) {
  return b ? {
    x: (a.pageX + b.pageX) / 2, y: (a.pageY + b.pageY) / 2,
    distance: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY),
  } : { x: a.pageX, y: a.pageY, distance: 0 };
}

function PhotoButton({ label, icon = undefined, onPress, side = undefined, disabled = false }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    disabled={disabled} accessibilityState={{ disabled }}
    style={[{ backgroundColor:'#272727', borderRadius:22, width:44, height:44, justifyContent:'center', alignItems:'center' },
      disabled && { opacity: 0.55 },
      side && { position:'absolute', top:'50%', marginTop:-22, [side]:12 }]}>
    {side ? <View style={{width:11,height:11,borderColor:'#ffdd00',borderRightWidth:2,borderTopWidth:2,marginLeft:side==='left'?4:-4,transform:[{rotate:side==='left'?'-135deg':'45deg'}]}} /> :
      <><View style={{height:2,width:15,backgroundColor:'#ffdd00'}} />{icon==='plus' && <View style={{position:'absolute',width:2,height:15,backgroundColor:'#ffdd00'}} />}</>}
  </Pressable>;
}

export default function ZoomPhotos({ photos, index, setIndex, bottom }) {
  const [page] = useState(() => new Animated.Value(index, driver));
  const sliding = useRef(false);
  const [width, setWidth] = useState(0);
  useEffect(() => () => page.stopAnimation(), [page]);
  // Only commit the control state when a gesture ends. Moving a finger should
  // transform the active photo without rendering the whole gallery again.
  const [motion] = useState(() => ({
    x: new Animated.Value(0, driver), y: new Animated.Value(0, driver), scale: new Animated.Value(1, driver),
  }));
  const [scale, setScale] = useState(1);
  const ratios = useRef(new Map());
  const frame = useRef({ width: 0, height: 0 });
  const last = useRef(reset);
  const gesture = useRef(null);
  const tapped = useRef(0);
  const ne = getLang() === 'ne';
  function move(scale, x = 0, y = 0) {
    const { width, height } = frame.current;
    // contentFit="contain" can leave empty bands on either axis.
    const ratio = ratios.current.get(photos[index]);
    const w = ratio ? Math.min(width, height * ratio) : width;
    const h = ratio ? Math.min(height, width / ratio) : height;
    const tx = clamp(x, Math.max(0, (w * scale - width) / 2));
    const ty = clamp(y, Math.max(0, (h * scale - height) / 2));
    last.current = { scale, x: tx, y: ty };
    motion.x.setValue(tx);
    motion.y.setValue(ty);
    motion.scale.setValue(scale);
  }
  function zoom(base, target, focusX = 0, focusY = 0, dx = 0, dy = 0) {
    const z = zoomLimit(target);
    // The image pixel under the initial midpoint follows the moving midpoint.
    move(z, focusX + dx + (base.x - focusX) * z / base.scale,
      focusY + dy + (base.y - focusY) * z / base.scale);
  }
  function zoomButton(step) {
    if (sliding.current || gesture.current) return;
    tapped.current = 0;
    zoom(last.current, last.current.scale + step);
    setScale(last.current.scale);
  }
  function slide(delta) {
    if (sliding.current || gesture.current) return;
    const next = photos[index + delta] ? index + delta : index;
    sliding.current = true;
    tapped.current = 0;
    move(1);
    setScale(1);
    Animated.timing(page, {
      toValue: next, duration: next === index ? 145 : 225,
      easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    }).start(({finished}) => {
      sliding.current = false;
      if (finished && next !== index) setIndex(next);
    });
  }
  function start(touches, pinched = false) {
    const a = touches[0];
    if (!a || sliding.current) return;
    const previous = gesture.current;
    const p = point(touches);
    if (pinched || touches.length > 1) {
      tapped.current = 0;
      if (previous?.axis === 'x') page.setValue(index);
      motion.y.setValue(last.current.y);
    }
    gesture.current = {
      ...last.current, startX: p.x, startY: p.y, distance: p.distance,
      centerX: previous?.centerX ?? (frame.current.width / 2 + a.pageX - (a.locationX ?? a.pageX)),
      centerY: previous?.centerY ?? (frame.current.height / 2 + a.pageY - (a.locationY ?? a.pageY)),
      count: touches.length, pinched: pinched || touches.length > 1,
    };
  }
  function changeFingers({ nativeEvent: { touches } }) {
    // Rebase at touch-down/lift, before the next move. The remaining finger
    // can pan, but cannot accidentally dismiss or switch the current photo.
    if (touches?.length && touches.length !== gesture.current?.count) start(touches, true);
  }
  function drag(touches) {
    const g = gesture.current, a = touches[0];
    if (!g || !a) return;
    if (touches.length !== g.count) return start(touches, true);
    if (g.count > 2) return;
    const p = point(touches);
    const dx = p.x - g.startX, dy = p.y - g.startY;
    if (g.count === 2) {
      if (g.distance < 2) return start(touches, true);
      const target = g.scale * p.distance / g.distance;
      zoom(g, target, g.startX - g.centerX, g.startY - g.centerY, dx, dy);
      // Reverse immediately even after spreading beyond a zoom limit.
      if (target > 5 || target < 1) start(touches, true);
    } else if (g.scale > 1) move(g.scale, g.x + dx, g.y + dy);
    else if (!g.pinched) {
      if (!g.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 6) g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (g.axis === 'x' && frame.current.width) {
        const edge = (dx > 0 && index === 0) || (dx < 0 && index === photos.length - 1);
        page.setValue(index - clamp(dx / frame.current.width, 1) * (edge ? 0.16 : 1));
      } else if (g.axis === 'y') motion.y.setValue(Math.max(0,dy));
    }
  }
  function end(event) {
    const g = gesture.current;
    gesture.current = null;
    motion.y.setValue(last.current.y);
    setScale(last.current.scale);
    const a = event.nativeEvent.changedTouches?.[0] || event.nativeEvent;
    if (!g || g.pinched) return;
    const dx = a.pageX - g.startX, dy = a.pageY - g.startY;
    if (g.axis === 'x') return slide(Math.abs(dx) > 42 ? (dx < 0 ? 1 : -1) : 0);
    if (g.scale === 1 && dy > 85 && dy > Math.abs(dx)*1.3) return setIndex(-1);
    if (g.scale === 1 && Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) slide(dx < 0 ? 1 : -1);
    else if (Math.abs(dx) + Math.abs(dy) < 10) {
      const now = event.nativeEvent.timestamp ?? event.timeStamp;
      if (tapped.current && now - tapped.current < 310) {
        zoom(g, g.scale > 1 ? 1 : 2.5, g.startX - g.centerX, g.startY - g.centerY);
        setScale(last.current.scale);
        tapped.current = 0;
      } else tapped.current = now;
    } else tapped.current = 0;
  }
  function cancel() {
    gesture.current = null;
    tapped.current = 0;
    motion.y.setValue(last.current.y);
    setScale(last.current.scale);
    if (!sliding.current) page.setValue(index);
  }
  function constrain() {
    const { scale, x, y } = last.current;
    if (scale > 1) move(scale, x, y);
  }
  const touches = e => e.nativeEvent.touches?.length ? Array.from(e.nativeEvent.touches) : [e.nativeEvent];
  /** @type {import('react-native').ViewStyle} */
  const viewport = { flex: 1, overflow: 'hidden' };
  if (Platform.OS === 'web') {
    // RN Web supports CSS zoom cursors in addition to the native cursor values.
    /** @satisfies {Pick<React.CSSProperties, 'cursor' | 'touchAction'>} */
    const webZoom = { touchAction: 'none', cursor: scale > 1 ? 'grab' : 'zoom-in' };
    Object.assign(viewport, webZoom);
  }
  return <View style={{ flex: 1 }} onAccessibilityEscape={() => setIndex(-1)}>
    <View onLayout={e => { frame.current = e.nativeEvent.layout; setWidth(frame.current.width); constrain(); }}
      accessible accessibilityRole="image" accessibilityLabel={t('Photo %1$s of %2$s', index + 1, photos.length)}
      accessibilityValue={{ text: Math.round(scale * 100) + '%' }}
      style={viewport}
      onStartShouldSetResponder={() => true} onResponderGrant={e => start(touches(e))}
      onResponderStart={changeFingers} onResponderEnd={changeFingers}
      onResponderMove={e => drag(touches(e))} onResponderRelease={end}
      onResponderTerminationRequest={() => false} onResponderTerminate={cancel}>
      {[-1, 0, 1].map(delta => {
        const i = index + delta;
        if (!photos[i] || (!width && delta !== 0)) return null;
        const translateX = page.interpolate({
          inputRange: [i - 1, i, i + 1], outputRange: [width, 0, -width], extrapolate: 'clamp',
        });
        return <Animated.View key={i} pointerEvents="none" testID={delta === 0 ? 'photo-slide' : undefined}
          style={{ position:'absolute', top:0, bottom:0, left:0, right:0, overflow:'hidden', transform:[{translateX}] }}>
          <Animated.View testID={delta === 0 ? 'photo-zoom' : undefined} style={{ flex:1,
            transform: delta === 0 ? [{translateX:motion.x},{translateY:motion.y},{scale:motion.scale}] : undefined }}>
            <Image source={{uri:photos[i]}} style={{flex:1}} contentFit="contain" onLoad={({ source }) => {
              if (!(source?.width > 0 && source.height > 0)) return;
              ratios.current.set(photos[i], source.width / source.height);
              if (delta === 0) constrain();
            }} />
          </Animated.View>
        </Animated.View>;
      })}
    </View>
    {index > 0 && <PhotoButton label={ne ? 'अघिल्लो' : 'Previous photo'} onPress={() => slide(-1)} side="left" />}
    {index < photos.length - 1 && <PhotoButton label={ne ? 'अर्को' : 'Next photo'} onPress={() => slide(1)} side="right" />}
    <View style={{ position:'absolute', bottom:bottom + 72, alignSelf:'center', flexDirection:'row', gap:12 }}>
      <PhotoButton label={ne ? 'सानो' : 'Zoom out'} icon="minus" disabled={scale <= 1} onPress={() => zoomButton(-0.5)} />
      <PhotoButton label={ne ? 'ठूलो' : 'Zoom in'} icon="plus" disabled={scale >= 5} onPress={() => zoomButton(0.5)} />
    </View>
  </View>;
}
