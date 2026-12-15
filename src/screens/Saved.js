// Saved ads (members: from the account; guests: kept on this phone).
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, View, useWindowDimensions } from 'react-native';
import { C } from '../theme';
import { t } from '../i18n';
import { get, post } from '../api';
import { useApp } from '../state';
import { AdCard, CardSkel, Empty, toast } from '../ui';
import Header from '../ui/Header';

export default function Saved({ navigation, route }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width, 760);
  const cols = W >= 600 ? 3 : 2;
  const cardW = Math.floor((W - 36 - (cols - 1) * 12) / cols);
  const { saved, token, toggleSaved, isSaved, lang } = useApp();
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setErr('');
    try {
      if (token) {
        const r = await post('/me/saved', {});
        setItems((r && r.cards) || []);
      } else if (saved.length) {
        const r = await get('/cards', { ids: saved.join(',') });
        setItems((r && r.items) || []);
      } else setItems([]);
    } catch (e) {
      setErr(e.message);
      setItems((x) => x || []);
    }
  }, [token, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
  }, [load]);

  const list = (items || []).filter((x) => isSaved(x.id));
  const rows = [];
  for (let i = 0; i < list.length; i += cols) rows.push({ k: 'r' + i, ads: list.slice(i, i + cols) });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title={t('Saved ads')} back={!(route && route.name && route.name.indexOf('tab_') === 0)} />
      <FlatList
        data={items ? rows : []}
        keyExtractor={(r) => r.k}
        contentContainerStyle={{ paddingBottom: 60, width: W, alignSelf: 'center', paddingTop: 4 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={C.k} />}
        renderItem={({ item: r }) => (
          <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 18, marginBottom: 12 }}>
            {r.ads.map((ad) => (
              <AdCard key={ad.id} ad={ad} width={cardW} onPress={() => navigation.navigate('Ad', { id: ad.id, card: ad })} saved onSave={async () => { await toggleSaved(ad.id); toast(t('Removed from saved')); }} />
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
            <Empty icon="heart" title={t('Your saved ads appear here.')} text={t('Tap the heart on any ad to save it.')} />
          )
        }
      />
    </View>
  );
}
