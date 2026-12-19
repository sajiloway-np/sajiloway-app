import { useEffect, useLayoutEffect, useRef } from 'react';
import { ActionSheetIOS, Alert, Keyboard, Platform } from 'react-native';
import { getLang, t } from '../i18n';
import { C, getScheme } from '../theme';

// Labels are already translated. The caller keeps its own bottom sheet on
// Android and web, sharing the choices and the selection callback.
export function showIOSChoices({ title, choices, value, onSelect }) {
  if (Platform.OS !== 'ios') return false;
  Keyboard.dismiss();
  const options = choices.map(([key, label]) => key === value ? '✓ ' + label : label);
  ActionSheetIOS.showActionSheetWithOptions({
    title,
    options: [...options, t('Cancel')],
    cancelButtonIndex: options.length,
    userInterfaceStyle: getScheme(),
    // Use the dark brand ink on a light system surface for readable contrast.
    tintColor: getScheme() === 'dark' ? C.y : C.yInk,
    cancelButtonTintColor: C.k,
  }, index => {
    if (choices[index]) onSelect(choices[index][0]);
  });
  return true;
}

// Keep the existing inline confirmation on web. If a refresh invalidates an
// action or removes its row while a system dialog is open, ignore its answer.
export function useNativeConfirmation(request, onConfirm, onClose) {
  const native = Platform.OS === 'ios' || Platform.OS === 'android';
  const current = useRef(null);
  useLayoutEffect(() => {
    current.current = { request, onConfirm, onClose };
    return () => { current.current = null; };
  });
  useEffect(() => {
    if (!native || !request) return;
    const answer = accepted => {
      const active = current.current;
      if (active?.request !== request) return;
      current.current = null;
      active.onClose();
      if (accepted) active.onConfirm();
    };
    Keyboard.dismiss();
    Alert.alert(request.question, undefined, [
      { text: t('Cancel'), style: 'cancel', onPress: () => answer(false) },
      { text: getLang() === 'ne' ? 'पुष्टि गर्नुहोस्' : 'Confirm',
        style: request.destructive ? 'destructive' : 'default', onPress: () => answer(true) },
    ], { userInterfaceStyle: getScheme() === 'dark' ? 'dark' : 'light', cancelable: true, onDismiss: () => answer(false) });
  }, [native, request]);
  return native;
}
