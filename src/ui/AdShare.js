import React, { useMemo, useState } from 'react';
import { Linking, Platform, Share, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { getLang, t } from '../i18n';
import { listingQrSvg, listingShare } from '../qrShare';
import { C } from '../theme';
import { base64 } from './Icon';
import { Button, T } from './index';
import Sheet from './Sheet';

// Mounted by Sheet on demand. Keeping the QR in the same sheet also avoids
// stacking native modals when the user opens the system share menu.
function Code({ url, ne }) {
  const { width, height } = useWindowDimensions();
  const size = Math.min(224, width - 64, Math.max(156, Math.round(height * 0.29)));
  const [failed, setFailed] = useState(false);
  const source = useMemo(() => {
    const svg = listingQrSvg(url);
    return svg ? { uri: 'data:image/svg+xml;base64,' + base64(svg) } : null;
  }, [url]);
  if (!source || failed) return <T center size={14} color={C.g}>
    {ne ? 'QR कोड उपलब्ध छैन। लिंक कपी गर्नुहोस्।' : 'QR code unavailable. Use Copy link instead.'}
  </T>;
  return <>
    <Image testID="ad-share-qr" accessible accessibilityRole="image"
      accessibilityLabel={ne ? 'यो विज्ञापनको QR कोड' : 'QR code for this ad'}
      source={source} style={{ width: size, height: size, alignSelf: 'center' }}
      contentFit="contain" transition={0} cachePolicy="memory" onError={() => setFailed(true)} />
    <T center size={14} color={C.g}>
      {ne ? 'यो विज्ञापन खोल्न फोनको क्यामेराले स्क्यान गर्नुहोस्।' : 'Scan with a phone camera to open this ad.'}
    </T>
  </>;
}

export default function AdShare({ ad, open, onClose }) {
  const ne = getLang() === 'ne';
  const title = ne ? 'यो विज्ञापन सेयर गर्नुहोस्' : 'Share this ad';
  const data = useMemo(() => listingShare(ad), [ad]);
  const [status, setStatus] = useState('');
  const close = () => { setStatus(''); onClose(); };
  if (!data) return <Sheet open={open} title={title} onClose={close}>
    <T center color={C.g}>{ne ? 'विज्ञापनको लिंक उपलब्ध छैन।' : 'The ad link is unavailable.'}</T>
  </Sheet>;

  const copy = async () => {
    try {
      const copied = await require('expo-clipboard').setStringAsync(data.url);
      setStatus(copied ? 'copied' : 'manual');
    } catch {
      setStatus('manual');
    }
  };
  const share = async () => {
    setStatus('');
    try {
      // Android only reads message. iOS and web have a separate URL field.
      const content = Platform.OS === 'android'
        ? { title: data.title, message: data.text + '\n' + data.url }
        : { title: data.title, message: data.text, url: data.url };
      await Share.share(content, { subject: data.title, dialogTitle: title });
    } catch (error) {
      if (error?.name !== 'AbortError') setStatus('unavailable');
    }
  };
  const send = async destination => {
    setStatus('');
    try { await Linking.openURL(destination); }
    catch { setStatus('unavailable'); }
  };
  const canShare = Platform.OS !== 'web' || (typeof navigator !== 'undefined' && !!navigator.share);
  const copyTitle = ne ? 'कपी' : 'Copy link';
  return <Sheet open={open} title={title} onClose={close}
    left={<Button small kind="o" title={status === 'copied' ? (ne ? 'कपी भयो' : 'Copied') : copyTitle}
      icon={status === 'copied' ? 'check' : undefined} onPress={copy} />}
    right={canShare ? <Button small title={ne ? 'सेयर' : t('Share')} icon="share" onPress={share} /> : null}>
    <View style={{ gap: 10 }}>
      <T w="m" center lines={2}>{data.title}</T>
      <Code key={data.url} url={data.url} ne={ne} />
      <T selectable center size={13} color={C.g} style={{ userSelect: 'text' }}>{data.url}</T>
      {status === 'manual' && <T center size={14} accessibilityRole="alert">
        {ne ? 'कपी गर्न माथिको लिंक छान्नुहोस्।' : 'Select the link above to copy it.'}
      </T>}
      {status === 'unavailable' && <T center size={14} accessibilityRole="alert">
        {ne ? 'सेयर गर्न सकिएन। लिंक कपी गर्नुहोस्।' : 'Unable to share. You can copy the link instead.'}
      </T>}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button small kind="g" title="WhatsApp" onPress={() => send(data.whatsapp)} /></View>
        <View style={{ flex: 1 }}><Button small kind="g" title="Viber" onPress={() => send(data.viber)} /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button small kind="g" title="Facebook" onPress={() => send(data.facebook)} /></View>
        <View style={{ flex: 1 }}><Button small kind="g" title={t('Email')} onPress={() => send(data.email)} /></View>
      </View>
    </View>
  </Sheet>;
}
