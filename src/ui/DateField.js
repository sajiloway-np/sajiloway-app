import React, { useState } from 'react';
import { Appearance, Keyboard, Platform, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { getLang, t } from '../i18n';
import { C, getScheme, R } from '../theme';
import { Input, T } from './index';
import Pressable from './Pressable';

// The API stores calendar dates and wall-clock times, not UTC timestamps.
const pad = n => String(n).padStart(2, '0');
function format(date, mode) {
  if (mode === 'time') return pad(date.getHours()) + ':' + pad(date.getMinutes());
  return [String(date.getFullYear()).padStart(4, '0'), pad(date.getMonth()+1), pad(date.getDate())].join('-');
}

function initial(value, mode) {
  const date = new Date();
  if (!value) return date;
  if (mode === 'time') {
    const [h, m] = value.split(':').map(Number);
    date.setHours(h, m, 0, 0);
  } else {
    const [y, m, d] = value.split('-').map(Number);
    date.setHours(12, 0, 0, 0);
    date.setFullYear(y, m-1, d);
  }
  return format(date, mode) === value ? date : new Date();
}

// One full-width iOS picker serves both ends of a range, even inside a sheet.
export default function DateField({ fields, mode = 'date' }) {
  const range = fields.length > 1;
  const pickerMode = mode === 'time' ? 'time' : 'date';
  const [active, setActive] = useState(null);
  const [manual, setManual] = useState(Platform.OS === 'web');
  const clear = getLang() === 'ne' ? 'हटाउनुहोस्' : 'Clear';

  function open(index) {
    Keyboard.dismiss();
    const field = fields[index];
    const value = initial(field.value, pickerMode);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        mode: pickerMode, value,
        // Android uses the device theme for this dialog, even with an app-only theme override.
        positiveButton: { label: t('Done'), textColor: Appearance.getColorScheme() === 'dark' ? C.y : C.yInk },
        negativeButton: { label: t('Cancel') },
        neutralButton: field.value ? { label: clear } : undefined,
        onValueChange: (_, date) => field.onChangeText(format(date, pickerMode)),
        onNeutralButtonPress: () => field.onChangeText(''),
        onError: () => setManual(true),
      });
    } else {
      setActive(active?.index === index ? null : { index, value });
    }
  }

  function renderField(field, index) {
    const selected = active?.index === index;
    const input = <Input accessibilityLabel={field.accessibilityLabel || field.label} value={field.value}
      onChangeText={field.onChangeText} editable={manual}
      placeholder={pickerMode === 'date' ? 'YYYY-MM-DD' : manual ? '' : 'HH:mm'}
      maxLength={range ? 10 : undefined} style={range ? { paddingHorizontal: 10, height: 44 } : null}
      inputStyle={range ? { fontSize: 14 } : null} />;
    return <View key={index} style={range ? { flex: 1, gap: 5 } : { gap: 6 }}>
      <T size={13} w={range ? 'r' : 's'}>{field.label}</T>
      {manual ? input : <Pressable accessibilityRole="button" accessibilityLabel={field.label}
        accessibilityValue={{ text: field.value }} accessibilityState={{ expanded: selected }}
        onPress={() => open(index)} style={{ borderRadius: R.pill }}>
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {input}
        </View>
      </Pressable>}
    </View>;
  }

  const field = active && fields[active.index];
  const finish = value => {
    if (value !== field.value) field.onChangeText(value);
    setActive(null);
  };
  return <>
    {range ? <View style={{ flexDirection: 'row', gap: 10 }}>{fields.map(renderField)}</View> : renderField(fields[0], 0)}
    {field && <View onAccessibilityEscape={() => setActive(null)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <T size={13} w="s" style={{ flexShrink: 1 }}>{field.label}</T>
        {!!field.value && <Pressable accessibilityRole="button" onPress={() => finish('')} style={{ padding: 10 }}>
          <T size={14}>{clear}</T>
        </Pressable>}
        <Pressable accessibilityRole="button" onPress={() => finish(format(active.value, pickerMode))}
          style={{ borderRadius: R.pill, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.y }}>
          <T size={14} w="s" color={C.yInk}>{t('Done')}</T>
        </Pressable>
      </View>
      <DateTimePicker key={active.index} value={active.value} mode={pickerMode}
        style={{ alignSelf: 'center', maxWidth: '100%' }}
        display={pickerMode === 'date' ? 'inline' : 'spinner'} accentColor={C.y}
        textColor={C.k} themeVariant={getScheme() === 'dark' ? 'dark' : 'light'}
        onValueChange={(_, value) => {
          setActive({ index: active.index, value });
          field.onChangeText(format(value, pickerMode));
        }} />
    </View>}
  </>;
}
