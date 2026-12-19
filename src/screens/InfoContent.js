// Native presentation of the same bilingual page trees and form state as
// InfoContent.web.js. Only the app's own actions and styles are interactive.
import React, { useRef, useState } from 'react';
import { Keyboard, Modal, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Pressable from '../ui/Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ff, useFontsReady } from '../fonts';
import { t } from '../i18n';
import { T } from '../ui';
import ChoiceSheet from '../ui/ChoiceSheet';
import KeyboardFrame from '../ui/KeyboardFrame';
import { showIOSChoices } from '../ui/systemDialogs';
import { dialogTitle, usePage, words } from './infoLogic';
import { blocks, field, gray, ink, light, textStyle, yellow } from './infoNativeStyles';
import InfoPlacement, { svgUri } from './InfoPlacement';
import { PageHero, PageLabel } from './InfoHero';

/** @typedef {import('react-native').ViewStyle} ViewStyle */
/** @type {ViewStyle} */
const row = { flexDirection: 'row', alignItems: 'center', gap: 10 };
/** @type {ViewStyle} */
const center = { justifyContent: 'center', alignItems: 'center' };
/** @type {import('react-native').TextStyle} */
const link = { textDecorationLine: 'underline', fontWeight: '600' };
const texts = new Set(['h1', 'h2', 'h3', 'h4', 'small', 'b', 'strong', 'em', 'i', 'p', 'dt', 'dd']);
const weight = { 400: 'r', 500: 'm', 600: 's', 700: 'b' };

// Preserve links and emphasis inside sentences, including legal checklist items.
function inline(nodes, follow) {
  return nodes.map((child, i) => {
    if (typeof child === 'string') return child;
    const [tag, attrs, kids] = child;
    if (tag === 'br') return '\n';
    if (tag === 'a' && attrs.href) {
      return <Text key={i} accessibilityRole="link" style={link} onPress={() => follow(attrs.href)}>{inline(kids, follow)}</Text>;
    }
    return <Text key={i} style={tag === 'small' ? { fontSize: 12 } : { fontWeight: '600' }}>{inline(kids, follow)}</Text>;
  });
}

function PageField({ node, title, page, state, jump }) {
  const [tag, a, children] = node;
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const fonts = useFontsReady();
  const { width, fontScale } = useWindowDimensions();
  const search = a.id === 'hp-q';
  const name = search ? 'search' : a.name;
  const value = state.values[name] || '';
  const style = [field, page === 'advertise' && { backgroundColor: '#f4f4f1', borderColor: 'transparent' },
    focused && { borderColor: ink }];
  if (tag === 'select') {
    const options = children.filter(n => Array.isArray(n) && n[0] === 'option');
    const choices = options.filter(n => !('hidden' in n[1])).map(n => [n[1].value ?? words(n), words(n)]);
    const current = choices.find(o => o[0] === value)?.[1] || (options.length ? words(options[0]) : '');
    const onSelect = v => { setOpen(false); state.update(name, v); };
    function choose() {
      Keyboard.dismiss();
      if (!showIOSChoices({ title, choices, value, onSelect })) setOpen(true);
    }
    return <>
      <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityValue={{ text: current }}
        disabled={state.busy} onPress={choose} style={[...style, row]}>
        <T color={ink} style={{ flex: 1 }}>{current}</T><T color={ink}>⌄</T>
      </Pressable>
      <ChoiceSheet open={open} title={title} onClose={() => setOpen(false)}>
        {choices.map(([id, label]) => <Pressable key={id} onPress={() => onSelect(id)} accessibilityRole="radio"
          accessibilityState={{ checked: value === id }} style={[row, { minHeight: 50, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14 },
            value === id && { backgroundColor: yellow }]}>
          <T style={{ flex: 1 }} color={value === id ? ink : undefined}>{label}</T>
          {value === id && <T color={ink}>✓</T>}
        </Pressable>)}
      </ChoiceSheet>
    </>;
  }
  const email = a.type === 'email', phone = a.type === 'tel';
  // Use the website's smaller hint size without shrinking the user's query.
  const compact = search && (width - 156) / fontScale < 222;
  const hint = compact ? t('Search') : a.placeholder;
  return <TextInput value={value} editable={!state.busy} placeholder={hint} placeholderTextColor={search ? '#8f8e87' : gray}
    accessibilityLabel={title || a.placeholder || name} multiline={tag === 'textarea'} maxLength={Number(a.maxlength) || undefined}
    autoCapitalize={email || phone || search ? 'none' : name === 'name' ? 'words' : 'sentences'}
    keyboardType={email ? 'email-address' : phone ? 'phone-pad' : 'default'}
    autoComplete={['email', 'name', 'tel'].includes(a.autocomplete) ? a.autocomplete : 'off'}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onChangeText={v => state.update(name, v)}
    returnKeyType={search ? 'search' : undefined} onSubmitEditing={search ? () => jump('faq') : undefined}
    clearButtonMode={search ? 'while-editing' : undefined}
    style={[{ fontSize: search && !value ? 12.5 : 15, color: ink }, search ? { minHeight: 52, flex: 1, paddingRight: 8 } : style,
      tag === 'textarea' && { minHeight: page === 'contact' ? 150 : 110, textAlignVertical: 'top' },
      fonts && !/[ऀ-ॿ]/.test(value || a.placeholder) && { fontFamily: ff() }]} />;
}

function Dialog({ children, onClose, label }) {
  const safe = useSafeAreaInsets();
  return <Modal transparent animationType="fade" visible onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
    <KeyboardFrame style={{ flex: 1, backgroundColor: 'rgba(15,15,12,.5)', justifyContent: 'center', alignItems: 'center',
      paddingTop: safe.top + 18, paddingBottom: safe.bottom + 18, paddingLeft: safe.left + 18, paddingRight: safe.right + 18 }}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('Close')} />
      <ScrollView accessibilityViewIsModal onAccessibilityEscape={onClose} accessibilityLabel={label} style={{ flexGrow: 0, width: '100%', maxWidth: 520,
        borderRadius: 22, backgroundColor: 'white' }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </KeyboardFrame>
  </Modal>;
}

function Question({ node, expandedBySearch, follow }) {
  const [expanded, toggle] = useState(expandedBySearch);
  const [summary, ...body] = node[2].filter(Array.isArray);
  const [num, question] = summary[2].filter(Array.isArray);
  const [topic, title] = question[2].filter(Array.isArray);
  return <View style={[blocks['hp-q'], expanded && { borderColor: ink }]}>
    <Pressable style={[row, { padding: 16, gap: 12 }]} accessibilityRole="button" accessibilityState={{ expanded }}
      onPress={() => toggle(v => !v)}>
      <View style={[center, { width: 34, height: 34, borderRadius: 12, backgroundColor: expanded ? ink : light }]}>
        <T w="s" size={12.5} color={expanded ? 'white' : gray}>{words(num)}</T>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <T size={10.5} w="s" color={gray} style={{ textTransform: 'uppercase' }}>{words(topic)}</T>
        <T w="s" color={ink}>{words(title)}</T>
      </View>
      <View style={[center, { width: 34, height: 34, borderRadius: 17, backgroundColor: expanded ? yellow : '#fff3c4' }]}>
        <T color={ink} size={22}>{expanded ? '×' : '+'}</T>
      </View>
    </Pressable>
    {expanded && <View style={blocks['hp-a']}>
      {body.flatMap(n => n[2]).map((p, i) => <T key={i} color="#3f3e39" style={{ lineHeight: 24 }}>
        {typeof p === 'string' ? p : inline(p[2], follow)}
      </T>)}
    </View>}
  </View>;
}

function usePageAnchors(scroll, top) {
  const refs = useRef({});
  function jump(id) {
    Keyboard.dismiss();
    const target = refs.current[id];
    const container = scroll.current?.getInnerViewRef?.();
    if (target && container) target.measureLayout(container, (_, y) => scroll.current?.scrollTo({ y: Math.max(0, y - top), animated: true }));
  }
  const anchor = id => ({ collapsable: false, ref: el => { refs.current[id] = el; } });
  return { anchor, jump };
}

export default function InfoContent(props) {
  const { roots, follow, scroll, top, ne, page } = props;
  const s = usePage(props);
  const { width } = useWindowDimensions();
  const { anchor, jump } = usePageAnchors(scroll, top);
  const pictures = {};
  const form = {};
  let shown = 0;
  function visit(url) {
    if (url?.startsWith('#')) jump(url.slice(1));
    else if (/^(https:\/\/|mailto:|tel:)/i.test(url)) follow(url);
  }
  function draw(node, key, parent = '', picture = '') {
    if (typeof node === 'string') return node.trim() ? <T key={key} color={ink}>{node}</T> : null;
    const [tag, a, children] = node;
    const classes = (a.class || '').split(/\s+/).filter(Boolean);
    const is = c => classes.includes(c);
    // Child typography follows the closest styled section across plain divs.
    const scope = classes.find(c => c !== 'ip-w' && c !== 'hp-w' && c !== 'ip-end-b') || parent;
    const render = (kid, i) => draw(kid, i, scope, picture);
    const id = is('hp-faq') ? 'faq' : is('ip-ok') ? 'sent' : is('ip-form') ? 'ip-form' : a.id;
    const target = id ? anchor(id) : {};
    if (a.id?.startsWith('place-')) picture = a.id.slice(6);
    if (tag === 'svg') {
      if (picture) pictures[picture] = node;
      const size = Number(a.width) || 20;
      return <Image key={key} source={{ uri: svgUri(node) }} contentFit="contain"
        style={picture || a.viewbox?.includes('240 150') ? { width: '100%', aspectRatio: 1.6 } : { width: size, height: size }} />;
    }
    if (is('sadv-md')) {
      if (s.modal !== a.id) return null;
      return <Dialog key={key} onClose={s.close} label={dialogTitle(node, s.preview, s.success)}>{children.map(render)}</Dialog>;
    }
    if (a.name === 'website' || is('ip-hp') || is('tag') || is('hp-pl')) return null;
    if (is('hp-none') && shown) return null;
    if ((is('frm') || tag === 'form') && s.success) return null;
    if (is('ok') || is('ip-ok')) {
      if (!s.success) return null;
      return <View key={key} {...target} accessibilityLiveRegion="polite" style={[center, { paddingVertical: 32, paddingHorizontal: 18, gap: 12 }]}
        onLayout={is('ip-ok') ? () => jump('sent') : undefined}>
        <View style={[center, { width: 64, height: 64, borderRadius: 32, backgroundColor: yellow }]}><T size={28} color={ink}>✓</T></View>
        <T accessibilityRole="header" w="b" size={22} color={ink}>{words(children.find(n => ['b','h3'].includes(n[0])) || '')}</T>
        <T center color={gray}>{is('ok') ? s.success : words(children.find(n => n[0] === 'p') || '')}</T>
      </View>;
    }
    if (is('er') || is('ip-er')) return s.error ? <T key={key} accessibilityRole="alert" color="#8f2a22"
      style={{ padding: 12, backgroundColor: '#fdecea', borderRadius: 12 }}>{s.error}</T> : null;
    if (is('scr')) return <InfoPlacement key={key} svg={s.preview?.svg} label={words(children.find(n => n[1]?.class === 'tag') || '').trim()} />;
    if (is('bar')) return <View key={key} style={blocks.bar}>
      {[1,2,3].map(i => <View key={i} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#d6d4cc' }} />)}
      <T size={11} color="#8a8a84" style={{ flex: 1, padding: 5, borderRadius: 11, backgroundColor: 'white' }}>sajiloway.com</T>
    </View>;
    if (is('ip-hero') || is('hp-hero')) return <PageHero key={key} help={is('hp-hero')}>{children.map(render)}</PageHero>;
    if (is('ip-eb') || is('hp-eb') || (tag === 'small' && parent === 'ip-s')) return <PageLabel key={key}
      dark={parent === 'hp-safe-in'} final={parent === 'ip-final-in'} legal={tag === 'small'}>{words(node)}</PageLabel>;
    if (is('hp-find-b')) return <Pressable key={key} style={[center, { width: 52, height: 52, backgroundColor: yellow }]}
      accessibilityLabel={t('Search')} accessibilityRole="button" onPress={() => jump('faq')}>{children.map(render)}</Pressable>;
    if (tag === 'label' && parent !== 'hp-find') {
      const parts = children.filter(Array.isArray);
      const title = words(parts[0]);
      const input = parts.find(n => ['input','textarea','select'].includes(n[0]));
      if (!input) return null;
      if (input[1].name === 'type') form.topic = words(input[2].find(n => n[1]?.value === s.values.type) || '');
      return <View key={key} style={{ gap: 7 }}>
        <T w="s" size={13} color={ink}>{title.replace(/\s*\*$/, '')}{'required' in input[1] && <Text style={{ color: '#c4362c' }}> *</Text>}</T>
        <PageField node={input} title={title} page={page} state={s} jump={jump} />
      </View>;
    }
    if (tag === 'input' || tag === 'textarea') return <PageField key={key} node={node} title={a.placeholder} page={page} state={s} jump={jump} />;
    if (tag === 'details') {
      if (!s.match(node)) return null;
      shown++;
      return <Question key={key + '-' + s.query.join(' ')} node={node} expandedBySearch={!!s.query.length && shown <= 3} follow={visit} />;
    }
    if (tag === 'dl') {
      const rows = children.filter(Array.isArray);
      return <View key={key} style={{ gap: 8 }}>{rows.map((item, i) => item[0] === 'dt' && <View key={i} style={[row, { alignItems: 'flex-start' }]}>
        <T size={13.5} color={gray} style={{ width: '30%' }}>{words(item)}</T>
        <T size={13.5} color={ink} style={{ flex: 1 }}>{inline(rows[i+1]?.[2] || [], visit)}</T>
      </View>)}</View>;
    }
    if (is('ip-checks') || (tag === 'ul' && parent === 'hp-safe-in')) {
      const safety = !is('ip-checks');
      return <View key={key} style={{ gap: safety ? 12 : 8 }}>{children.filter(Array.isArray).map((item, i) =>
        <View key={i} style={[row, { gap: 12, alignItems: 'flex-start', backgroundColor: safety ? 'rgba(255,255,255,.03)' : light,
          padding: safety ? 18 : 13, borderRadius: safety ? 16 : 14, borderWidth: 1, borderColor: safety ? 'rgba(255,255,255,.12)' : '#ecebe6' }]}>
          <View style={[center, { marginTop: 3, width: 18, height: 18, borderRadius: 9, backgroundColor: safety ? '#ffdd002e' : is('no') ? '#c4362c' : ink }]}>
            <T size={12} w="b" color={is('no') ? 'white' : yellow}>{safety ? '●' : is('no') ? '×' : '✓'}</T>
          </View>
          <T size={14} color={safety ? '#e8e7e0' : '#4f4e48'} style={{ flex: 1, lineHeight: 23 }}>{inline(item[2], visit)}</T>
        </View>)}</View>;
    }
    if (is('ip-callout') || is('sz') || is('eb')) {
      return <View key={key} style={is('eb') ? { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 6, marginBottom: 18,
        borderRadius: 24, backgroundColor: '#0a0a0a' } : is('sz') ? { marginBottom: 14 } : blocks['ip-callout']}>
        <T size={is('ip-callout') ? 14.5 : 12} w={is('eb') ? 'b' : 'r'} color={is('eb') ? 'white' : is('sz') ? gray : '#4a4430'}
          style={is('eb') ? { textTransform: 'uppercase', letterSpacing: ne ? 0 : 1.4 } : undefined}>{inline(children, visit)}</T>
      </View>;
    }
    if (is('fph')) {
      const colors = a.style?.match(/#[a-f0-9]{6}/gi);
      return <LinearGradient key={key} colors={colors?.length === 2 ? colors : ['#5b7cc4','#a3b6e0']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 58, borderRadius: 11, padding: 6, marginBottom: 6 }}>
        <T size={8.5} w="b" color={ink} style={{ backgroundColor: yellow, alignSelf: 'flex-start', padding: 4, borderRadius: 5, textTransform: 'uppercase' }}>{words(node)}</T>
      </LinearGradient>;
    }
    if (is('hp-card') || is('ip-si') || is('ip-tip')) {
      const parts = children.filter(Array.isArray);
      const selected = !!a['data-topic'] && a['data-topic'] === s.values.type;
      const icon = parts.length > 1 && parts[0];
      const content = parts[parts.length - 1];
      const inner = <>
        {icon && (icon[0] === 'i' ? <View style={[center, { width: 34, height: 34, backgroundColor: light, borderRadius: 10 }]}>
          <T color={gray} w="b" size={12}>{words(icon)}</T></View> :
          <View style={[blocks['ip-ic'], { backgroundColor: selected ? yellow : [light,'#fff3c4','#e9f4ec',ink][key % 4] }]}>
            <Image source={{ uri: svgUri(icon[2][0], key % 4 === 3 && !selected ? 'white' : ink) }} style={{ width: 20, height: 20 }} />
          </View>)}
        <View style={{ flex: 1, gap: 3 }}>{content[2].map(render)}</View>
      </>;
      const style = [blocks[classes[0]], selected && { backgroundColor: '#fffaf0' }];
      if (tag === 'div' || tag === 'li') return <View key={key} style={style}>{inner}</View>;
      return <Pressable key={key} style={style} accessibilityRole={tag === 'a' ? 'link' : 'button'} accessibilityState={{ selected }}
        onPress={() => {
          if (a.href) return visit(a.href);
          s.update('type', a['data-topic']); jump('ip-form');
        }}>{inner}</Pressable>;
    }
    if (tag === 'a' || tag === 'button') {
      const submit = is('ip-send') || is('send');
      const action = () => {
        if (submit) { Keyboard.dismiss(); return s.send(form.topic, form.labels); }
        if ('data-close' in a) return s.close();
        if ('data-ask-from-pv' in a) return s.ask(s.preview.title);
        if ('data-ask' in a) return s.ask(a['data-ask']);
        if ('data-pv' in a) return s.show(a['data-pvt'], pictures[a['data-pv']]);
        if (a.href) visit(a.href);
      };
      const dark = is('k') || is('hp-k') || is('dk') || is('send');
      const accent = is('y') || is('ip-send');
      const ghost = !accent && (parent === 'ip-end' || parent === 'ip-hcard');
      const quick = parent === 'hp-quick', toc = parent === 'ip-toc';
      const plain = parent === 'hp-still' || parent === 'ip-ask' || parent === 'hp-none';
      const color = dark || ghost ? 'white' : ink;
      const round = (is('ip-btn') && parent !== 'ip-cta-b') || is('ip-send');
      /** @type {ViewStyle} */
      const style = is('x') ? { ...center, position: 'absolute', top: 16, right: 16, width: 40, height: 40, zIndex: 2, borderRadius: 20, backgroundColor: '#f4f4f1' }
        : plain ? { ...row, alignSelf: 'flex-start', paddingVertical: 4 }
          : { ...row, justifyContent: quick ? 'space-between' : 'center', minHeight: toc ? 34 : is('sm') || quick ? 44 : is('ip-send') ? 54 : 48,
            paddingHorizontal: toc ? 10 : 14, paddingVertical: toc ? 6 : 10, borderRadius: toc ? 10 : round ? 28 : is('bt') && !is('sm') ? 14 : 12,
            borderWidth: ghost || quick || is('ol') ? 1 : 0, borderColor: ghost ? '#ffffff40' : '#ecebe6',
            backgroundColor: dark ? ink : ghost ? 'transparent' : accent ? yellow : toc ? light : 'white',
            ...(parent === 'ip-hcard' ? { alignSelf: 'flex-start', minHeight: 42, marginTop: 10, paddingHorizontal: 22 } : {}),
            ...(parent === 'ip-end' ? { flexGrow: 1 } : {}) };
      return <Pressable key={key} onPress={action} disabled={submit && s.busy} accessibilityRole={tag === 'a' ? 'link' : 'button'}
        accessibilityLabel={a['aria-label']} style={style}>
        <T color={color} w={toc ? 'm' : 'b'} size={is('x') ? 22 : is('sm') || toc ? 13.5 : 14}
          style={[{ flexShrink: 1, textAlign: 'center' }, plain && link]}>
          {is('x') ? '×' : submit && s.busy ? '…' : words(node).trim()}
        </T>
        {children.filter(c => c[0] === 'svg' && !is('x')).map((icon,i) =>
          <Image key={i} source={{ uri: svgUri(icon, color) }} style={{ width: 16, height: 16 }} />)}
      </Pressable>;
    }
    if (texts.has(tag) || tag === 'label') {
      if (tag === 'i' && parent === 'st') return <View key={key} style={[center, { width: 44, height: 44, borderRadius: 22, backgroundColor: yellow }]}>
        <T color={ink} w="b">{words(node)}</T></View>;
      const { fontSize, color, fontWeight, ...rest } = textStyle(parent, tag, ne);
      const content = a.id === 'sadv-pv-t' ? s.preview?.title : inline(children, visit);
      if (!content?.length) return null;
      return <T key={key} w={weight[fontWeight]} size={fontSize} color={color} lines={parent === 'fc' && tag === 'b' ? 1 : undefined}
        accessibilityRole={/^h[1-4]$/.test(tag) ? 'header' : undefined}
        style={[rest, page === 'contact' && tag === 'h1' && !ne && { fontSize: Math.min(44, Math.max(38, (width - 32) / 8.5)) },
          is('ip-h2') && { marginTop: 12 }, is('ip-lead') && { marginTop: 14 },
          parent === 'hd' && tag === 'p' && { padding: 14, borderRadius: 18, backgroundColor: '#f4f4f1' }]}>
        {content}
      </T>;
    }
    const styles = classes.map(c => blocks[c]).filter(Boolean);
    if (parent === 'ip-toc' && tag === 'nav') styles.push({ borderWidth: 1, borderColor: '#ecebe6', borderRadius: 20, overflow: 'hidden' });
    if (parent === 'ip-toc' && tag === 'ol') styles.push({ padding: 8, gap: 4, flexDirection: 'row', flexWrap: 'wrap' });
    if (tag === 'form') {
      form.labels = a;
      styles.push(page === 'contact' ? { padding: 18, paddingVertical: 22, gap: 16 } : { gap: 12 });
    }
    if (is('box')) styles.push({ padding: 22 });
    const ordered = is('hp-main') ? [...children].reverse() : children;
    return <View key={key} {...target} style={styles}>{ordered.map(render)}</View>;
  }
  return <View>{roots.map((node,i) => draw(node,i))}</View>;
}
