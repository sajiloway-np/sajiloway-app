import React, { useRef, useState } from 'react';
import { limit, mercator, visibleTiles } from './mapData';
import { C } from './theme';
import { T } from './ui';
import { t } from './i18n';

export default function MapCanvas({ camera, tiles: template, groups, onMove, select, label, size, preview, here, clear }) {
  const touches = useRef(new Map());
  const drag = useRef(null);
  const [failed, setFailed] = useState('');
  const [attempt, setAttempt] = useState(0);
  const scale = size.width / camera.longitudeDelta;
  const tiles = visibleTiles(camera, size, template);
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
      {tiles.map(({ key, uri, ...style }) => <img key={attempt + '-' + key} alt="" draggable={false} loading="lazy"
        src={uri}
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
        style={{ position: 'absolute', bottom: 52, left: 12, borderRadius: 20, border: 'none', background: C.card, padding: 8 }}>
        <T size={13} w="s">{t('Try again')}</T>
      </button>}
    </div>
  );
}
