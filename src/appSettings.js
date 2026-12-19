// Pre-1.9.63 servers returned a placeholder tab list that shipped apps never used.
const routes = new Set(['home', 'listings', 'search', 'settings', 'account', 'saved', 'chat', 'post', 'myads', 'map']);
const icons = new Set(['home', 'listings', 'settings', 'search', 'plus', 'chat', 'user', 'map', 'heart', 'grid', 'bell', 'tag']);
export function configuredTabs(config, fallback) {
  if (config?.menu_version !== 2 || !Array.isArray(config.tabs)) return fallback;
  const tabs = config.tabs.filter(row => row?.on && routes.has(row.key) && (row.key !== 'map' || config.map?.on !== false));
  if (tabs.length < 3 || tabs.length > 5 || new Set(tabs.map(t => t.key)).size !== tabs.length) return fallback;
  return tabs.map(row => ({
    ...row, label: row.label || fallback.find(t => t.key === row.key)?.label || row.key,
    icon: icons.has(row.icon) ? row.icon : 'grid',
  }));
}

export function reminderDue(days, askedAt, now = Date.now()) {
  const interval = Number(days ?? 7);
  return interval > 0 && now - (Number(askedAt) || 0) >= interval * 86400000;
}
