import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadModule } from './render-module.mjs';

// Drive the real responder handlers, replacing only React Native's host views
// and Animated.Value transport. The viewport has a nonzero origin.
function viewer(os, image = { width: 400, height: 800 }) {
  const selections = [];
  const buttons = {};
  let surface, transform, slide;
  function host(props) {
    if (props.onResponderMove) surface = props;
    if (props.testID === 'photo-zoom') transform = props.style.transform;
    if (props.testID === 'photo-slide') slide = props.style.transform[0].translateX;
    if (props.accessibilityRole === 'button') buttons[props.accessibilityLabel] = props.onPress;
    if (props.onLoad) props.onLoad({ source: image });
    return props.children;
  }
  class Value {
    constructor(value) { this.value = value; }
    setValue(value) { this.value = value; }
    interpolate() { return this; }
  }
  const { default: ZoomPhotos } = loadModule('src/ui/ZoomPhotos.js', {
    react: React,
    'react-native': {
      Platform: { OS: os }, View: host, Easing: { out: x => x },
      Animated: { View: host, Value, timing: (v, { toValue }) => ({
        start(done) { v.setValue(toValue); done({ finished: true }); },
      }) },
    },
    './Pressable': host, 'expo-image': { Image: host },
    '../i18n': { t: key => key, getLang: () => 'en' },
  });
  renderToStaticMarkup(h(ZoomPhotos, {
    photos: ['one', 'two'], index: 0, bottom: 0, setIndex: index => selections.push(index),
  }));
  const layout = (width, height) => surface.onLayout({ nativeEvent: { layout: { width, height } } });
  layout(400, 800);
  const touch = ([x, y]) => ({ pageX: x + 16, pageY: y + 52, locationX: x, locationY: y });
  const send = (name, ...points) => surface[name]({ nativeEvent: { touches: points.map(touch) } });
  return {
    layout, buttons, selections,
    position: () => transform.map(t => Object.values(t)[0].value),
    page: () => slide.value,
    start(...points) { send('onResponderGrant', ...points); send('onResponderStart', ...points); },
    add: (...points) => send('onResponderStart', ...points),
    move: (...points) => send('onResponderMove', ...points),
    lift: (...points) => send('onResponderEnd', ...points),
    cancel: () => send('onResponderTerminate'),
    end(p, timestamp = 1000) {
      send('onResponderEnd');
      surface.onResponderRelease({ nativeEvent: { changedTouches: [touch(p)], touches: [], timestamp } });
    },
  };
}

for (const os of ['ios', 'android', 'web']) {
  test(os + ' photo follows a moving pinch and then the remaining single finger', () => {
    const v = viewer(os);
    v.start([60, 320]);
    v.add([60, 320], [140, 320]);
    // Focal point (100,320) -> (110,340), 2x, inverted pointer order.
    v.move([190, 340], [30, 340]);
    assert.deepEqual(v.position(), [110, 100, 2]);
    v.lift([190, 340]);
    v.move([140, 470]);
    assert.deepEqual(v.position(), [60, 230, 2]);
    v.end([140, 470]);
    v.buttons['Zoom in']();
    assert.deepEqual(v.position(), [75, 287.5, 2.5]);
    v.buttons['Zoom out']();
    assert.deepEqual(v.position(), [60, 230, 2]);
    assert.deepEqual(v.selections, []);
  });

  test(os + ' pinch takes over from a partially swiped or pulled photo without dismissing it', () => {
    for (const next of [[110, 300], [200, 425]]) {
      const v = viewer(os);
      v.start([200, 300]);
      v.move(next);
      v.add([140, 300], [260, 300]);
      assert.equal(v.page(), 0);
      assert.deepEqual(v.position(), [0, 0, 1]);
      v.move([80, 300], [320, 300]);
      v.move([160, 300], [240, 300]);
      v.lift([160, 300]);
      v.move([160, 600]);
      v.end([160, 600]);
      assert.deepEqual(v.selections, []);
      assert.deepEqual(v.position(), [0, 0, 1]);
    }
  });

  test(os + ' photo stays inside its actual bounds and can immediately reverse at 5x', () => {
    const v = viewer(os, { width: 800, height: 400 });
    v.start([190, 400], [210, 400]);
    v.move([100, 400], [300, 400]);
    assert.deepEqual(v.position(), [0, 0, 5]);
    v.move([120, 400], [280, 400]);
    assert.deepEqual(v.position(), [0, 0, 4]);
    v.end([280, 400]);
    v.start([200, 300]);
    v.move([320, 640]);
    assert.deepEqual(v.position(), [120, 0, 4]);
    v.cancel();
    v.buttons['Next photo']();
    assert.deepEqual(v.selections, [1]);
    assert.deepEqual(v.position(), [0, 0, 1]);
  });

  test(os + ' double tap zooms at the tap, reset restores next and swipe down', () => {
    const v = viewer(os);
    for (const time of [1000, 1200]) { v.start([130, 360]); v.end([130, 360], time); }
    assert.deepEqual(v.position(), [105, 60, 2.5]);
    for (const time of [2000, 2200]) { v.start([130, 360]); v.end([130, 360], time); }
    assert.deepEqual(v.position(), [0, 0, 1]);
    v.start([240, 300]);
    v.move([80, 300]);
    assert.equal(v.page(), 0.4);
    v.end([80, 300]);
    assert.deepEqual(v.selections, [1]);
    const close = viewer(os);
    close.start([100, 200]);
    close.move([110, 400]);
    close.end([110, 400]);
    assert.deepEqual(close.selections, [-1]);
  });
}
