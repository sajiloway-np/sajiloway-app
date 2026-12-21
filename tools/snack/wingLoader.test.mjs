import { strict as assert } from 'node:assert';
import test from 'node:test';
import React from 'react';
import { loadModule } from './render-module.mjs';

function mount(os, initial = false) {
  const loops = [];
  let change, dispose;
  const phase = {
    interpolate: config => config,
    setValue(value) { this.value = value; },
  };
  const { default: WingLoader } = loadModule('src/ui/WingLoader.js', {
    react: {
      ...React, memo: component => component, useState: init => [init()],
      useEffect: run => { dispose = run(); },
    },
    'react-native': {
      Platform: { OS: os }, Easing: { linear: v => v }, Image: 'Bag',
      AccessibilityInfo: {
        isReduceMotionEnabled: async () => initial,
        addEventListener(event, handler) {
          assert.equal(event, 'reduceMotionChanged');
          change = handler;
          return { remove() { change = null; } };
        },
      },
      Animated: {
        Image: 'Wing', View: 'Flight', Value: class { constructor() { return phase; } },
        timing: (value, options) => ({ value, options }),
        loop: animation => ({
          start() { loops.push(animation); },
          stop() { animation.stopped = true; },
        }),
      },
    },
  });
  const view = WingLoader({ size: 42 });
  return { view, phase, loops, get change() { return change; }, dispose };
}

test('the small and page loaders can render offline and the three wings beat independently', () => {
  const { view, dispose } = mount('android');
  assert.equal(view.props.pointerEvents, 'none');
  assert.equal(view.props.style.width, 42);
  const [wings, bag] = view.props.children;
  assert.equal(wings.length, 3);
  const images = [...wings, bag].map(image => image.props.source.uri);
  assert.equal(new Set(images).size, 4);
  images.forEach(uri => assert.match(uri, /^data:image\/png;base64,iVBOR/));
  const angles = wings.map(({ props }) => props.style.transform.find(t => t.rotate).rotate);
  assert.equal(new Set(angles.map(r => r.outputRange.join(','))).size, 3);
  angles.forEach(({ inputRange, outputRange }) => {
    assert.equal(inputRange.length, outputRange.length);
    assert.equal(outputRange[0], '0deg');
    assert.equal(outputRange.at(-1), '0deg');
    assert.ok(outputRange.some(angle => parseFloat(angle) > 0));
    assert.ok(outputRange.some(angle => parseFloat(angle) < 0));
  });
  dispose();
});

for (const os of ['ios', 'android', 'web']) {
  test(os + ' displays the wing logo without a backing disc or shadow', () => {
    function render(visible) {
      let state = 0;
      const { usePullRefresh: renderPull } = loadModule('src/ui/usePullRefresh.js', {
        react: {
          ...React, useId: () => 'test', useCallback: fn => fn, useEffect() {},
          useRef: current => ({ current }),
          useState: init => [++state === 2 ? visible : typeof init === 'function' ? init() : init],
        },
        'react-native': {
          Platform: { OS: os }, RefreshControl: 'NativeRefresh',
          Animated: { View: 'Overlay', Value: class { interpolate(v) { return v; } } },
        },
        '../theme': { C: { k: '#141414' } }, '../i18n': { t: label => label },
        './index': {}, './WingLoader': 'Wings',
      });
      return renderPull(() => {});
    }
    const idle = render(false);
    const active = render(true);
    assert.equal(idle.indicator, null);
    const { children, style, pointerEvents } = active.indicator.props;
    assert.equal(children.type, 'Wings');
    assert.equal(pointerEvents, 'none');
    assert.equal(style.backgroundColor ?? 'transparent', 'transparent');
    assert.ok(!style.shadowColor && !style.elevation && !style.boxShadow);
    if (os !== 'web') {
      assert.equal(idle.props.refreshControl.props.progressBackgroundColor, 'transparent');
      assert.equal(active.props.refreshControl.props.progressBackgroundColor, 'transparent');
      assert.deepEqual(active.props.refreshControl.props.colors, ['transparent']);
    }
  });

  test(os + ' runs one non-blocking beat, honours live Reduce Motion changes and stops on exit', async () => {
    const loader = mount(os);
    await Promise.resolve();
    const { loops, phase } = loader;
    assert.equal(loops.length, 1);
    assert.equal(loops[0].options.useNativeDriver, os !== 'web');
    assert.equal(loops[0].options.isInteraction, false);
    phase.value = 0.4;
    loader.change(true);
    assert.ok(loops[0].stopped);
    assert.equal(phase.value, 0);
    loader.change(false);
    loader.change(false);
    assert.equal(loops.length, 2);
    loader.dispose();
    assert.ok(loops[1].stopped);
    assert.equal(loader.change, null);
  });
}

test('short refreshes and a delayed settings read never start a stale animation', async () => {
  const closed = mount('ios');
  const reduced = mount('android', true);
  const changed = mount('web');
  closed.dispose();
  changed.change(true);
  await Promise.resolve();
  for (const loader of [closed, reduced, changed]) assert.equal(loader.loops.length, 0);
  reduced.dispose();
  changed.dispose();
});
