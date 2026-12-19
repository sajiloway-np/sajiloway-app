// The dashboard supplies the Mux embed URL for the current language.
// Native players need the corresponding HLS playlist, not the HTML player.
export function tutorialSource(link) {
  if (!link) return null;
  try {
    const url = new URL(link);
    if (url.protocol !== 'https:') return null;
    if (url.hostname === 'player.mux.com') {
      const id = /^\/([a-zA-Z0-9_-]+)\/?$/.exec(url.pathname)?.[1];
      if (!id) return null;
      const stream = new URL('https://stream.mux.com/' + id + '.m3u8');
      const token = url.searchParams.get('playback-token') || url.searchParams.get('token');
      if (token) stream.searchParams.set('token', token);
      return stream.href;
    }
    return /\.(m3u8|mp4|mov|m4v)$/i.test(url.pathname) ? link : null;
  } catch {
    return null;
  }
}
