// Saved ads (menu bar). Members: from the account · guests: kept on this phone. Pull down to refresh.
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, View, useWindowDimensions } from 'react-native';
import { C } from '../theme';
import { getLang, t } from '../i18n';
import { get } from '../api';
import { useApp } from '../state';
import { goTab } from '../nav';
import { AdCard, CardSkel, Empty, StackBack, T, toast, useBottomGap } from '../ui';
import TopBar, { TopBtn, TopPill, useTopGap } from '../ui/TopBar';
import { SceneBody } from '../navigator';

export default function Saved({ navigation, route, active = true }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width, 760);
  const cols = W >= 600 ? 3 : 2;
  const cardW = Math.floor((W - 36 - (cols - 1) * 12) / cols);
  const { saved, savedCards, savedError, syncSaved, token, toggleSaved, isSaved, lang } = useApp();
  const top = useTopGap(8);
  const bottom = useBottomGap(10);
  const [guest, setItems] = useState(null);
  const [guestError, setErr] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const items = token ? savedCards || (savedError ? [] : null) : guest;
  const err = token ? savedError : guestError;
  const load = useCallback(async () => {
    setErr('');
    try {
      if (token) {
        await syncSaved();
      } else if (saved.length) {
        const r = await get('/cards', { ids: saved.join(',') });
        setItems((r && r.items) || []);
      } else setItems([]);
    } catch (e) {
      setErr(e.message);
      setItems((x) => x || []);
    }
  }, [token, lang, syncSaved, token ? '' : saved.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
  }, [load]);

  useEffect(()=>{
    if (!active || !token) return;
    let running=false;
    const timer=setInterval(async()=>{
      if (running || (typeof document!=='undefined' && document.hidden)) return;
      running=true;
      try {
        const result=await get('/me/saved',{ids_only:1});
        if (result.ids.join(',')!==saved.join(',')) await syncSaved();
      } catch { /* Older plugins refresh on focus. */ }
      finally { running=false; }
    },5000);
    return ()=>clearInterval(timer);
  },[active,token,syncSaved,saved]);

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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={C.k} progressViewOffset={top} />}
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
            <Empty icon="globe" title={err} button={t('Try again')} onPress={load} />
          ) : (
            <Empty icon="heart" title={t('Your saved ads appear here.')} text={t('Tap the heart on any ad to save it.')} button={t('Browse all ads')} onPress={() => goTab('listings', { key: Date.now() })} />
          )
        }
      />
      </SceneBody>
      <TopBar>
        <TopPill style={{ paddingLeft: 16, paddingVertical: 4 }}>
          <View style={{ flexShrink: 1 }}>
            <T w="b" size={17} lines={1} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.5 }}>{t('Saved ads')}</T>
            {list.length ? <T size={11.5} color={C.g}>{t('%s ads', list.length)}</T> : null}
          </View>
        </TopPill>
      </TopBar>
    </View>
  );
}
