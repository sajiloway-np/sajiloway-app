import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import Pressable from './Pressable';
import { Image } from 'expo-image';
import { getLang, t } from '../i18n';

const clamp = (v, max) => Math.max(-max, Math.min(max, v));
const distance = ([a,b]) => b ? Math.hypot(a.pageX-b.pageX,a.pageY-b.pageY) : 0;
const reset = { scale: 1, x: 0, y: 0 };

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
  const [page] = useState(() => new Animated.Value(index));
  const sliding = useRef(false);
  const [width, setWidth] = useState(0);
  useEffect(() => () => page.stopAnimation(), [page]);
  const [pull, setPull] = useState(0);
  const [pos, set] = useState(reset);
  const frame = useRef({ width: 0, height: 0 });
  const last = useRef(reset);
  const gesture = useRef(null);
  const tapped = useRef(0);
  const ne = getLang() === 'ne';
  function move(scale, x = 0, y = 0) {
    const { width, height } = frame.current;
    const z = Math.max(1, Math.min(5, scale));
    last.current = { scale: z, x: clamp(x, width * (z-1)/2), y: clamp(y, height * (z-1)/2) };
    set(last.current);
  }
  function slide(delta) {
    if (sliding.current) return;
    const next = photos[index + delta] ? index + delta : index;
    sliding.current = true;
    tapped.current = 0;
    move(1);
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
    gesture.current = { ...last.current, startX: a.pageX, startY: a.pageY, dist: distance(touches), pinched };
  }
  function drag(touches) {
    const g = gesture.current, a = touches[0];
    if (!g || !a) return;
    const d = distance(touches);
    if (!!d !== !!g.dist) { setPull(0); page.setValue(index); return start(touches, true); }
    const dx = a.pageX - g.startX, dy = a.pageY - g.startY;
    if (!d && g.scale === 1 && !g.pinched) {
      if (!g.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 6) g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (g.axis === 'x' && width) {
        const edge = (dx > 0 && index === 0) || (dx < 0 && index === photos.length - 1);
        page.setValue(index - clamp(dx / width, 1) * (edge ? 0.16 : 1));
      } else if (g.axis === 'y') setPull(Math.max(0,dy));
    }
    if (d) move(g.scale * d / g.dist, g.x, g.y);
    else if (g.scale > 1) move(g.scale, g.x + dx, g.y + dy);
  }
  function end(event) {
    const g = gesture.current;
    gesture.current = null; setPull(0);
    const a = event.nativeEvent.changedTouches?.[0] || event.nativeEvent;
    if (!g || g.pinched || g.dist) return;
    const dx = a.pageX - g.startX, dy = a.pageY - g.startY;
    if (g.axis === 'x') return slide(Math.abs(dx) > 42 ? (dx < 0 ? 1 : -1) : 0);
    if (g.scale === 1 && dy > 85 && dy > Math.abs(dx)*1.3) return setIndex(-1);
    if (g.scale === 1 && Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) slide(dx < 0 ? 1 : -1);
    else if (Math.abs(dx) + Math.abs(dy) < 10) {
      const now = Date.now();
      if (now - tapped.current < 310) { move(last.current.scale > 1 ? 1 : 2.5); tapped.current = 0; }
      else tapped.current = now;
    }
  }
  const touches = e => e.nativeEvent.touches?.length ? Array.from(e.nativeEvent.touches) : [e.nativeEvent];
  /** @type {import('react-native').ViewStyle} */
  const viewport = { flex: 1, overflow: 'hidden' };
  if (Platform.OS === 'web') {
    // RN Web supports CSS zoom cursors in addition to the native cursor values.
    /** @satisfies {Pick<React.CSSProperties, 'cursor' | 'touchAction'>} */
    const webZoom = { touchAction: 'none', cursor: pos.scale > 1 ? 'grab' : 'zoom-in' };
    Object.assign(viewport, webZoom);
  }
  return <View style={{ flex: 1 }} onAccessibilityEscape={() => setIndex(-1)}>
    <View onLayout={e => { frame.current = e.nativeEvent.layout; setWidth(frame.current.width); }}
      accessible accessibilityRole="image" accessibilityLabel={t('Photo %1$s of %2$s', index + 1, photos.length)}
      accessibilityValue={{ text: Math.round(pos.scale * 100) + '%' }}
      style={viewport}
      onStartShouldSetResponder={() => true} onResponderGrant={e => start(touches(e))}
      onResponderMove={e => drag(touches(e))} onResponderRelease={end}
      onResponderTerminate={() => { gesture.current = null; setPull(0); if (!sliding.current) page.setValue(index); }}>
      {[-1, 0, 1].map(delta => {
        const i = index + delta;
        if (!photos[i] || (!width && delta !== 0)) return null;
        const translateX = page.interpolate({
          inputRange: [i - 1, i, i + 1], outputRange: [width, 0, -width], extrapolate: 'clamp',
        });
        return <Animated.View key={i} pointerEvents="none" testID={delta === 0 ? 'photo-slide' : undefined}
          style={{ position:'absolute', top:0, bottom:0, left:0, right:0, overflow:'hidden', transform:[{translateX}] }}>
          <View testID={delta === 0 ? 'photo-zoom' : undefined} style={{ flex:1,
            transform: delta === 0 ? [{translateX:pos.x},{translateY:pos.y + pull},{scale:pos.scale}] : undefined }}>
            <Image source={{uri:photos[i]}} style={{flex:1}} contentFit="contain" />
          </View>
        </Animated.View>;
      })}
    </View>
    {index > 0 && <PhotoButton label={ne ? 'अघिल्लो' : 'Previous photo'} onPress={() => slide(-1)} side="left" />}
    {index < photos.length - 1 && <PhotoButton label={ne ? 'अर्को' : 'Next photo'} onPress={() => slide(1)} side="right" />}
    <View style={{ position:'absolute', bottom:bottom + 72, alignSelf:'center', flexDirection:'row', gap:12 }}>
      <PhotoButton label={ne ? 'सानो' : 'Zoom out'} icon="minus" disabled={pos.scale <= 1} onPress={() => move(pos.scale - 0.5)} />
      <PhotoButton label={ne ? 'ठूलो' : 'Zoom in'} icon="plus" disabled={pos.scale >= 5} onPress={() => move(pos.scale + 0.5)} />
    </View>
  </View>;
}
