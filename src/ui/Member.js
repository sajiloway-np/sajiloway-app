import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import * as Picker from 'expo-image-picker';
import { C } from '../theme';
import { post } from '../api';
import { t } from '../i18n';
import { useApp } from '../state';
import { useCategories } from '../data';
import { Button, Chip, Input, T, useBottomGap } from './index';
import TopBar, { TopBtn, TopPill, useTopGap } from './TopBar';
import TreePicker from './TreePicker';

export function MemberPage({ navigation, title, back = true, children, scroll, steps, controls }) {
  const top = useTopGap(10);
  const bottom = useBottomGap(24);
  const inset = useSafeAreaInsets();
  const { token, lang, refreshMe } = useApp();
  return <View style={{ flex: 1, backgroundColor: C.bg }}>
    {steps && <View style={{paddingTop:top,paddingHorizontal:18,width:'100%',maxWidth:640,alignSelf:'center'}}>{steps}</View>}
    <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: steps ? 12 : top, paddingBottom: controls ? 22 : bottom, paddingHorizontal: 18, maxWidth: 640, width: '100%', alignSelf: 'center', gap: 16 }}>
      {token ? children || <Panel>
        <T>{lang === 'ne' ? 'खाता लोड हुँदैछ…' : 'Loading account…'}</T>
        <Button kind="g" title={lang === 'ne' ? 'पुनः प्रयास' : 'Retry'} onPress={() => refreshMe(true)} />
      </Panel> : <Panel>
        <T size={24} w="b">{title}</T>
        <T color={C.g}>{lang === 'ne' ? 'आफ्नो सजिलोवे खाताबाट जारी राख्नुहोस्।' : 'Continue with your SajiloWay account.'}</T>
        <Button title={t('Log in')} onPress={() => navigation.push('Login', { mode: 'in' })} />
        <Button kind="dk" title={t('Create account')} onPress={() => navigation.push('Login', { mode: 'up' })} />
      </Panel>}
    </ScrollView>
    {controls && <View style={{paddingTop:8,paddingBottom:Math.max(inset.bottom,12)+(back ? 4 : 80),paddingHorizontal:18,width:'100%',maxWidth:640,alignSelf:'center'}}>{controls}</View>}
    <TopBar>
      {back && <TopBtn name="back" label={t('Back')} onPress={() => navigation.goBack()} />}
      <TopPill style={{ paddingLeft: 16 }}><T w="b" size={18} lines={1}>{title}</T></TopPill>
    </TopBar>
  </View>;
}

export function Panel({ title, children }) {
  return <View style={{ padding: 18, gap: 13, backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line }}>
    {title && <T size={18} w="b">{title}</T>}
    {children}
  </View>;
}

export function Field({ label, required, multiline, ...rest }) {
  return <View style={{ gap: 6 }}><T size={13} w="s">{label}{required ? " *" : ""}</T>
    <Input accessibilityLabel={label} multiline={multiline} style={multiline ? { height: 120, borderRadius: 16, alignItems: 'flex-start', paddingVertical: 12 } : null}
      inputStyle={multiline ? { height: 94, textAlignVertical: 'top' } : null} {...rest} /></View>;
}

export function Options({ label, required, items, value, onChange }) {
  return <View style={{ gap: 8 }}><T size={13} w="s">{label}{required ? " *" : ""}</T>
    <View style={{ flexDirection: 'row', gap: 7, flexWrap: 'wrap' }}>
      {Object.entries(items).map(([v, name]) => <Chip key={v} on={v === value} label={name} onPress={() => onChange(v)} />)}
    </View></View>;
}

export function PlaceOrCategory({ required, category, value, onChange }) {
  const [open, set] = useState(false);
  const data = useCategories();
  const list = (category ? data.list : data.locs) || [];
  const title = t(category ? 'Category' : 'Location');
  const current = list.find(c => +c.id === +value);
  const all = t(category ? 'All categories' : 'All Nepal');
  return <View style={{ gap: 6 }}>
    <T w="s" size={13}>{title}{required ? " *" : ""}</T>
    <Pressable onPress={() => set(true)} accessibilityRole="button" accessibilityLabel={title}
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
    body.append('file', { uri: asset.uri, type, name: asset.fileName || 'photo.' + type.split('/')[1] });
  }
  const result = await post('/me/upload', body, { timeout: 90000 });
  if (!result?.id) throw new Error(t('Something went wrong. Please try again.'));
  return result;
}
