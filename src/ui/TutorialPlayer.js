import React, { useState } from 'react';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { C } from '../theme';
import { t } from '../i18n';
import { openWeb } from '../links';
import { Button } from './index';
import { tutorialSource } from './tutorialSource';

// This component is mounted only while the sheet is open. useVideoPlayer
// releases playback when it closes, including Android Back and swipe dismiss.
function Stream({ uri, retry, fallback }) {
  const player = useVideoPlayer(uri, current => current.play());
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  if (status === 'error') {
    return <View style={styles.center}>
      <Button small full={false} title={t('Try again')} onPress={retry} />
      <Button small kind="w" full={false} title={t('Open in browser')} onPress={fallback} />
    </View>;
  }
  return <>
    <VideoView player={player} nativeControls contentFit="contain" surfaceType="textureView"
      fullscreenOptions={{ enable: true }} style={StyleSheet.absoluteFill} />
    {status === 'loading' && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
      <ActivityIndicator color={C.y} />
    </View>}
  </>;
}

export default function TutorialPlayer({ video }) {
  const [attempt, setAttempt] = useState(0);
  const uri = tutorialSource(video.embed) || tutorialSource(video.url);
  const fallback = () => openWeb(video.embed || video.url);
  if (!uri) return <View style={styles.center}>
    <Button kind="w" small full={false} title={t('Play video')} onPress={fallback} />
  </View>;
  return <Stream key={attempt} uri={uri} retry={() => setAttempt(n => n + 1)} fallback={fallback} />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
});
