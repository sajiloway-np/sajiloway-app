import React, { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { usePage, words } from './infoLogic';

const h = React.createElement;
const ink = '#141414', gray = '#6f6e68', light = '#f6f5f1', yellow = '#ffdd00';
const card = { padding: 20, borderRadius: 20, borderWidth: 1, borderColor: '#ecebe6', backgroundColor: 'white', gap: 8 };
const dark = { ...card, borderWidth: 0, backgroundColor: ink };
const field = { ...card, padding: 14, borderRadius: 14, color: ink, fontSize: 15, minHeight: 48 };
const styles = {
  'ip-w': { paddingHorizontal: 16, gap: 20 }, 'hp-w': { paddingHorizontal: 16, gap: 20 },
  'ip-hero': { paddingVertical: 40, backgroundColor: '#faf7e9' }, 'ip-hcard': dark,
  'ip-si': { paddingVertical: 16, borderBottomWidth: 1, borderColor: '#ecebe6' },
  'ip-legal': { paddingVertical: 32 }, 'ip-s': { paddingVertical: 22, gap: 12 },
  'ip-toc': { ...card, backgroundColor: light }, 'ip-ask': dark, 'ip-end': dark,
  'ip-callout': { ...card, backgroundColor: '#fff3c4' }, 'ip-card': card, 'ip-biz': card,
  'ip-form': { ...card, backgroundColor: light, padding: 14 }, 'ip-form-h': dark,
  'ip-sec': { paddingVertical: 32 }, alt: { backgroundColor: light }, 'ip-final': { padding: 16 },
  'ip-final-in': { ...card, backgroundColor: yellow }, 'hp-hero': { backgroundColor: '#faf7e9', paddingVertical: 40 },
  'hp-find': dark, 'hp-quick': card, 'hp-still': dark, 'hp-card': card, 'hp-q': card,
  'hp-main': { paddingVertical: 28 }, 'hp-safe': { paddingVertical: 36, backgroundColor: light },
  'hp-cta': { paddingVertical: 28, backgroundColor: yellow }, sadv: { padding: 14, gap: 36 },
  hero: { ...card, backgroundColor: yellow, padding: 26 }, pc: card, st: card, fc: card, box: card,
};
function svg(node) {
  if (typeof node === 'string') return node.replace(/[<>&]/g, '');
  const [tag, attrs, children] = node;
  if (!/^(svg|rect|g|circle|path|line|polygon|polyline|ellipse|text|tspan)$/.test(tag)) return '';
  const body = Object.entries(attrs).filter(([k,v]) => /^[a-z0-9-]+$/.test(k) && !/[<>"&]/.test(v))
    .map(([k,v]) => (k === 'viewbox' ? 'viewBox' : k) + '="' + v + '"').join(' ');
  return '<' + tag + (tag === 'svg' ? ' xmlns="http://www.w3.org/2000/svg"' : '') + ' ' + body + '>' + children.map(svg).join('') + '</' + tag + '>';
}

export default function InfoContent(props) {
  const { roots, follow, scroll, top, ne } = props;
  const s = usePage(props);
  const [opened, toggle] = useState({});
  const [picker, pick] = useState('');
  const refs = useRef({});
  const pictures = {};
  let shown = 0, topic = '';
  function jump(id) {
    const ref = refs.current[id];
    const container = scroll.current?.getInnerViewRef?.();
    if (ref && container) ref.measureLayout(container, (_, y) => scroll.current?.scrollTo({ y: Math.max(0, y - top), animated: true }));
  }
  function draw(node, key, color = ink, picture = '') {
    if (typeof node === 'string') return node.trim() ? h(Text, { key, style: { color, lineHeight: 22 } }, node) : null;
    const [tag, a, children] = node;
    const classes = (a.class || '').split(' ');
    const is = c => classes.includes(c);
    if (a.id?.startsWith('place-')) picture = a.id.slice(6);
    if (tag === 'svg') {
      if (picture) pictures[picture] = node;
      return h(Image, { key, source: { uri: 'data:image/svg+xml;utf8,' + encodeURIComponent(svg(node)) },
        style: picture || a.viewbox?.includes('240 150') ? { width: '100%', aspectRatio: 1.6 } : { width: 22, height: 22 } });
    }
    if (is('sadv-md')) {
      if (s.modal !== a.id) return null;
      return h(Modal, { key, visible: true, transparent: true, onRequestClose: s.close },
        h(View, { style: { flex: 1, backgroundColor: '#0008', justifyContent: 'center', padding: 16 } },
          h(ScrollView, { style: { maxHeight: '85%', flexGrow: 0 }, keyboardShouldPersistTaps: 'handled' },
            children.map((child, i) => draw(child, i)))));
    }
    if (a.name === 'website' || is('ip-hp') || is('tag') || is('hp-pl')) return null;
    if (is('hp-none') && shown) return null;
    if (is('frm') && s.success || tag === 'form' && s.success) return null;
    if (is('ok') || (is('ip-ok') && 'hidden' in a)) return s.success ? h(Text, { key, style: card }, s.success) : null;
    if (is('er') || is('ip-er')) return s.error ? h(Text, { key, style: { color: '#a22' } }, s.error) : null;
    if (is('pg')) return s.preview?.svg && draw(s.preview.svg, key, ink, 'preview');
    if (tag === 'input' || tag === 'textarea') {
      const name = a.id === 'hp-q' ? 'search' : a.name;
      return h(TextInput, { key, value: s.values[name] || '', editable: !s.busy, placeholder: a.placeholder,
        placeholderTextColor: gray, accessibilityLabel: a.placeholder || name, multiline: tag === 'textarea',
        maxLength: Number(a.maxlength) || undefined, autoCapitalize: a.type === 'email' ? 'none' : 'sentences',
        keyboardType: a.type === 'email' ? 'email-address' : a.type === 'tel' ? 'phone-pad' : 'default',
        onChangeText: v => s.update(name, v), onSubmitEditing: name === 'search' ? () => jump('faq') : undefined,
        style: [field, tag === 'textarea' && { minHeight: 130, textAlignVertical: 'top' }] });
    }
    if (tag === 'select') {
      const items = children.filter(Array.isArray).map(n => ({ label: words(n), value: n[1].value ?? words(n) }));
      const choice = items.find(o => o.value === s.values[a.name]);
      if (a.name === 'type') topic = choice?.label || '';
      return h(View, { key }, h(Pressable, { style: field, onPress: () => pick(picker ? '' : a.name) },
        h(Text, null, (choice || items[0])?.label + '  ▾')),
        picker === a.name && items.map((o, i) => h(Pressable, { key: i, style: field, onPress: () => { s.update(a.name, o.value); pick(''); } }, h(Text, null, o.label))));
    }
    const style = [{ gap: 10 }, ...classes.map(c => styles[c]).filter(Boolean)];
    const data = { key, style };
    if (a.id || is('hp-faq')) {
      data.collapsable = false;
      data.ref = el => { refs.current[a.id || 'faq'] = el; };
    }
    if (classes.some(c => styles[c] === dark)) color = 'white';
    if (tag === 'details') {
      if (!s.match(node)) return null;
      shown++;
      const id = a.id + s.query.join(' ');
      const expanded = opened[id] ?? (!!s.query.length && shown <= 3);
      const parts = children.filter(Array.isArray);
      return h(View, data, h(Pressable, { onPress: () => toggle({ ...opened, [id]: !expanded }), accessibilityState: { expanded } },
        h(Text, { style: { fontWeight: '600', fontSize: 16 } }, (expanded ? '−  ' : '+  ') + words(parts[0]))),
        expanded && parts.slice(1).map((c, i) => draw(c, i)));
    }
    if (tag === 'a' || tag === 'button') {
      const submit = is('ip-send') || is('send');
      data.disabled = s.busy && submit;
      data.accessibilityRole = tag === 'a' ? 'link' : 'button';
      data.onPress = () => {
        if (submit) return s.send(topic);
        if ('data-topic' in a) { s.update('type', a['data-topic']); return jump('ip-cf'); }
        if ('data-close' in a) return s.close();
        if ('data-ask-from-pv' in a) return s.ask(s.preview.title);
        if ('data-ask' in a) return s.ask(a['data-ask']);
        if ('data-pv' in a) return s.show(a['data-pvt'], pictures[a['data-pv']]);
        if (a.href?.startsWith('#')) return jump(a.href.slice(1));
        if (a.href) follow(a.href);
      };
      if (submit || is('bt') || is('hp-btn') || is('ip-btn')) {
        const black = is('k') || is('hp-k') || is('dk') || is('send');
        style.push({ ...card, padding: 14, alignItems: 'center', backgroundColor: black ? ink : is('y') || submit ? yellow : 'white' });
        color = black ? 'white' : ink;
      }
      return h(Pressable, data, h(Text, { style: { color, fontWeight: '600', lineHeight: 23 } },
        is('x') ? '×' : submit && s.busy ? '…' : words(node).trim()));
    }
    if (/^(h[1-4]|b|strong|small|em|dt|i)$/.test(tag) || is('ip-eb') || is('hp-eb')) {
      const size = tag === 'h1' ? 40 : tag === 'h2' ? 28 : tag === 'h3' ? 20 : tag === 'small' ? 12 : 16;
      return h(Text, { key, style: { fontSize: size, fontWeight: '700', color: tag === 'b' && color === 'white' ? yellow : color,
        lineHeight: Math.ceil(size * (ne ? 1.5 : 1.22)) } }, a.id === 'sadv-pv-t' ? s.preview?.title : words(node));
    }
    if (tag === 'p' && children.every(c => typeof c === 'string' || ['b','strong','a','br','em'].includes(c[0]))) {
      return h(Text, { key, style: { color: color === ink ? gray : color, fontSize: 15, lineHeight: 24 } },
        children.map((c,i) => typeof c === 'string' ? c : c[0] === 'br' ? '\n' : h(Text, { key: i,
          onPress: c[1].href ? () => follow(c[1].href) : undefined, style: { color, fontWeight: '600', textDecorationLine: c[1].href ? 'underline' : 'none' } }, words(c))));
    }
    return h(View, data, children.map((child, i) => draw(child, i, color, picture)));
  }
  return h(View, null, roots.map((node,i) => draw(node,i)));
}
