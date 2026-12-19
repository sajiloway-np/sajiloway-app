// Map only public marketplace routes. Even “all” must leave private flows alone.
export function roadblockPage(name, params) {
  switch (name.replace(/^(tab_|S_)/, '')) {
    case 'home': return 'home';
    case 'search':
    case 'listings': return params?.cat || params?.loc ? 'browse' : 'listings';
    case 'map': return 'map';
    case 'Categories': return 'categories';
    case 'Ad': return 'ad';
    case 'About': return 'about';
    case 'Info': return ['privacy', 'terms', 'contact', 'help', 'advertise', 'about'].includes(params?.page) ? params.page : '';
    default: return '';
  }
}

const bound = (value, fallback, max) => Math.max(0, Math.min(max, Number.isFinite(+value) ? +value : fallback));
export function roadblockPlan(data, page) {
  const rules = data?.roadblock_rules;
  const items = data?.placements?.roadblock?.items;
  if (!page || !rules || rules.enabled === false || !Array.isArray(items) || !Array.isArray(rules.places)) return null;
  const places = rules.places;
  const selected = places.includes('pages') && Array.isArray(rules.pages) && rules.pages.includes(page);
  if (!selected && !places.includes('all') && !places.includes(page === 'categories' ? 'browse' : page)) return null;
  const choices = items.filter(x => x?.type === 'banner' && /^https:\/\//i.test(x.img));
  if (!choices.length) return null;
  return {
    choices,
    delay: bound(rules.delay_seconds, 3, 120) * 1000,
    cooldown: bound(rules.every_hours, 24, 720) * 3600000,
    lock: bound(rules.close_after_seconds, 0, 30),
    auto: bound(rules.auto_close_seconds, 0, 300),
  };
}

export function eligible(plan, last, now) {
  return !!plan && (!last || last > now || now - last >= plan.cooldown);
}
