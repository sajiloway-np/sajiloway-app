// All categories with their sub-categories.
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { C } from '../theme';
import { t } from '../i18n';
import { useCategories } from '../data';
import { goTab } from '../nav';
import { Card, Icon, Loading, T } from '../ui';
import Header from '../ui/Header';

export default function Categories({ navigation }) {
  const cats = useCategories();
  const tops = (cats.list || []).filter((c) => !+c.parent);
  const go = (id) => goTab('search', { cat: id, key: Date.now() });
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title={t('All categories')} />
      {!cats.list ? (
        <Loading />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 4, gap: 12, paddingBottom: 60, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
          {tops.map((c) => {
            const kids = cats.children(c.id);
            return (
              <Card key={c.id} pad={6}>
                <Pressable style={s.head} onPress={() => go(c.id)} accessibilityRole="button">
                  <View style={s.ic}>
                    <Icon name={c.icon || 'grid'} size={24} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <T w="b" size={16}>{c.name}</T>
                    {c.count ? <T size={12.5} color={C.g}>{t('%s ads', c.count)}</T> : null}
                  </View>
                  <Icon name="next" size={18} color={C.g3} />
                </Pressable>
                {kids.length ? (
                  <View style={s.kids}>
                    {kids.map((k) => (
                      <Pressable key={k.id} onPress={() => go(k.id)} style={({ pressed }) => [s.kid, pressed && { backgroundColor: C.soft }]}>
                        <T w="m" size={13.5}>{k.name}</T>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </Card>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 },
  ic: { width: 46, height: 46, borderRadius: 16, backgroundColor: C.y, alignItems: 'center', justifyContent: 'center' },
  kids: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 10, paddingBottom: 12 },
  kid: { borderRadius: 999, borderWidth: 1, borderColor: C.line, paddingHorizontal: 13, paddingVertical: 7 },
});
