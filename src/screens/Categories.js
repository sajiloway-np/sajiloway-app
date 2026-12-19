// All categories – the website's tile style, each with its sub-categories as chips.
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import Pressable from '../ui/Pressable';
import { usePullRefresh } from '../ui/usePullRefresh';
import { C } from '../theme';
import { getLang, t } from '../i18n';
import { useCategories } from '../data';
import { goTab } from '../nav';
import { Skel, T } from '../ui';
import { Tile } from '../ui/CategoryTiles';
import TopBar, { useTopGap } from '../ui/TopBar';

const CLS = ['a1', 'a2', 'a3', 'a4'];

export default function Categories({ navigation }) {
  const insets = useSafeAreaInsets();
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
      <ScrollView {...pull.props} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 18, gap: 14, paddingBottom: Math.max(60, insets.bottom + 20), width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        {!cats.list ? (
          <View style={{ gap: 14 }}>
            {[0, 1, 2].map(k => <Skel key={k} h={130} r={24} />)}
          </View>
        ) : !tops.length ? (
          <T center color={C.g}>{t('Something went wrong. Please try again.')}</T>
        ) : tops.map((c, i) => {
          // The directory includes a third level, e.g. Property → Residential → Apartments.
          const kids = cats.children(c.id).flatMap(child => [child, ...cats.children(child.id)]);
          return (
            <View key={c.id}>
              <Tile k={CLS[i % 4]} lg={i % 4 < 2} icon={c.icon} name={c.name} desc={c.desc || (c.count ? t('%s ads', c.count) : '')} onPress={() => go(c.id)} width={W} height={130} />
              {kids.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                  {kids.map((k) => (
                    <Pressable key={k.id} accessibilityRole="button" onPress={() => go(k.id)} style={({ pressed }) => [{ maxWidth: '100%', borderRadius: 999, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 13, paddingVertical: 8 }, pressed && { opacity: 0.6 }]}>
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
      <TopBar onBack={() => navigation.goBack()} heading={
        <T w="b" size={18} lines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flexShrink: 1, letterSpacing: getLang() === 'ne' ? 0 : -0.4 }}>{t('All categories')}</T>
      } />
    </View>
  );
}
