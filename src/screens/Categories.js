// All categories – the website's tile style, each with its sub-categories as chips.
import React from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { usePullRefresh } from '../ui/usePullRefresh';
import { C } from '../theme';
import { getLang, t } from '../i18n';
import { useCategories } from '../data';
import { goTab } from '../nav';
import { Skel, T } from '../ui';
import { Tile } from '../ui/CategoryTiles';
import TopBar, { TopBtn, TopPill, useTopGap } from '../ui/TopBar';

const CLS = ['a1', 'a2', 'a3', 'a4'];

export default function Categories({ navigation }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width, 760) - 36;
  const cats = useCategories();
  const top = useTopGap(8);
  const pull = usePullRefresh(cats.reload, top);
  const tops = (cats.list || []).filter((c) => !+c.parent);
  const go = (id) => {
    navigation.goBack();
    setTimeout(() => goTab('listings', { cat: id, key: Date.now() }), 240);
  };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView {...pull.props} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 18, gap: 14, paddingBottom: 60, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        {!cats.list ? (
          <View style={{ gap: 14 }}>
            {[0, 1, 2].map(k => (
              <View key={k} style={{ gap: 10 }}>
                <Skel h={130} r={24} />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Skel w="30%" h={34} r={17} />
                  <Skel w="40%" h={34} r={17} />
                </View>
              </View>
            ))}
          </View>
        ) : !tops.length ? (
          <T center color={C.g}>{t('Something went wrong. Please try again.')}</T>
        ) : tops.map((c, i) => {
          const kids = cats.children(c.id);
          return (
            <View key={c.id}>
              <Tile k={CLS[i % 4]} lg={i % 4 < 2} icon={c.icon} name={c.name} desc={c.desc || (c.count ? t('%s ads', c.count) : '')} onPress={() => go(c.id)} width={W} height={130} />
              {kids.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                  {kids.map((k) => (
                    <Pressable key={k.id} onPress={() => go(k.id)} style={({ pressed }) => [{ borderRadius: 999, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 13, paddingVertical: 8 }, pressed && { opacity: 0.6 }]}>
                      <T w="m" size={13}>{k.name}</T>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
      {pull.indicator}
      <TopBar>
        <TopBtn name="back" onPress={() => navigation.goBack()} label={t('Back')} />
        <TopPill style={{ paddingLeft: 16 }}>
          <T w="b" size={18} lines={1} style={{ letterSpacing: getLang() === 'ne' ? 0 : -0.4 }}>{t('All categories')}</T>
        </TopPill>
      </TopBar>
    </View>
  );
}
