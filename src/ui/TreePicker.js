// Pick a category (with its sub-categories) or a place (province → city → area), in a pop-up.
import { useTapAction } from '../haptics';
import React, { useState } from 'react';
import { View } from 'react-native';
import Pressable from './Pressable';
import { C } from '../theme';
import { getLang, t } from '../i18n';
import { Icon, Input, T } from './index';
import Sheet from './Sheet';

const PAGE_SIZE = 60;

function Row({ children, onPress, selected = undefined }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={selected === undefined ? undefined : { selected }} onPress={onPress} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderBottomWidth: 1, borderBottomColor: C.line }, pressed && { opacity: 0.6 }]}>
      {children}
    </Pressable>
  );
}

export default function TreePicker({ open, onClose, onDismiss = undefined, title, all, roots, childrenOf, value, onPick, searchable, placeholder }) {
  const [path, setPath] = useState([]);
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const ne = getLang() === 'ne';
  // Keep the current list during the closing animation. Reset before the
  // first visible frame next time, including a reopen during dismissal.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setPath([]);
      setQ('');
    }
  }
  const cur = path[path.length - 1];
  const query = q.trim().toLowerCase();
  function search(text) {
    setQ(text);
    setLimit(PAGE_SIZE);
  }
  const goBack = () => {
    if (q) setQ('');
    if (query) return;
    if (cur) setPath(previous => previous.slice(0, -1));
    else onClose();
  };
  const back = useTapAction(goBack);
  const matches = query ? (searchable || []).filter(x => x.name.toLowerCase().includes(query)) : null;
  const list = matches ? matches.slice(0, limit) : cur ? childrenOf(cur.id) : roots;
  return (
    <Sheet open={open} onClose={onClose} onDismiss={onDismiss} onBack={goBack} title={cur ? cur.name : title} scrollKey={cur?.id} tall>
      {searchable ? <Input icon="search" placeholder={placeholder} value={q} onChangeText={search}
        style={{ marginBottom: 8 }} autoCorrect={false} clearButtonMode="while-editing" /> : null}
      {cur && !query ? (
        <Row onPress={back}>
          <Icon name="back" size={18} color={C.g} />
          <T w="m" color={C.g} style={{ flex: 1 }}>{t('Back')}</T>
        </Row>
      ) : null}
      {!query ? (
        <Row selected={cur ? +value === +cur.id : !value} onPress={() => onPick(cur || null)}>
          <T w="s" style={{ flex: 1 }}>{cur ? t('All of %s', cur.name) : all}</T>
          {(cur ? +value === +cur.id : !value) ? <Icon name="check" size={20} width={2.2} /> : null}
        </Row>
      ) : null}
      {list.map((x) => {
        const branch = !query && childrenOf(x.id).length > 0;
        return (
          <Row key={x.id} selected={+value === +x.id} onPress={() => (branch ? setPath(path.concat([x])) : onPick(x))}>
            {x.icon ? (
              <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: C.ySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={x.icon} size={18} />
              </View>
            ) : null}
            <T w="m" style={{ flex: 1 }}>{x.name}</T>
            {+value === +x.id ? <Icon name="check" size={20} width={2.2} /> : null}
            {branch ? <Icon name="next" size={18} color={C.g} /> : null}
          </Row>
        );
      })}
      {matches?.length === 0 && (
        <T center color={C.g} accessibilityLiveRegion="polite" style={{ marginTop: 12 }}>
          {ne ? 'कुनै नतिजा भेटिएन।' : 'No results found.'}
        </T>
      )}
      {matches && matches.length > limit && (
        <Row onPress={() => setLimit(n => n + PAGE_SIZE)}>
          <T w="s" center style={{ flex: 1 }}>{ne ? 'थप देखाउनुहोस्' : 'Show more'}</T>
        </Row>
      )}
    </Sheet>
  );
}
