// "How SajiloWay works": the website's tutorial video, played inside the app in a pop-up.
// video: { url, embed, ratio } from the website (SajiloWay → Settings → Pages & display → "Play tutorial").
import React, { useState } from 'react';
import { Platform, View, useWindowDimensions } from 'react-native';
import { C } from '../theme';
import { t } from '../i18n';
import { openWeb } from '../links';
import { Button, Icon, Skel, T } from './index';
import Sheet from './Sheet';

function ratioOf(r) {
  const m = /^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(String(r || ''));
  return m ? +m[1] / +m[2] : 16 / 9;
}

export default function VideoSheet({ open, video, onClose }) {
  const { width, height } = useWindowDimensions();
  const [loaded, setLoaded] = useState(null);
  if (!video) return null;
  const ratio = ratioOf(video.ratio);
  const w = Math.min(width, 640) - 40;
  const h = Math.min(w / ratio, height * 0.62);
  const src = video.embed || video.url;
  return (
    <Sheet open={open} onClose={onClose} title={t('How SajiloWay works')}>
      <View style={{ width: '100%', height: h, borderRadius: 22, overflow: 'hidden', backgroundColor: '#000' }}>
        {open && Platform.OS === 'web' ? (
          // The video player itself, inside the pop-up.
          React.createElement('iframe', {
            src, onLoad: () => setLoaded(src), onError: () => setLoaded(src),
            title: t('How SajiloWay works'),
            allow: 'autoplay; fullscreen; picture-in-picture; encrypted-media',
            allowFullScreen: true,
            style: { width: '100%', height: '100%', border: 0 },
          })
        ) : (
          // In the phone app the player opens in the in-app viewer (no browser switch).
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.y, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="play" size={28} color="#141414" />
            </View>
            <Button kind="w" small full={false} title={t('Play video')} onPress={() => openWeb(src)} />
          </View>
        )}
        {open && Platform.OS==='web' && loaded!==src && <Skel h="100%" r={0} style={{position:'absolute',top:0,left:0}} />}
      </View>
      <T size={13.5} color={C.g} style={{ marginTop: 12 }}>{t('Watch a short video on buying and selling.')}</T>
    </Sheet>
  );
}
