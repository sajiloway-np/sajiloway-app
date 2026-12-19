import React, { useRef, useState } from 'react';
import { limit, mercator } from './mapData';
import { C } from './theme';
import { T } from './ui';
import { t } from './i18n';

// Only request tiles intersecting the current view. Standard image requests
// preserve the browser's referrer, HTTP caching and provider attribution.
function visibleTiles(camera, size) {
  const scale = size.width / camera.longitudeDelta;
  const z = limit(Math.round(Math.log2(scale * 360 / 256)), 4, 18);
  const side = scale * 360 / 2 ** z;
  const x0 = (180 + camera.longitude) * scale - size.width / 2;
  const y0 = (180 - mercator(camera.latitude)) * scale - size.height / 2;
  const tiles = [];
  for (let x = Math.floor(x0 / side); x * side < x0 + size.width; x++) {
    for (let y = Math.floor(y0 / side); y * side < y0 + size.height; y++) {
      if (x < 0 || y < 0 || x >= 2 ** z || y >= 2 ** z) continue;
      const left = Math.round(x * side - x0), top = Math.round(y * side - y0);
      tiles.push({ key: [z, x, y].join('/'), left, top,
        width: Math.round((x + 1) * side - x0) - left, height: Math.round((y + 1) * side - y0) - top });
    }
  }
  return tiles;
}

export default function MapCanvas({ camera, groups, onMove, select, label, size, preview, here, clear }) {
  const touches = useRef(new Map());
  const drag = useRef(null);
  const [failed, setFailed] = useState('');
  const [attempt, setAttempt] = useState(0);
  const scale = size.width / camera.longitudeDelta;
  const tiles = visibleTiles(camera, size);
  const first = tiles[0]?.key || '';
  const distance = () => {
    const [a, b] = touches.current.values();
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const start = e => {
    if (preview || e.button !== 0 || e.target.closest('button, a')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag.current = { x: e.clientX, y: e.clientY, camera, distance: distance(), scale };
    clear();
  };
  const move = e => {
    if (!drag.current || !touches.current.has(e.pointerId)) return;
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const base = drag.current;
    if (touches.current.size > 1) {
      onMove({ ...base.camera,
        longitudeDelta: limit(base.camera.longitudeDelta * base.distance / Math.max(distance(), 1), 0.002, 24) });
      return;
    }
    const y = mercator(base.camera.latitude) + (e.clientY - base.y) / base.scale;
    onMove({ longitude: limit(base.camera.longitude - (e.clientX - base.x) / base.scale, 79, 89),
      latitude: limit(Math.atan(Math.sinh(y * Math.PI / 180)) * 180 / Math.PI, 25, 32),
      longitudeDelta: base.camera.longitudeDelta });
  };
  const end = e => {
    touches.current.delete(e.pointerId);
    const [touch] = touches.current.values();
    drag.current = touch ? { ...touch, camera, scale, distance: distance() } : null;
  };
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', touchAction: preview ? 'auto' : 'none',
      userSelect: 'none', cursor: preview ? 'default' : 'grab', background: C.soft }}
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      {tiles.map(({ key, ...style }) => <img key={attempt + '-' + key} alt="" draggable={false} loading="lazy"
        src={'https://tile.openstreetmap.org/' + key + '.png'}
        onError={() => setFailed(first)} style={{ position: 'absolute', pointerEvents: 'none', ...style }} />)}
      {groups.map(g => <button key={g.ids.join('-')} disabled={preview} type="button" aria-label={label(g)}
        style={{ position: 'absolute', left: size.width / 2 + g.x - 18, top: size.height / 2 + g.y - 18,
          width: 36, height: 36, borderRadius: 18, background: C.y, color: C.yInk,
          border: '2px solid ' + C.yInk, padding: 0, cursor: 'pointer', display: 'grid', placeItems: 'center' }}
        onClick={() => select(g)}>
        {g.ids.length > 1 ? <T w="b" size={13} color={C.yInk}>{g.ids.length}</T>
          : <span style={{ width: 10, height: 10, borderRadius: 5, background: C.yInk }} />}
      </button>)}
      {here && <div style={{ position: 'absolute', pointerEvents: 'none', borderRadius: 12,
        left: size.width / 2 + (here.longitude - camera.longitude) * scale - 9,
        top: size.height / 2 + (mercator(camera.latitude) - mercator(here.latitude)) * scale - 9,
        width: 14, height: 14, background: C.blue, border: '2px solid ' + C.onDk }} />}
      {failed === first && !preview && <button type="button" onClick={() => { setAttempt(n => n + 1); setFailed(''); }}
        style={{ position: 'absolute', top: 10, left: 12, borderRadius: 20, border: 'none', background: C.card, padding: 8 }}>
        <T size={13} w="s">{t('Try again')}</T>
      </button>}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer"
        style={{ position: 'absolute', right: 12, bottom: 2, background: C.card, padding: '2px 6px', color: C.k }}>
        <T size={11}>© OpenStreetMap contributors</T>
      </a>
    </div>
  );
}
