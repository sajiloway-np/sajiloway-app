// The website returns [listing ID, latitude, longitude, top-level category]
// and a separate array of [category ID, translated label, count].
export const NEPAL = { latitude: 28.3949, longitude: 84.124, longitudeDelta: 10.6 };
export const inNepal = (lat, lng) => lat > 26.2 && lat < 30.6 && lng > 79.9 && lng < 88.4;
export const limit = (x, min, max) => Math.max(min, Math.min(max, x));
export const mercator = lat => Math.asinh(Math.tan(limit(lat, -85, 85) * Math.PI / 180)) * 180 / Math.PI;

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
  if (!ad) return null;
  const entry = points.find(p => p.id === Number(ad.id));
  if (entry) return entry;
  const place = Array.isArray(places?.p) && places.p.find(p => Array.isArray(p) && +p[0] === +ad.location);
  return place && inNepal(+place[4], +place[5])
    ? { id: +ad.id, latitude: +place[4], longitude: +place[5] } : null;
}

export function directions(ad, point) {
  const link = ad?.map_url;
  if (typeof link === 'string' && /^https:\/\/(?:(?:www\.)?google\.com\/maps|maps\.google\.com|maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(link)) return link;
  const place = Array.isArray(ad?.meta) && ad.meta.find(m => m?.icon === 'pin' || m?.icon === 'loc')?.text;
  const query = place ? place + ', Nepal' : point && [point.latitude, point.longitude].join(',');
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
