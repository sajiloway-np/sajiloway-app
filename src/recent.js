// Only public ad IDs stay on this device. Never mix a guest's history with
// a member's, including while the signed-in profile is still loading.
import { get } from './api';
import * as storage from './storage';

const limit = 20;
const valid = id => Number.isSafeInteger(id) && id > 0;
function key(member) {
  if (member === 0) return 'recent_ads_guest';
  return valid(Number(member)) ? 'recent_ads_' + Number(member) : null;
}

async function read(name) {
  const saved = await storage.get(name, []);
  if (!Array.isArray(saved)) return [];
  return [...new Set(saved.filter(valid))].slice(0, limit);
}

// Serialize short storage updates so fast opens and Clear cannot overtake one
// another. Never hold up navigation or wait on a network request in this queue.
let pending = Promise.resolve();
function update(name, change) {
  if (!name) return;
  pending = pending.then(async () => {
    const next = change(await read(name));
    if (next) await storage.set(name, next.length ? next : null);
  });
  return pending;
}

export function recordViewed(ad, member) {
  const id = Number(ad?.id);
  if (!valid(id)) return;
  return update(key(member), ids => [id, ...ids.filter(previous => previous !== id)].slice(0, limit));
}

export function clearViewed(member) {
  return update(key(member), () => []);
}

export async function loadViewed(member) {
  const name = key(member);
  if (!name) return [];
  const before = pending;
  await before;
  const ids = await read(name);
  if (!ids.length) return [];
  const response = await get('/cards', { ids: ids.join(',') }, { fresh: true });
  if (!Array.isArray(response?.items)) throw Error('Invalid cards response');
  const cards = new Map(response.items.map(card => [Number(card?.id), card]));
  const available = ids.filter(id => cards.has(id));
  if (available.length < ids.length && pending === before) {
    // A re-open of the same ID must also invalidate an older response.
    await update(name, () => available);
  }
  return available.map(id => cards.get(id));
}
