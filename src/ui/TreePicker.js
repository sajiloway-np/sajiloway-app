// Pick a category (with its sub-categories) or a place (province → city → area), in a pop-up.
import React, { useState } from 'react';
import { View } from 'react-native';
import Pressable from './Pressable';
import { C } from '../theme';
import { t } from '../i18n';
import { Icon, Input, T } from './index';
import Sheet from './Sheet';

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
  const goBack = () => {
    if (q) setQ('');
    else if (cur) setPath(previous => previous.slice(0, -1));
    else onClose();
  };
  const list = q.trim() ? (searchable || []).filter((x) => x.name.toLowerCase().indexOf(q.trim().toLowerCase()) > -1).slice(0, 60) : cur ? childrenOf(cur.id) : roots;
  return (
    <Sheet open={open} onClose={onClose} onDismiss={onDismiss} onBack={goBack} title={cur ? cur.name : title} tall>
      {searchable ? <Input icon="search" placeholder={placeholder} value={q} onChangeText={setQ} style={{ marginBottom: 8 }} autoCorrect={false} /> : null}
      {cur && !q ? (
        <Row onPress={goBack}>
          <Icon name="back" size={18} color={C.g} />
          <T w="m" color={C.g} style={{ flex: 1 }}>{t('Back')}</T>
        </Row>
      ) : null}
      {!q ? (
        <Row selected={cur ? +value === +cur.id : !value} onPress={() => onPick(cur || null)}>
          <T w="s" style={{ flex: 1 }}>{cur ? t('All of %s', cur.name) : all}</T>
          {(cur ? +value === +cur.id : !value) ? <Icon name="check" size={20} width={2.2} /> : null}
        </Row>
      ) : null}
      {list.map((x) => {
        const kids = childrenOf(x.id).length;
        return (
          <Row key={x.id} selected={+value === +x.id} onPress={() => (kids && !q ? setPath(path.concat([x])) : onPick(x))}>
            {x.icon ? (
              <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: C.ySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={x.icon} size={18} />
              </View>
            ) : null}
            <T w="m" style={{ flex: 1 }}>{x.name}</T>
            {+value === +x.id ? <Icon name="check" size={20} width={2.2} /> : null}
            {kids && !q ? <Icon name="next" size={18} color={C.g} /> : null}
          </Row>
        );
      })}
    </Sheet>
  );
}
