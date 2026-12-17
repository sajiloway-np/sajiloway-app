// Search pop-up (from the search button in the header): results appear inside the pop-up while you type –
// matching categories, places and ads. Tap an ad to open it; nothing jumps to another page.
import { useSheetScroll } from '../navigator';
import { usePullRefresh } from '../ui/usePullRefresh';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { C, getScheme } from '../theme';
import { ff } from '../fonts';
import { getLang, t } from '../i18n';
import { fetchShared } from '../cache';
import { useCategories } from '../data';
import * as store from '../storage';
import { AdCard, CardSkel, Chip, Icon, Skel, T } from '../ui';

const POPULAR = ['Car', 'Flat', 'Scooter', 'iPhone', 'Land', 'Job'];

export default function SearchPop({ navigation }) {
  const sheetScroll = useSheetScroll();
  const { width } = useWindowDimensions();
  const W = Math.min(width, 760);
  const cats = useCategories();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(null);
  const [ads, setAds] = useState(null);
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState([]);
  const input = useRef(null);
  const req = useRef(0);
  const search = useRef(null);

  useEffect(() => {
    store.get('recent_q', []).then(setRecent);
    const id = setTimeout(() => input.current && input.current.focus && input.current.focus(), 350);
    return () => clearTimeout(id);
  }, []);

  async function load(params, fresh = false) {
    const id = ++req.current;
    search.current = params;
    if (!fresh) setBusy(true);
    try {
      const r = await fetchShared('/listings', params, { persist: false, fresh });
      if (id === req.current) setAds(r.items || []);
    } catch (e) {
      if (id !== req.current) return;
      if (fresh) throw e;
      setAds([]);
    } finally {
      if (id === req.current) setBusy(false);
    }
  }

  // Keep the last search, including a selected place, for a deliberate pull.
  const pull = usePullRefresh(() => Promise.all([
    cats.reload(),
    search.current && load(search.current, true),
  ]), 98);

  // Results while typing (a short pause first, so we don't ask the website on every letter).
  useEffect(() => {
    const word = q.trim();
    const id = ++req.current;
    if (word.length < 2 && !cat) {
      search.current = null;
      setAds(null);
      setBusy(false);
      return;
    }
    setBusy(true);
    const params = { q: word, cat: cat ? cat.id : '', per_page: 12, sort: 'new' };
    search.current = params;
    const timer = setTimeout(() => {
      if (req.current === id) load(params);
    }, 300);
    return () => clearTimeout(timer);
  }, [q, cat, getLang()]); // eslint-disable-line react-hooks/exhaustive-deps

  const word = q.trim().toLowerCase();
  const catHits = useMemo(() => (word.length < 2 ? [] : (cats.list || []).filter((c) => c.name.toLowerCase().indexOf(word) > -1).slice(0, 6)), [word, cats.list]);
  const placeHits = useMemo(() => (word.length < 2 ? [] : (cats.locs || []).filter((l) => +l.parent && l.name.toLowerCase().indexOf(word) > -1).slice(0, 4)), [word, cats.locs]);
  const tops = (cats.list || []).filter((c) => !+c.parent);

  const remember = (w) => {
    w = (w || '').trim();
    if (w.length < 2) return;
    const next = [w].concat(recent.filter((x) => x.toLowerCase() !== w.toLowerCase())).slice(0, 8);
    setRecent(next);
    store.set('recent_q', next);
  };
  const openAd = (ad) => {
    remember(q);
    Keyboard.dismiss();
    navigation.push('Ad', { id: ad.id, card: ad });
  };
  const cardW = Math.floor((W - 40 - 12) / 2);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: 34, paddingHorizontal: 16 }}>
        <View style={[s.bar, { backgroundColor: C.card, borderColor: C.line }]}>
          <Icon name="search" size={20} color={C.g2} />
          <TextInput
            ref={input}
            value={q}
            onChangeText={setQ}
            placeholder={t('What are you looking for?')}
            placeholderTextColor={C.g3}
            returnKeyType="search"
            onSubmitEditing={() => remember(q)}
            autoCorrect={false}
            keyboardAppearance={getScheme()}
            selectionColor={C.k}
            style={[s.input, { color: C.k, fontFamily: ff('r') }, Platform.OS === 'web' && { outlineStyle: 'none' }]}
          />
          {q ? (
            <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel={t('Clear all')}>
              <Icon name="close" size={18} color={C.g} />
            </Pressable>
          ) : null}
        </View>
        {cat ? (
          <View style={{ flexDirection: 'row', marginTop: 10 }}>
            <Chip label={cat.name} on onClear onPress={() => setCat(null)} />
          </View>
        ) : null}
      </View>

      <ScrollView {...sheetScroll} {...pull.props} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        {!word && !cat ? (
          <>
            {recent.length ? (
              <View style={{ marginBottom: 22 }}>
                <View style={s.head}>
                  <T w="b" size={16} style={{ flex: 1 }}>{t('Recent searches')}</T>
                  <Pressable onPress={() => { setRecent([]); store.set('recent_q', []); }} hitSlop={8}>
                    <T w="s" size={13} color={C.g}>{t('Clear all')}</T>
                  </Pressable>
                </View>
                <View style={s.wrap}>
                  {recent.map((r) => (
                    <Chip key={r} icon="clock" label={r} kind="soft" onPress={() => setQ(r)} />
                  ))}
                </View>
              </View>
            ) : null}
            <T w="b" size={16} style={{ marginBottom: 10 }}>{t('Popular searches')}</T>
            <View style={s.wrap}>
              {POPULAR.map((p) => (
                <Chip key={p} icon="search" label={t(p)} kind="soft" onPress={() => setQ(t(p))} />
              ))}
            </View>
            <T w="b" size={16} style={{ marginTop: 22, marginBottom: 10 }}>{t('Browse categories')}</T>
            <View style={s.wrap}>
              {!cats.list && [95, 118, 86, 124].map(w => <Skel key={w} w={w} h={38} r={19} />)}
              {tops.map((c) => (
                <Chip key={c.id} icon={c.icon} label={c.name} onPress={() => setCat(c)} />
              ))}
            </View>
          </>
        ) : (
          <>
            {catHits.length ? (
              <View style={{ marginBottom: 18 }}>
                <T w="b" size={15} color={C.g} style={{ marginBottom: 8 }}>{t('Categories')}</T>
                <View style={s.wrap}>
                  {catHits.map((c) => (
                    <Chip key={c.id} icon={c.icon || 'grid'} label={c.name} onPress={() => { setCat(c); setQ(''); }} />
                  ))}
                </View>
              </View>
            ) : null}
            {placeHits.length ? (
              <View style={{ marginBottom: 18 }}>
                <T w="b" size={15} color={C.g} style={{ marginBottom: 8 }}>{t('Places')}</T>
                <View style={s.wrap}>
                  {placeHits.map((l) => (
                    <Chip key={l.id} icon="pin" label={l.name} onPress={() => load({ loc: l.id, per_page: 12, sort: 'new' })} />
                  ))}
                </View>
              </View>
            ) : null}
            <T w="b" size={15} color={C.g} style={{ marginBottom: 10 }}>{t('Ads')}</T>
            {busy ? (
              <View style={s.grid}>
                {[0, 1, 2, 3].map((k) => <CardSkel key={k} width={cardW} />)}
              </View>
            ) : ads && ads.length ? (
              <View style={s.grid}>
                {ads.map((ad) => (
                  <AdCard key={ad.id} ad={ad} width={cardW} onPress={() => openAd(ad)} />
                ))}
              </View>
            ) : ads ? (
              <View style={[s.none, { backgroundColor: C.card, borderColor: C.line }]}>
                <T w="s" size={15} center>{t('No ads found')}</T>
                <T size={13.5} color={C.g} center style={{ marginTop: 4 }}>{t('Try another word or a category.')}</T>
              </View>
            ) : (
              <T size={14} color={C.g}>{t('Keep typing…')}</T>
            )}
          </>
        )}
      </ScrollView>
      {pull.indicator}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { height: 58, borderRadius: 999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18 },
  input: { flex: 1, height: '100%', fontSize: 16 },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  none: { borderRadius: 22, borderWidth: 1, padding: 22 },
});
