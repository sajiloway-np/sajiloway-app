// Saved ads (menu bar). Members: from the account · guests: kept on this phone. Pull down to refresh.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Platform, View, useWindowDimensions } from 'react-native';
import { usePullRefresh } from '../ui/usePullRefresh';
import { C } from '../theme';
import { getLang, t } from '../i18n';
import { get } from '../api';
import { useApp } from '../state';
import { goTab } from '../nav';
import { AdCard, CardSkel, Empty, StackBack, T, toast, useBottomGap } from '../ui';
import TopBar, { useTopGap } from '../ui/TopBar';
import { SceneBody } from '../navigator';

export default function Saved({ navigation, route }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width, 760);
  const cols = W >= 600 ? 3 : 2;
  const cardW = Math.floor((W - 36 - (cols - 1) * 12) / cols);
  const { saved, savedCards, savedError, syncSaved, token, toggleSaved, isSaved, lang } = useApp();
  const top = useTopGap(8);
  const bottom = useBottomGap(10);
  const [guest, setGuest] = useState(null);
  const ids = token ? '' : saved.join(',');
  const items = token ? savedCards || (savedError ? [] : null) : ids ? guest?.items : [];
  const err = token ? savedError : guest?.ids === ids && guest.lang === lang ? guest.error : '';
  const pending = useRef({ id: 0 });
  const load = useCallback(async (fresh = false) => {
    const current = pending.current;
    const request = ++current.id;
    try {
      if (token) {
        const synced = await syncSaved(null, fresh);
        if (request === current.id && !synced && fresh) toast(t('Something went wrong. Please try again.'));
      } else if (ids) {
        const r = await get('/cards', { ids }, { fresh });
        if (request !== current.id) return;
        if (!Array.isArray(r?.items)) throw new Error(t('Something went wrong. Please try again.'));
        setGuest({ ids, lang, items: r.items });
      }
    } catch (e) {
      if (request !== current.id) return;
      if (fresh) toast(e.message);
      if (!token) setGuest(previous => ({ ids, lang, items: previous?.items || [], error: e.message }));
    }
  }, [token, lang, syncSaved, ids]);

  useEffect(() => {
    const current = pending.current;
    load();
    return () => { current.id++; };
  }, [load]);
  const refresh = () => {
    if (!token && err) setGuest(previous => ({ ...previous, error: '' }));
    return load(true);
  };
  const pull = usePullRefresh(refresh, top);

  const list = (items || []).filter((x) => isSaved(x.id));
  const rows = [];
  for (let i = 0; i < list.length; i += cols) rows.push({ k: 'r' + i, ads: list.slice(i, i + cols) });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SceneBody>
      <FlatList
        data={items ? rows : []}
        keyExtractor={(r) => r.k}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<View style={{ paddingHorizontal: 18 }}><StackBack route={route} navigation={navigation} /></View>}
        contentContainerStyle={{ paddingTop: top, paddingBottom: bottom, width: W, alignSelf: 'center' }}
        {...pull.props}
        renderItem={({ item: r }) => (
          <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 18, marginBottom: 12 }}>
            {r.ads.map((ad) => (
              <AdCard key={ad.id} ad={ad} width={cardW} onPress={() => navigation.navigate('Ad', { id: ad.id, card: ad })} saved onSave={async () => { toast(await toggleSaved(ad.id) === null ? t('Something went wrong. Please try again.') : t('Removed from saved')); }} />
            ))}
          </View>
        )}
        ListEmptyComponent={
          !items ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 18 }}>
              {Array.from({ length: cols * 2 }).map((_, k) => <CardSkel key={k} width={cardW} />)}
            </View>
          ) : err ? (
            <Empty icon="globe" title={err} button={t('Try again')} onPress={refresh} />
          ) : (
            <Empty icon="heart" title={t('Your saved ads appear here.')} text={t('Tap the heart on any ad to save it.')} button={t('Browse all ads')} onPress={() => goTab('listings', { key: Date.now() })} />
          )
        }
      />
      </SceneBody>
      {pull.indicator}
      <TopBar twoLines heading={
        <View style={{ flexShrink: 1, alignItems: Platform.OS === 'ios' ? 'center' : 'flex-start' }}>
          <T w="b" size={17} lines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flexShrink: 1, letterSpacing: getLang() === 'ne' ? 0 : -0.5 }}>{t('Saved ads')}</T>
          {list.length ? <T size={11.5} color={C.g}>{t('%s ads', list.length)}</T> : null}
        </View>
      } />
    </View>
  );
}
