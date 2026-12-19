// Resolve app-supported website links before opening the page viewer.
// This module has no navigator or session dependencies.

// Fallback paths when the dashboard does not supply its own.
export const PAGE_PATHS = { about: '/about/', privacy: '/privacy-policy/', terms: '/terms-of-service/', contact: '/contact/', help: '/help/', advertise: '/advertise/', account: '/account/', post_ad: '/account/#post', promote: '/advertise/' };

/** Optional "app" hint from the dashboard (e.g. "ad:123", "category:45", "search", "post") – used when present. */
function fromHint(hint) {
  if (['privacy','terms','help','faq','contact','advertise','about'].includes(hint)) return infoRoute(hint);
  const m = /^([a-z_]+)(?::(\d+))?$/.exec(String(hint || '').trim());
  if (!m) return null;
  const id = m[2] ? +m[2] : 0;
  switch (m[1]) {
    case 'ad': return id ? { screen: 'Ad', params: { id } } : null;
    case 'category': return id ? { screen: 'Results', params: { cat: id } } : null;
    case 'location': return id ? { screen: 'Results', params: { loc: id } } : null;
    case 'search': return { screen: 'Results', params: {} };
    case 'home': return { tab: 'home' };
    case 'map': return { tab: 'map' };
    case 'post': return { tab: 'post' };
    case 'chat': return { tab: 'chat' };
    case 'account': return { screen: 'Account', params:{ section:'overview' } };
    case 'saved': return { tab: 'saved' };
    default: return null;
  }
}

function infoRoute(key) {
  return key === 'about' ? { screen: 'About' } : { screen: 'Info', params: { page: key === 'faq' ? 'help' : key } };
}
function pathOf(url) {
  return String(url || '').replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase();
}

function host(url) {
  const match = /^https?:\/\/([^/?#]+)/i.exec(url || '');
  return match ? match[1].toLowerCase().replace(/^www\./, '') : '';
}

export function sameSite(url, site) {
  return !!host(site) && host(url) === host(site);
}

// The site accepts both a category/subcategory path ending in /in/<place>
// and URL parameters. The listings screen accepts the most specific category.
function listingFilters(path, query) {
  const parts = path.split('/').slice(2);
  const place = parts.at(-2) === 'in' ? parts.splice(-2)[1] : '';
  if (parts.length > 2 || parts.includes('in') || parts.some(part => !/^[\w-]+$/.test(part))) return null;
  // The website has a different page size and some web-only filter controls.
  // Open those links intact instead of silently showing a different result.
  const sort = query.get('sort');
  if ((query.has('page') && query.get('page') !== '1') || query.has('sx') ||
    Array.from(query.keys()).some(key => key.startsWith('a_')) ||
    (sort && !['new', 'plh', 'phl', 'az', 'za'].includes(sort))) return null;
  const cat = query.get('sub') || query.get('cat') || parts.at(-1);
  const loc = query.get('loc') || place;
  const cond = query.get('cond');
  const params = {};
  if (cat) params.cat = cat;
  if (loc) params.loc = loc;
  if (sort) params.sort = sort;
  if (query.get('q')) params.q = query.get('q');
  if (query.get('feat') === '1') params.feat = 1;
  if (/^(new|used)$/i.test(cond)) params.cond = cond.toLowerCase() === 'new' ? 'New' : 'Used';
  for (const key of ['pmin', 'pmax', 'advertiser']) {
    const value = query.get(key);
    if (/^\d+$/.test(value)) params[key] = value;
  }
  return params;
}

/** Recognized app screens, a web page, or a link for another app. */
export function routeLink(url, hint, site, configured, signedIn) {
  const suggested = fromHint(hint);
  if (suggested) return suggested;
  if (!url) return null;
  if (/^\/(?!\/)/.test(url)) url = site + url;
  if (!sameSite(url, site)) return /^(https?:|tel:|mailto:)/i.test(url) ? { out: url } : null;
  const path = pathOf(url);
  const hash = (url.split('#')[1] || '').split(/[?&/]/)[0].toLowerCase();
  const query = new URLSearchParams(url.split('#')[0].split('?')[1] || '');
  const matches = key => path && (path === pathOf(configured[key]) || path === pathOf(PAGE_PATHS[key]));
  if (/^(lostpassword|rp|resetpass)$/i.test(query.get('action'))) return { web: url };
  if (hash === 'post' || /^\/(post-ad|post-an-ad|submit-ad)$/.test(path) ||
    (matches('post_ad') && !matches('account'))) return { tab: 'post' };
  for (const key of ['privacy','terms','contact','advertise','help','about']) if (matches(key)) return infoRoute(key);
  const alias = { '/faq': 'help', '/faqs': 'help', '/help-faqs': 'help', '/about-us': 'about', '/contact-us': 'contact', '/privacy': 'privacy', '/terms': 'terms', '/advertise-with-us': 'advertise' }[path];
  if (alias) return infoRoute(alias);
  const account = matches('account') || path === '/my-account';
  const auth = query.get('sa');
  if (account && !auth) {
    if (hash === 'saved') return { tab: 'saved' };
    if (['ads','profile','devices','chat','messages','help'].includes(hash)) {
      return { screen: 'Account', params: { section: hash === 'messages' ? 'chat' : hash } };
    }
    if (!hash || hash === 'overview') return { screen: 'Account', params: { section: 'overview' } };
  }
  if ((account && auth) || matches('signin') || /^\/(login|signin|signup|register|sign-in)$/.test(path)) {
    if (auth && !['signup', 'signin', 'login'].includes(auth)) return { web: url };
    if (signedIn) return { screen: 'Account', params: { section: 'overview' } };
    const register = auth === 'signup' || path === '/signup' || path === '/register';
    return { screen: 'Login', params: { mode: register ? 'up' : 'in' } };
  }
  if (!path && !hash) return { tab: 'home' };
  if (path === '/map' || matches('map')) return { tab: 'map' };
  if (/^\/(ads|all-ads)$/.test(path) || /^\/listings(?:\/|$)/.test(path)) {
    const params = listingFilters(path, query);
    if (params) return { screen: 'Results', params };
  }
  return { web: url };
}
