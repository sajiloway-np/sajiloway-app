// The website returns [listing ID, latitude, longitude, top-level category]
// and a separate array of [category ID, translated label, count].
export const NEPAL = { latitude: 28.3949, longitude: 84.124, longitudeDelta: 10.6 };
export const inNepal = (lat, lng) => lat > 26.2 && lat < 30.6 && lng > 79.9 && lng < 88.4;
export const limit = (x, min, max) => Math.max(min, Math.min(max, x));
export const mercator = lat => Math.asinh(Math.tan(limit(lat, -85, 85) * Math.PI / 180)) * 180 / Math.PI;

// Older plugin builds only publish the tile template in the public Map
// page. Read that one JSON object, never execute scripts or inject HTML.
export function mapPageSettings(pages) {
  const html = pages?.[0]?.content?.rendered;
  if (typeof html !== 'string') return null;
  const json = html.match(/window\.UMC_MAP\s*=\s*(\{[^<>]*?\})\s*;/)?.[1];
  if (!json) return null;
  try {
    const { tiles, attr } = JSON.parse(json);
    return { tiles, attr };
  } catch {
    return null;
  }
}

// Keep public keys and the choice of tile provider in WordPress. The prior
// web preview's OSM layer is only a fallback when settings are unavailable.
export function tileSource(settings, density) {
  const template = typeof settings?.tiles === 'string'
    ? settings.tiles.trim().replace('{s}', 'a').replace('{r}', density > 1.4 ? '@2x' : '') : '';
  const valid = /^https:\/\/(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s\\<>"']+$/i.test(template) &&
    template.includes('{z}/{x}/{y}') && !/[{}]/.test(template.replace('{z}/{x}/{y}', ''));
  const tiles = valid ? template : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const carto = /^https:\/\/(?:[a-d]\.)?basemaps\.cartocdn\.com\//i.test(tiles);
  const attr = valid && !carto && typeof settings?.attr === 'string'
    ? settings.attr.replace(/<[^>]+>/g, '').trim() : '';
  return { tiles, carto, attr };
}

export function mapData(data) {
  const points = [];
  const counts = new Map();
  const seen = new Set();
  for (const row of Array.isArray(data?.p) ? data.p : []) {
    if (!Array.isArray(row)) continue;
    const [id, latitude, longitude, category] = row.map(Number);
    if (!Number.isSafeInteger(id) || id < 1 || seen.has(id) || !inNepal(latitude, longitude)) continue;
    seen.add(id);
    points.push({ id, latitude, longitude, category });
    counts.set(category, (counts.get(category) || 0) + 1);
  }
  const categories = (Array.isArray(data?.c) ? data.c : [])
    .filter(row => Array.isArray(row) && counts.has(+row[0]) && typeof row[1] === 'string')
    .map(([id, name]) => ({ id: +id, name, count: counts.get(+id) }));
  return { points, categories };
}

// Use the public point when supplied. If absent, the places table contains
// the area/city centre. Never present that fallback as a seller's exact pin.
export function adPoint(ad, points, places) {
  if (!ad || ad.map === null) return null;
  const placeMap = ad.map;
  if (placeMap && inNepal(+placeMap.lat, +placeMap.lng)) {
    return { id: +ad.id, latitude: +placeMap.lat, longitude: +placeMap.lng,
      zoom: limit(+placeMap.zoom || 13, 5, 18), exact: placeMap.exact === true };
  }
  const entry = points.find(p => p.id === Number(ad.id));
  if (entry) return entry;
  const place = Array.isArray(places?.p) && places.p.find(p => Array.isArray(p) && +p[0] === +ad.location);
  return place && inNepal(+place[4], +place[5])
    ? { id: +ad.id, latitude: +place[4], longitude: +place[5] } : null;
}

export function directions(ad, point) {
  if (ad?.map === null) return '';
  const link = ad?.map?.link || ad?.map_url;
  if (typeof link === 'string' && /^https:\/\/(?:(?:www\.)?google\.com\/maps|maps\.google\.com|maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(link)) return link;
  const place = Array.isArray(ad?.meta) && ad.meta.find(m => m?.icon === 'pin' || m?.icon === 'loc')?.text;
  const query = place && !point?.exact ? place + ', Nepal' : point && [point.latitude, point.longitude].join(',');
  return query ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query) : '';
}

// Use the current map scale so nearby ads share a single tap target.
// Keep every ID, including co-located ads at the closest zoom level.
export function clusters(points, region, width) {
  const scale = width / region.longitudeDelta;
  const groups = [];
  for (const point of points) {
    const { id, latitude, longitude } = point;
    const x = (longitude - region.longitude) * scale;
    const y = (mercator(region.latitude) - mercator(latitude)) * scale;
    if (Math.abs(x) > width / 2 + 44) continue;
    const near = groups.find(g => Math.abs(g.x - x) < 43 && Math.abs(g.y - y) < 43);
    if (!near) {
      groups.push({ x, y, latitude, longitude, ids: [id] });
    } else {
      const n = near.ids.push(id);
      near.latitude += (latitude - near.latitude) / n;
      near.longitude += (longitude - near.longitude) / n;
      near.x += (x - near.x) / n;
      near.y += (y - near.y) / n;
    }
  }
  return groups;
}

export const MAP_CARD_LIMIT = 5;

// Small groups can be browsed immediately while the map zooms to let the
// visitor refine a selection. When pins coincide, page through all of them.
export function mapSelection(group, camera, width) {
  const minSpan = Math.max(0.002, 360 * width / (256 * 2 ** 18));
  const drill = group.ids.length > 1 && camera.longitudeDelta > minSpan * 1.01;
  return {
    camera: drill ? { latitude: group.latitude, longitude: group.longitude,
      longitudeDelta: Math.max(minSpan, camera.longitudeDelta / 4) } : null,
    ids: !drill || group.ids.length <= MAP_CARD_LIMIT ? group.ids : null,
  };
}

// Use the same Web Mercator tile positions for touch screens and browser previews.
export function visibleTiles(camera, size, template) {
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
      const uri = template.replace('{z}', z).replace('{x}', x).replace('{y}', y);
      tiles.push({ key: [z, x, y].join('/'), uri, left, top,
        width: Math.round((x + 1) * side - x0) - left, height: Math.round((y + 1) * side - y0) - top });
    }
  }
  return tiles;
}
