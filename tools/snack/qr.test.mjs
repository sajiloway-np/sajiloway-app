import { strict as assert } from 'node:assert';
import { Buffer } from 'node:buffer';
import test from 'node:test';
import React from 'react';
import { toQR } from 'toqr';
import { loadModule } from './render-module.mjs';

const qr = loadModule('src/qrShare.js', { toqr: { toQR } });
const url = 'https://sajiloway.com/ad/flat-in-kathmandu/';
const ad = { url: url + '?preview=private#form', title: 'Flat & garden', price: { value: 'Rs 28,000', suffix: '/ month' } };

test('QR paths preserve every module, including the white border in both themes', () => {
  for (const path of [url, '/ad/भाडामा-घर/']) {
    const link = qr.listingShare({ url: path }).url;
    const expected = toQR(link, 0);
    const size = Math.sqrt(expected.length);
    const svg = qr.listingQrSvg(link);
    assert.ok(svg.includes('viewBox="0 0 ' + (size + 8) + ' ' + (size + 8) + '"'));
    assert.ok(svg.includes('fill="#fff"'));
    const actual = new Uint8Array(expected.length);
    for (const [, x, y, end, left] of svg.matchAll(/M(\d+) (\d+)H(\d+)v1H(\d+)Z/g)) {
      assert.equal(x, left);
      assert.ok(+x >= 4 && +end <= size + 4 && +y >= 4 && +y < size + 4);
      const start = (+y - 4) * size - 4;
      actual.fill(1, start + +x, start + +end);
    }
    assert.deepEqual(actual, expected);
  }
  assert.equal(qr.listingQrSvg(url + 'a'.repeat(3000)), '');
});

test('share destinations contain only the intended public URL, title and price', () => {
  const data = qr.listingShare(ad);
  assert.equal(data.url, url);
  assert.equal(data.text, 'Flat & garden – Rs 28,000 / month');
  for (const key of ['whatsapp', 'viber']) {
    assert.equal(new URL(data[key]).searchParams.get('text'), data.text + ' ' + url);
  }
  assert.equal(new URL(data.facebook).searchParams.get('u'), url);
  assert.equal(new URL(data.email).searchParams.get('body'), data.text + '\n\n' + url);
  for (const invalid of ['', 'javascript:void(0)', 'https://example.org/ad/sample/', '/account/']) {
    assert.equal(qr.listingShare({ url: invalid }), null);
  }
});

for (const os of ['ios', 'android']) {
  test(os + ' renders an offline QR and sends to an app only on explicit selection', async () => {
    const calls = [];
    let status = '';
    const rn = {
      View: 'View', Platform: { OS: os }, useWindowDimensions: () => ({ width: 320, height: 568 }),
      Share: { share: content => calls.push(content) },
      Linking: { openURL: target => calls.push(target) },
    };
    const ShareSheet = loadModule('src/ui/AdShare.js', {
      react: { ...React, useMemo: fn => fn(), useState: () => [status, x => { status = x; }] },
      'react-native': rn, 'expo-image': { Image: 'Image' },
      'expo-clipboard': { setStringAsync: uri => { calls.push(uri); return true; } },
      '../i18n': { getLang: () => os === 'ios' ? 'en' : 'ne', t: key => key },
      '../qrShare': qr, '../theme': { C: {} }, './Sheet': 'Sheet',
      './Icon': { base64: s => Buffer.from(s).toString('base64') },
      './index': { Button: 'Button', T: 'T' },
    }).default;
    const sheet = ShareSheet({ ad, open: true, onClose: () => calls.push('close') });
    assert.equal(sheet.props.title, os === 'ios' ? 'Share this ad' : 'यो विज्ञापन सेयर गर्नुहोस्');
    const elements = [];
    function visit(tree) {
      React.Children.forEach(tree, node => {
        if (!React.isValidElement(node)) return;
        elements.push(node);
        visit(typeof node.type === 'function' ? node.type(node.props) : node.props.children);
      });
    }
    visit(sheet.props.children);
    const image = elements.find(node => node.props.testID === 'ad-share-qr');
    assert.ok(image.props.source.uri.startsWith('data:image/svg+xml;base64,'));
    assert.equal(calls.length, 0);
    await sheet.props.right.props.onPress();
    const result = calls.pop();
    assert.equal(os === 'ios' ? result.url : result.message.split('\n')[1], url);
    assert.equal(result.message.includes(url), os === 'android');
    await sheet.props.left.props.onPress();
    assert.equal(calls.pop(), url);
    assert.equal(status, 'copied');
    const buttons = elements.filter(node => node.type === 'Button');
    assert.deepEqual(buttons.map(node => node.props.title), ['WhatsApp', 'Viber', 'Facebook', 'Email']);
    await buttons[0].props.onPress();
    assert.deepEqual(calls, [qr.listingShare(ad).whatsapp]);
    sheet.props.onClose();
    assert.equal(calls.pop(), 'close');
    assert.equal(status, '');
  });
}
