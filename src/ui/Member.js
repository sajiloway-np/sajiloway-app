import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Pressable from './Pressable';
import * as Picker from 'expo-image-picker';
import { C } from '../theme';
import { post } from '../api';
import { t } from '../i18n';
import { usePullRefresh } from './usePullRefresh';
import { useApp } from '../state';
import { useCategories } from '../data';
import { Button, Choices, Input, Skel, T, useBottomGap } from './index';
import TopBar, { TopPill, useTopGap } from './TopBar';
import TreePicker from './TreePicker';
import KeyboardFrame from './KeyboardFrame';

const layout = StyleSheet.create({
  column: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  overlay: { position: 'absolute' },
  progress: { paddingLeft: 6, paddingRight: 6, paddingVertical: 8, borderRadius: 28 },
});

export function MemberPage({
  navigation, title, back = true, children = undefined, scroll = undefined,
  steps = undefined, controls = undefined, headerRight = undefined, onRefresh = undefined,
}) {
  const top = useTopGap(10);
  const bottom = useBottomGap(24);
  const inset = useSafeAreaInsets();
  const column = [layout.column, { paddingHorizontal: Math.max(18, inset.left, inset.right) }];
  const { token, lang, refreshAccount } = useApp();
  // Keep the form scrollable underneath both overlays. Measure the actual
  // heights so larger text, translations and errors never cover the last field.
  const [stepHeight, setStepHeight] = useState(74);
  const [controlHeight, setControlHeight] = useState(40);
  // The floating tab bar is hidden or covered while typing. Keep Previous
  // and Next above the keyboard without reserving the tab bar a second time.
  const [typing, setTyping] = useState(false);
  // Saving a draft can remove the controls before the keyboard finishes closing.
  const watchKeyboard = !!controls || typing;
  useEffect(() => {
    if (!watchKeyboard || Platform.OS === 'web') return;
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setTyping(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setTyping(false));
    return () => { show.remove(); hide.remove(); };
  }, [watchKeyboard]);
  const stepTop = top - 6;
  const controlBottom = typing ? 8 : Math.max(inset.bottom, 12) + (back ? 4 : 80);
  const paddingTop = steps ? stepTop + stepHeight + 12 : top;
  const pull = usePullRefresh(onRefresh || refreshAccount, paddingTop);
  const paddingBottom = controls ? controlBottom + controlHeight + 18 : bottom;
  return <KeyboardFrame style={{ flex: 1, backgroundColor: C.bg }}>
    <ScrollView {...pull.props} ref={scroll} keyboardShouldPersistTaps="handled"
      testID={steps ? 'posting-scroll' : undefined}
      contentContainerStyle={[column, { paddingTop, paddingBottom, gap: 16 }]}>
      {token ? children || <AccountPlaceholder /> : <Panel>
        <T size={24} w="b">{title}</T>
        <T color={C.g}>{lang === 'ne' ? 'आफ्नो सजिलोवे खाताबाट जारी राख्नुहोस्।' : 'Continue with your SajiloWay account.'}</T>
        <Button title={t('Log in')} onPress={() => navigation.push('Login', { mode: 'in' })} />
        <Button kind="dk" title={t('Create account')} onPress={() => navigation.push('Login', { mode: 'up' })} />
      </Panel>}
    </ScrollView>
    {pull.indicator}
    {steps && (
      <View pointerEvents="box-none" style={[column, layout.overlay, { top: stepTop }]}
        onLayout={e => setStepHeight(e.nativeEvent.layout.height)}>
        <TopPill style={layout.progress}>{steps}</TopPill>
      </View>
    )}
    {controls && (
      <View pointerEvents="box-none" style={[column, layout.overlay, { bottom: controlBottom }]}
        onLayout={e => setControlHeight(e.nativeEvent.layout.height)}>
        {controls}
      </View>
    )}
    <TopBar onBack={back ? () => navigation.goBack() : undefined} heading={
      <T w="b" size={18} lines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{flexShrink:1}}>{title}</T>
    }>
      {headerRight}
    </TopBar>
  </KeyboardFrame>;
}

export function Panel({ title = undefined, children }) {
  return <View style={{ padding: 18, gap: 13, backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line }}>
    {title && <T accessibilityRole="header" size={18} w="b">{title}</T>}
    {children}
  </View>;
}

export function AccountPlaceholder({ compact = false }) {
  const { lang, meError, refreshMe } = useApp();
  if (meError) return <Panel>
    <T color={C.red} accessibilityRole="alert">{meError}</T>
    <Button kind="g" title={lang === 'ne' ? 'पुनः प्रयास' : 'Retry'} onPress={() => refreshMe(true)} />
  </Panel>;
  return <View testID="account-skeleton" accessibilityState={{busy:true}} style={{gap:16}}>
    <Panel>
      <View style={{flexDirection:'row',alignItems:'center',gap:14}}>
        <Skel w={62} h={62} r={31}/>
        <View style={{flex:1,gap:10}}><Skel w="52%" h={20}/><Skel w="80%" h={13}/></View>
      </View>
    </Panel>
    {!compact && <Panel>{[60,72,46,55].map(w=><Skel key={w} w={`${w}%`} h={14}/>)}</Panel>}
  </View>;
}

export function Field({ label, required = false, multiline = undefined, ...rest }) {
  return <View style={{ gap: 6 }}><T size={13} w="s">{label}{required ? " *" : ""}</T>
    <Input accessibilityLabel={label} multiline={multiline} style={multiline ? { height: 120, borderRadius: 16, alignItems: 'flex-start', paddingVertical: 12 } : null}
      inputStyle={multiline ? { height: 94, textAlignVertical: 'top' } : null} {...rest} /></View>;
}

export function Options({ label, required = false, clearable = false, items, value, onChange }) {
  return <View style={{ gap: 8 }}><T size={13} w="s">{label}{required ? " *" : ""}</T>
    <Choices clearable={clearable} value={value} onChange={onChange}
      items={Object.entries(items).map(([key, name]) => ({ value: key, label: name }))} />
  </View>;
}

export function PlaceOrCategory({ required = false, category = false, value, onChange }) {
  const [open, set] = useState(false);
  const data = useCategories();
  const list = (category ? data.list : data.locs) || [];
  const title = t(category ? 'Category' : 'Location');
  const current = list.find(c => +c.id === +value);
  const all = t(category ? 'All categories' : 'All Nepal');
  return <View style={{ gap: 6 }}>
    <T w="s" size={13}>{title}{required ? " *" : ""}</T>
    <Pressable onPress={() => set(true)} accessibilityRole="button" accessibilityLabel={title}
      accessibilityValue={{ text: current?.name || all }} accessibilityState={{ expanded: open }}
      style={{ backgroundColor: C.soft, borderRadius: 14, flexDirection: 'row', alignItems: 'center', padding: 14 }}>
      <T style={{ flex: 1 }}>{current?.name || all}</T><T w="b">›</T>
    </Pressable>
    <TreePicker open={open} title={title} all={all} value={value} onClose={() => set(false)}
      searchable={list} roots={list.filter(c => !+c.parent)} childrenOf={id => list.filter(c => +c.parent === +id)}
      placeholder={t(category ? 'Search categories…' : 'Search places…')} onPick={c => { set(false); onChange(c?.id || ''); }} />
  </View>;
}

export async function photos(limit = 1) {
  const result = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: limit > 1, selectionLimit: limit, quality: 0.9 });
  return result.canceled ? [] : result.assets.slice(0, limit);
}

export async function upload(asset) {
  const body = new FormData();
  if (Platform.OS === 'web') {
    const file = asset.file || await fetch(asset.uri).then(r => r.blob());
    body.append('file', file, file.name || asset.fileName || 'photo.jpg');
  } else {
    const type = asset.mimeType || 'image/jpeg';
    // The native FormData implementation also accepts image picker URIs.
    const nativeBody = /** @type {FormData & { append(key: string, value: FormDataValue): void }} */ (body);
    nativeBody.append('file', { uri: asset.uri, type, name: asset.fileName || 'photo.' + type.split('/')[1] });
  }
  const result = await post('/me/upload', body, { timeout: 90000 });
  if (!result?.id) throw new Error(t('Something went wrong. Please try again.'));
  return result;
}
