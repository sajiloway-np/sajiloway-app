import React, { useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { getLang } from '../i18n';

const clamp = (v, max) => Math.max(-max, Math.min(max, v));
const distance = ([a,b]) => b ? Math.hypot(a.pageX-b.pageX,a.pageY-b.pageY) : 0;
const reset = { scale: 1, x: 0, y: 0 };

export default function ZoomPhotos({ photos, index, setIndex, bottom }) {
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
    if (photos[index + delta]) { move(1); setIndex(index + delta); }
  }
  function start(touches, pinched = false) {
    const a = touches[0];
    if (!a) return;
    gesture.current = { ...last.current, startX: a.pageX, startY: a.pageY, dist: distance(touches), pinched };
  }
  function drag(touches) {
    const g = gesture.current, a = touches[0];
    if (!g || !a) return;
    const d = distance(touches);
    if (!!d !== !!g.dist) { setPull(0); return start(touches, true); }
    const dx = a.pageX - g.startX, dy = a.pageY - g.startY;
    if (!d && g.scale === 1) setPull(Math.max(0,dy));
    if (d) move(g.scale * d / g.dist, g.x, g.y);
    else if (g.scale > 1) move(g.scale, g.x + dx, g.y + dy);
  }
  function end(event) {
    const g = gesture.current;
    gesture.current = null; setPull(0);
    const a = event.nativeEvent.changedTouches?.[0] || event.nativeEvent;
    if (!g || g.pinched || g.dist) return;
    const dx = a.pageX - g.startX, dy = a.pageY - g.startY;
    if (g.scale === 1 && dy > 85 && dy > Math.abs(dx)*1.3) return setIndex(-1);
    if (g.scale === 1 && Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) slide(dx < 0 ? 1 : -1);
    else if (Math.abs(dx) + Math.abs(dy) < 10) {
      const now = Date.now();
      if (now - tapped.current < 310) { move(last.current.scale > 1 ? 1 : 2.5); tapped.current = 0; }
      else tapped.current = now;
    }
  }
  const touches = e => e.nativeEvent.touches?.length ? Array.from(e.nativeEvent.touches) : [e.nativeEvent];
  const control = (label, icon, onPress, side) => <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={[{ backgroundColor:'#272727', borderRadius:22, width:44, height:44, justifyContent:'center', alignItems:'center' },
      side && { position:'absolute', top:'50%', marginTop:-22, [side]:12 }]}>
    {side ? <View style={{width:11,height:11,borderColor:'#ffdd00',borderRightWidth:2,borderTopWidth:2,marginLeft:side==='left'?4:-4,transform:[{rotate:side==='left'?'-135deg':'45deg'}]}} /> :
      <><View style={{height:2,width:15,backgroundColor:'#ffdd00'}} />{icon==='plus' && <View style={{position:'absolute',width:2,height:15,backgroundColor:'#ffdd00'}} />}</>}
  </Pressable>;
  return <View style={{ flex: 1 }}>
    <View onLayout={e => { frame.current = e.nativeEvent.layout; }}
      style={[{ flex: 1, overflow: 'hidden' }, Platform.OS === 'web' && { touchAction: 'none', cursor: pos.scale > 1 ? 'grab' : 'zoom-in' }]}
      onStartShouldSetResponder={() => true} onResponderGrant={e => start(touches(e))}
      onResponderMove={e => drag(touches(e))} onResponderRelease={end}
      onResponderTerminate={() => { gesture.current = null; setPull(0); }}>
      <View testID="photo-zoom" pointerEvents="none" style={{ flex: 1, transform: [{ translateX: pos.x }, { translateY: pos.y + pull }, { scale: pos.scale }] }}>
        <Image source={{ uri: photos[index] }} style={{ flex: 1 }} contentFit="contain" />
      </View>
    </View>
    {index > 0 && control(ne ? 'अघिल्लो' : 'Previous photo', null, () => slide(-1), 'left')}
    {index < photos.length - 1 && control(ne ? 'अर्को' : 'Next photo', null, () => slide(1), 'right')}
    <View style={{ position:'absolute', bottom:bottom + 72, alignSelf:'center', flexDirection:'row', gap:12 }}>
      {control(ne ? 'सानो' : 'Zoom out', 'minus', () => move(pos.scale - 0.5))}
      {control(ne ? 'ठूलो' : 'Zoom in', 'plus', () => move(pos.scale + 0.5))}
    </View>
  </View>;
}
