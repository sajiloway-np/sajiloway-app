// "How SajiloWay works": the website's tutorial video, played inside the app in a pop-up.
// video: { url, embed, ratio } from the website (SajiloWay → Settings → Pages & display → "Play tutorial").
import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { C } from '../theme';
import { t } from '../i18n';
import TutorialPlayer from './TutorialPlayer';
import { T } from './index';
import Sheet from './Sheet';

function ratioOf(r) {
  const m = /^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(String(r || ''));
  return m && +m[1] > 0 && +m[2] > 0 ? +m[1] / +m[2] : 16 / 9;
}

export default function VideoSheet({ open, video, onClose }) {
  const { width, height } = useWindowDimensions();
  if (!video) return null;
  const ratio = ratioOf(video.ratio);
  const w = Math.min(width, 640) - 40;
  const h = Math.min(w / ratio, height * 0.62);
  return (
    <Sheet open={open} onClose={onClose} title={t('How SajiloWay works')}>
      <View style={{ width: '100%', height: h, borderRadius: 22, overflow: 'hidden', backgroundColor: '#000' }}>
        {open && <TutorialPlayer video={video} />}
      </View>
      <T size={13.5} color={C.g} style={{ marginTop: 12 }}>{t('Watch a short video on buying and selling.')}</T>
    </Sheet>
  );
}
