import React from 'react';
import { t } from '../i18n';

// Keep the website's own embedded player and playback settings on the web.
export default function TutorialPlayer({ video }) {
  return <iframe
    src={video.embed || video.url}
    title={t('How SajiloWay works')}
    allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
    allowFullScreen
    style={{ width: '100%', height: '100%', border: 0 }}
  />;
}
