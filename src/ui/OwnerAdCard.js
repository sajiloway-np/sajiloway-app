import React, { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import Pressable from './Pressable';
import { currentSession, del, post } from '../api';
import { t } from '../i18n';
import { useApp } from '../state';
import { C, themed } from '../theme';
import { AdPhoto, Button, Icon, T, toast } from './index';
import { useNativeConfirmation } from './systemDialogs';

const styles = themed(c => ({
  card: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 21, padding: 12, gap: 11 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 84, aspectRatio: 4 / 3, borderRadius: 14, overflow: 'hidden' },
  details: { flex: 1, minWidth: 0, gap: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4, alignItems: 'center' },
  tag: { maxWidth: '100%', minHeight: 24, flexDirection: 'row', gap: 5, paddingHorizontal: 9, paddingVertical: 3,
    borderRadius: 16, alignItems: 'center', backgroundColor: c.soft },
  id: { backgroundColor: c.scheme === 'dark' ? c.tile : '#fffdf3', borderStyle: 'dashed', borderWidth: 1, borderColor: c.scheme === 'dark' ? c.g2 : '#cfcab8' },
  dot: { width: 6, height: 6, borderRadius: 3 },
  pill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', maxWidth: '100%',
    backgroundColor: c.scheme === 'dark' ? c.soft : '#f4f3ee', borderRadius: 24, minHeight: 34, gap: 5, paddingHorizontal: 10, paddingVertical: 5 },
  yellow: { backgroundColor: c.ySoft },
  red: { backgroundColor: c.scheme === 'dark' ? '#432221' : '#fde8e6' },
  green: { backgroundColor: c.scheme === 'dark' ? '#193524' : '#e9f6ec' },
  confirmation: { padding: 12, borderRadius: 15, backgroundColor: c.bg, gap: 10 },
}));

function Pill({ icon, title, label = undefined, tone = undefined, onPress, disabled }) {
  const s = styles();
  const color = tone === 'red' ? (C.scheme === 'dark' ? '#ff958d' : '#a1271e') : C.k;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label || title} disabled={disabled} onPress={onPress}
      style={state => [s.pill, s[tone], 'hovered' in state && state.hovered && { backgroundColor: tone === 'red'
        ? (C.scheme === 'dark' ? '#532724' : '#fbd5d1') : C.ySoft2 },
        state.pressed && { transform: [{ scale: 0.96 }] }, disabled && { opacity: 0.55 }]}>
      <Icon name={icon} size={15} color={color} width={1.8} />
      <T size={13} w="m" color={color} style={{ flexShrink: 1 }}>{title}</T>
    </Pressable>
  );
}

function AdId({ id, ne }) {
  const s = styles();
  const [manual, setManual] = useState(false);
  const canCopy = !manual && (Platform.OS !== 'web' || (typeof navigator !== 'undefined' && !!navigator.clipboard?.writeText));
  const copy = async () => {
    try {
      if (Platform.OS === 'web') await navigator.clipboard.writeText(String(id));
      else if (!await require('expo-clipboard').setStringAsync(String(id))) throw new Error('Copy failed');
      toast((ne ? 'कपी भयो' : 'Copied') + ' · ID ' + id);
    } catch {
      // Leave the ID selectable if the system clipboard is unavailable.
      setManual(true);
      toast(ne ? 'आईडी कपी हुन सकेन।' : 'Could not copy the ad ID.');
    }
  };
  return <Pressable accessibilityRole={canCopy ? 'button' : 'text'} disabled={!canCopy} onPress={copy}
    accessibilityLabel={canCopy ? (ne ? 'आईडी कपी गर्नुहोस् ' : 'Copy ad ID ') + id : undefined}
    style={state => [s.tag, s.id, 'hovered' in state && state.hovered && canCopy && s.yellow,
      state.pressed && { opacity: 0.85 }]}>
    <T size={11.5} w="s" selectable={!canCopy} color={C.scheme === 'dark' ? C.k : '#4a4636'}>ID {id}</T>
  </Pressable>;
}

export default function OwnerAdCard({ row: r, navigation, onChanged }) {
  const { lang, me, memberOptions, token } = useApp();
  const ne = lang === 'ne';
  const s = styles();
  const [packages, showPackages] = useState(false);
  const [pendingAction, ask] = useState(null);
  const [error, fail] = useState('');
  const [busy, wait] = useState(false);
  const inFlight = useRef(false);
  const live = r.status === 'publish';
  const sold = !!(r.so || r.sold);
  const pending = r.status === 'pending';
  const rejected = r.status === 'umc_rejected';
  const requesting = r.promo?.status === 'requested';
  const canFeature = (live || pending) && !sold && !r.promo && !r.f && !!memberOptions?.feature?.length;
  // Pull-to-refresh can change the available actions while a question is open.
  const confirm = pendingAction && (
    pendingAction.action === 'delete' ||
    (pendingAction.action === 'feature' && canFeature && memberOptions.feature.some(o => o.key === pendingAction.type)) ||
    (pendingAction.action === 'sold' && live && !sold) ||
    (pendingAction.action === 'offline' && live && sold)
  ) ? pendingAction : null;
  const seller = r.seller || me?.me?.name;
  const edit = rejected || r.status === 'umc_expired' ? (ne ? 'सम्पादन गरी फेरि राख्नुहोस्' : 'Edit and repost')
    : r.status === 'draft' ? (ne ? 'जारी राख्नुहोस्' : 'Continue draft') : (ne ? 'सम्पादन' : 'Edit');
  const status = r.so || (live && sold ? (ne ? 'बिक्री भयो' : 'Sold') : r.sl);
  const statusStyle = live && !sold ? s.green : pending ? s.yellow : rejected ? s.red : null;
  const dot = live && !sold ? C.green : pending ? '#d8a400' : rejected ? C.red : C.g2;

  function prompt(action, question, type) {
    showPackages(false);
    fail('');
    ask({ action, question, type, destructive: action === 'delete' });
  }
  async function submit() {
    if (!confirm || inFlight.current || !currentSession(token)) return;
    inFlight.current = true;
    wait(true);
    fail('');
    try {
      const path = '/me/ads/' + r.id;
      const { action, type } = confirm;
      const result = action === 'delete' ? await del(path) : await post(path + '/' + action, type ? { type } : {});
      if (!currentSession(token)) return;
      ask(null);
      toast(result.msg);
      onChanged(result.row);
    } catch (e) {
      fail(e.message || t('Something went wrong. Please try again.'));
    } finally {
      inFlight.current = false;
      wait(false);
    }
  }

  const nativeConfirm = useNativeConfirmation(confirm, submit, () => ask(null));
  const actionError = !!error && <T size={13} color={C.red} accessibilityRole="alert">{error}</T>;
  return (
    <View style={s.card} testID={'owner-ad-' + r.id}>
      <View style={s.summary}>
        <AdPhoto uri={r.img} rk={String(r.id)} style={s.thumb} />
        <View style={s.details}>
          <View style={s.wrap}>
            <AdId id={r.id} ne={ne} />
            {!!status && <View style={[s.tag, statusStyle]}>
              <View style={[s.dot, { backgroundColor: dot }]} />
              <T size={11.5} w="m" style={{ flexShrink: 1 }}>{status}</T>
            </View>}
            {!!(r.f || r.promo) && <View style={[s.tag, s.yellow]}>
              <Icon name="star" size={12} color={C.k} />
              <T size={11.5} style={{ flexShrink: 1 }}>{requesting ? (ne ? 'अनुरोध पठाइयो' : 'Feature requested')
                : (ne ? 'विशेष' : 'Featured')}</T>
            </View>}
          </View>
          <T size={16} w="m" lines={1}>{r.t}</T>
          <View style={s.meta}>
            <T w="b" size={16}>{r.p || '—'}</T>
            {!!r.c && <T size={12.5} color={C.g}>{r.c}</T>}
            {!!r.l && <T size={12.5} color={C.g}>{r.l}</T>}
            {!!(r.d || r.date) && <T size={12.5} color={C.g}>{r.d || r.date}</T>}
            {live && r.views != null && <T size={12.5} color={C.g}>{r.views} {ne ? 'भ्यू (३० दिन)' : 'views (30 days)'}</T>}
            {!!seller && <T size={12.5} color={C.g}>{ne ? 'विक्रेता' : 'Seller'}: {seller}</T>}
          </View>
        </View>
      </View>
      {!!r.reason && <T size={13} color={C.red}>{r.reason}</T>}
      {!!r.note && <T size={13} color={C.g}>{r.note}</T>}
      <View style={s.wrap}>
        {live && <Pill icon="eye" title={ne ? 'हेर्नुहोस्' : 'View'} label={ne ? 'विज्ञापन हेर्नुहोस्' : 'View ad'}
          disabled={busy} onPress={() => navigation.push('Ad', { id: r.id })} />}
        {r.status !== 'umc_archived' && <Pill icon="edit" title={edit} label={edit === 'Edit' ? 'Edit ad' : edit}
          disabled={busy} onPress={() => navigation.push('PostAd', { draft: r.id })} />}
        {canFeature && <Pill icon="star" tone="yellow" title={ne ? 'विशेष' : 'Feature'} label={ne ? 'विशेष बनाउनुहोस्' : 'Feature ad'}
          disabled={busy} onPress={() => { ask(null); fail(''); showPackages(!packages); }} />}
        {live && !sold && <Pill icon="check" title={ne ? 'बिक्री भयो' : 'Mark as sold'} disabled={busy}
          onPress={() => prompt('sold', ne ? 'यो विज्ञापन बिक्री वा बन्द भएको चिन्ह लगाउने?' : 'Mark this ad as sold or closed?')} />}
        {live && sold && <Pill icon="off" title={ne ? 'अफलाइन राख्नुहोस्' : 'Take offline'} disabled={busy}
          onPress={() => prompt('offline', ne ? 'यो विज्ञापन अहिले नै हटाएर म्याद सकिएकोमा सार्ने?' : 'Hide this sold ad now and move it to Expired?')} />}
        {live && !!(r.cmNew || r.cmAll) && <Pill icon="chat" title={(ne ? 'टिप्पणी' : 'Comments') + ' (' + (r.cmNew || r.cmAll) + ')'}
          tone={r.cmNew ? 'yellow' : undefined} disabled={busy} onPress={() => navigation.push('Account', { section: 'comments', ad: r.id })} />}
        <Pill icon="trash" tone="red" title={ne ? 'हटाउनुहोस्' : 'Delete'} label={ne ? 'विज्ञापन हटाउनुहोस्' : 'Delete ad'}
          disabled={busy} onPress={() => prompt('delete', ne ? 'यो विज्ञापन हटाउने? यसलाई फिर्ता ल्याउन सकिँदैन।' : 'Delete this ad? This cannot be undone.')} />
      </View>
      {packages && canFeature && memberOptions.feature.map(option => {
        const title = [option.title, option.priceText, option.daysText, option.where].filter(Boolean).join(' · ');
        return <Pill key={option.key} icon="star" title={title} disabled={busy}
          onPress={() => prompt('feature', (ne ? 'विशेष स्थानको अनुरोध गर्ने? ' : 'Request this placement? ') + title, option.key)} />;
      })}
      {nativeConfirm && actionError}
      {!nativeConfirm && confirm && <View style={s.confirmation}>
        <T w="s" size={14}>{confirm.question}</T>
        {actionError}
        <View style={s.wrap}>
          <Button small full={false} title={ne ? 'पुष्टि गर्नुहोस्' : 'Confirm'} busy={busy} onPress={submit} />
          <Button small full={false} kind="g" title={t('Cancel')} disabled={busy} onPress={() => ask(null)} />
        </View>
      </View>}
    </View>
  );
}
