/* SajiloWay – account pages: Sign in / Sign up helpers, My account (buyers & sellers) and the Staff dashboard. */
(function () {
  'use strict';

  /* ================================================================ tiny helpers */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function on(el, ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn.call(t, e, t); }); }
  var ICON = {
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.1A8 8 0 1 1 21 12z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12l5 5 9-10"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3 9.5l6.1-.9z"/>', heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 1 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', chev: '<path d="M6 9l6 6 6-6"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 5l12 7-12 7z"/>', off: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>', monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>', tablet: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M11 18.5h2"/>', mobile: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24">' + (ICON[n] || '') + '</svg>'; }
  /* platform marks for ads made from a Facebook / Instagram / TikTok post (1.9.38) */
  var SXI = {
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.3h2.5l.4-3h-2.9V8.9c0-.8.3-1.4 1.5-1.4h1.5V4.8c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.2H8.1v3h2.5V21z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.7 3c.3 2.3 1.6 3.7 3.8 3.9v2.6c-1.3.1-2.5-.3-3.8-1.1v5.1c0 6.5-7.1 8.5-9.9 3.8-1.8-3-.7-8.3 5.2-8.5v2.7c-.4.1-.9.2-1.3.3-1.3.4-2 1.3-1.8 2.8.4 2.9 5.7 3.7 5.2-1.9V3z"/></svg>'
  };
  function store(k, v) { try { if (arguments.length > 1) localStorage.setItem(k, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }

  /* ================================================================ sign in / sign up pages */
  on(document, 'click', '.sa-eye', function (e, b) {
    var i = b.parentNode.querySelector('input'); var show = i.type === 'password';
    i.type = show ? 'text' : 'password'; b.classList.toggle('on', show); i.focus();
  });
  $$('.sa-form').forEach(function (f) {
    var pw = $('input[autocomplete=new-password]', f), m = $('.sa-meter i', f);
    if (pw && m) pw.addEventListener('input', function () {
      var v = pw.value, s = 0;
      if (v.length >= 8) s++; if (v.length >= 12) s++; if (/[0-9]/.test(v) && /[a-z]/i.test(v)) s++; if (/[^a-z0-9]/i.test(v)) s++;
      m.style.width = Math.min(100, v ? 15 + s * 22 : 0) + '%'; m.style.background = s < 2 ? '#c4362c' : s < 3 ? '#d8a400' : '#2e9e5b';
    });
    f.addEventListener('submit', function (e) {
      var bad = null;
      $$('input[required]', f).forEach(function (i) {
        var ok = i.type === 'checkbox' ? i.checked : i.value.trim() !== '' && (!i.minLength || i.minLength < 1 || i.value.length >= i.minLength) && (i.type !== 'email' || /.+@.+\..+/.test(i.value));
        i.classList.toggle('sa-invalid', !ok); if (!ok && !bad) bad = i;
      });
      if (bad) { e.preventDefault(); bad.focus(); return; }
      var b = $('.sa-submit', f); if (b) b.classList.add('busy');
    });
    on(f, 'input', '.sa-invalid', function (e, i) { i.classList.remove('sa-invalid'); });
  });

  /* Sign in and Create account on one screen: switch in place, the live ads change places (FLIP), address updated */
  var AU = $('.sa-auth-sw');
  if (AU) {
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    var swTo = function (m) {
      if (AU.getAttribute('data-mode') === m) return;
      var ads = $$('.sa-ad', AU), r0 = ads.map(function (a) { return a.getBoundingClientRect(); });
      AU.setAttribute('data-mode', m);
      $$('.sa-pane', AU).forEach(function (p) {
        var show = p.getAttribute('data-pane') === m; p.hidden = !show;
        if (show && !calm) { p.classList.remove('sa-in-l', 'sa-in-r'); void p.offsetWidth; p.classList.add(m === 'signup' ? 'sa-in-r' : 'sa-in-l'); }
      });
      $$('.sa-notice[role=alert]', AU).forEach(function (n) { n.remove(); });
      if (!calm && ads[0] && ads[0].animate) ads.forEach(function (a, i) {
        var r = a.getBoundingClientRect(), dx = r0[i].left - r.left, dy = r0[i].top - r.top;
        if (r.width && (dx || dy)) { try { a.animate([{ translate: dx + 'px ' + dy + 'px' }, { translate: '0px 0px' }], { duration: 800, easing: 'cubic-bezier(.32,.72,0,1)' }); } catch (x) {} }
      });
      try { var u = new URL(location.href); if (m === 'signup') u.searchParams.set('sa', 'signup'); else u.searchParams.delete('sa'); replaceHash(history.state, '', u.href); } catch (x) {}
      var tp = document.title.split(' · '); tp[0] = AU.getAttribute('data-t-' + m) || tp[0]; document.title = tp.join(' · ');
      var f = $('.sa-pane:not([hidden]) input:not([type=hidden]):not(.sa-hp)', AU);
      if (f && window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) { try { f.focus({ preventScroll: true }); } catch (x) {} }
      if (window.scrollY > 80) window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    };
    on(document, 'click', '[data-sw]', function (e, a) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); swTo(a.getAttribute('data-sw')); });
  }

  var D = window.SA;
  var APP = $('#sa-app');
  if (!D || !APP) return;
  var I = D.i18n, MAIN = $('#sa-main');

  /* ================================================================ shared UI */
  /* Sections open at once: answers are kept for a minute and shown straight away when a section is opened again,
     while a fresh copy is fetched quietly in the background. Any change (save, delete …) clears them. */
  var CACHE = {}, TAB_PATHS = {}, NO_CACHE = /badges|after=|password|\/messages|chats\/\d/;
  function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
  function cacheable(path, opt) { return (!opt.method || opt.method === 'GET') && !opt.fresh && !NO_CACHE.test(path); }
  function prefetch(tab) { (TAB_PATHS[tab] || []).forEach(function (p) { var c = CACHE[p]; if (!c || Date.now() - c.t > 8000) api(p, { keep: 1, fresh: 1, store: 1 }).catch(function () {}); }); }
  try { TAB_PATHS = JSON.parse(localStorage.getItem('umc_tabp_' + (D.type || 'a')) || '{}') || {}; } catch (e) {}
  function api(path, opt) {
    opt = opt || {};
    if (opt.cache) { /* a POST that only reads (Saved): kept like a normal answer */
      var ck = path + '#' + JSON.stringify(opt.body || {});
      if (CACHE[ck] && Date.now() - CACHE[ck].t < 60000) return Promise.resolve(clone(CACHE[ck].d));
      return net(path, opt).then(function (j) { CACHE[ck] = { t: Date.now(), d: clone(j) }; return j; });
    }
    if ((!opt.method || opt.method === 'GET') && cur) { var tp = TAB_PATHS[cur] || (TAB_PATHS[cur] = []); if (tp.indexOf(path) < 0 && tp.length < 6 && !/[?&]q=[^&]|page=[2-9]|\/\d+$/.test(path)) { tp.push(path); try { localStorage.setItem('umc_tabp_' + (D.type || 'a'), JSON.stringify(TAB_PATHS)); } catch (e) {} } }
    if (cacheable(path, opt) && CACHE[path] && Date.now() - CACHE[path].t < 60000) {
      if (Date.now() - CACHE[path].t > 8000) api(path, { keep: 1, fresh: 1, store: 1 }).catch(function () {});
      return Promise.resolve(clone(CACHE[path].d));
    }
    if (opt.method && opt.method !== 'GET') { /* a change: forget the answers it can affect (same section, the counts, overviews) */
      var base = path.split('?')[0].split('/').slice(0, 2).join('/');
      Object.keys(CACHE).forEach(function (k) { if (k.indexOf(base) === 0 || (k === 'me' && base !== 'me/saved') || /overview|staff\/ads|me\/ads/.test(k) && /ads|sold|feature|approve|reject/.test(path)) delete CACHE[k]; });
    }
    return net(path, opt).then(function (j) { if ((!opt.method || opt.method === 'GET') && (opt.store || cacheable(path, opt)) && !NO_CACHE.test(path)) CACHE[path] = { t: Date.now(), d: clone(j) }; if (opt.method && opt.method !== 'GET' && LIVE.fn && !/badges|read$|saved|messages/.test(path)) { clearTimeout(LIVE.t); LIVE.t = setTimeout(function () { LIVE.fn(1); }, 300); } return j; });
  }
  /* the numbers on the tabs refresh themselves right after any change (1.9.33) */
  var LIVE = { fn: null, t: 0 };
  function net(path, opt) {
    /* answers already inside the page (first visit of My account): used once, no waiting */
    if ((!opt.method || opt.method === 'GET') && D.boot && Object.prototype.hasOwnProperty.call(D.boot, path)) { var bv = D.boot[path]; delete D.boot[path]; return Promise.resolve(JSON.parse(JSON.stringify(bv))); }
    if (D.boot && (opt.method && opt.method !== 'GET')) D.boot = null; /* after any change the page asks the server again */
    if (D.boot && !D.bootT) D.bootT = setTimeout(function () { D.boot = null; }, 4000);
    var g = gen, keep = opt.keep || (opt.method && opt.method !== 'GET');
    var multipart = opt.body instanceof FormData;
    return window.memberRequest({path:path, method:opt.method || 'GET', body:multipart ? Array.from(opt.body) : opt.body, multipart:multipart})
      .then(function(j) { if (g !== gen && !keep) return new Promise(function(){}); return j; },
        function(e) { throw apiErr(e || I.error); });
  }
  function apiErr(m) { var e = new Error(m); e.api = 1; return e; }
  var gen = 0;
  var tt;
  function toast(msg, err) { var t = $('#sa-toast'); t.textContent = msg; t.className = 'sa-toast on' + (err ? ' err' : ''); clearTimeout(tt); tt = setTimeout(function () { t.className = 'sa-toast'; }, err ? 5000 : 3200); }
  function fail(e) { if (e && !e.api && window.console) console.warn(e); toast(e && e.api && e.message ? e.message : I.error, true); }
  function msgOf(e) { return e && e.api && e.message ? e.message : I.error; }
  /* never show technical errors: anything unexpected is logged quietly */
  window.addEventListener('unhandledrejection', function (e) { if (e && e.preventDefault) e.preventDefault(); });
  function money(v) { v = +v; if (!isFinite(v)) return ''; return D.cur + ' ' + v.toLocaleString('en-IN'); }
  function busy(b, on) { if (b) { b.classList.toggle('busy', !!on); b.disabled = !!on; } }
  function modal(html, wide) {
    var m = document.createElement('div'); m.className = 'sa-modal';
    m.innerHTML = '<div class="sa-modal-c' + (wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(m); document.body.style.overflow = 'hidden';
    function close() { if (m.parentNode) m.parentNode.removeChild(m); document.body.style.overflow = ''; document.removeEventListener('keydown', k); }
    function k(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', k);
    m.addEventListener('mousedown', function (e) { if (e.target === m) close(); });
    on(m, 'click', '[data-close]', close);
    enhance(m);
    var f = $('input,textarea,select,button.sa-btn-dark', m); if (f) setTimeout(function () { f.focus(); }, 30);
    return { el: m, close: close };
  }
  function confirmBox(text, okLabel, danger) {
    return new Promise(function (res) {
      var m = modal('<h2>' + esc(text) + '</h2><div class="sa-modal-a"><button class="sa-btn sa-btn-light" data-close>' + esc(I.cancel) + '</button><button class="sa-btn ' + (danger ? 'sa-btn-red' : 'sa-btn-dark') + '" data-ok>' + esc(okLabel) + '</button></div>');
      $('[data-ok]', m.el).addEventListener('click', function () { m.close(); res(true); });
      m.el.addEventListener('click', function (e) { if (e.target.hasAttribute('data-close')) res(false); });
    });
  }
  function promptBox(title, label, okLabel) {
    return new Promise(function (res) {
      var m = modal('<h2>' + esc(title) + '</h2><label class="sa-f"><span>' + esc(label) + '</span><textarea rows="4"></textarea></label><div class="sa-modal-a"><button class="sa-btn sa-btn-light" data-close>' + esc(I.cancel) + '</button><button class="sa-btn sa-btn-red" data-ok>' + esc(okLabel) + '</button></div>');
      $('[data-ok]', m.el).addEventListener('click', function () { var v = $('textarea', m.el).value; m.close(); res(v); });
    });
  }
  function empty(title, text, btn) { return '<div class="sa-empty"><b>' + esc(title) + '</b>' + (text ? esc(text) : '') + (btn || '') + '</div>'; }
  function st(s, label) { return '<span class="sa-st sa-st-' + esc(s) + '"><i></i>' + esc(label) + '</span>'; }
  function pager(cur, pages, go) {
    if (pages < 2) return '';
    return '<div class="sa-pager"><button class="sa-btn sa-btn-light sa-btn-sm" data-page="' + (cur - 1) + '"' + (cur <= 1 ? ' disabled' : '') + '>' + esc(I.prev) + '</button><span>' + cur + ' / ' + pages + '</span><button class="sa-btn sa-btn-light sa-btn-sm" data-page="' + (cur + 1) + '"' + (cur >= pages ? ' disabled' : '') + '>' + esc(I.next) + '</button></div>';
  }

  /* ---- SajiloWay dropdowns: shared component (select.js) */
  /* A black marker that slides to the chosen tab / chip (section tabs, filter chips …) */
  function marker(box, sel) {
    if (!box || box.__mk) return; box.__mk = 1; box.classList.add('has-mk');
    var m = document.createElement('i'); m.className = 'sa-mk'; m.setAttribute('aria-hidden', 'true'); box.insertBefore(m, box.firstChild);
    function place(now) {
      var on = box.querySelector(sel + '.on');
      if (!on || !on.offsetWidth) { m.style.opacity = 0; return; }
      if (now || m.style.opacity === '0' || !m.style.width) m.style.transition = 'none';
      m.style.opacity = 1; m.style.width = on.offsetWidth + 'px'; m.style.height = on.offsetHeight + 'px';
      m.style.transform = 'translate(' + on.offsetLeft + 'px,' + on.offsetTop + 'px)';
      if (m.style.transition === 'none') { void m.offsetWidth; m.style.transition = ''; }
    }
    new MutationObserver(function () { place(); }).observe(box, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    if (window.ResizeObserver) new ResizeObserver(function () { place(1); }).observe(box);
    requestAnimationFrame(function () { place(1); });
  }
  function enhance(root) {
    root = root || APP;
    if (window.SajiloSelect) SajiloSelect.enhance(root, { search: I.search });
    /* choice switches (Ad type, Condition, Price type …): the black marker slides to the new choice */
    $$('.sa-seg', root).forEach(function (g) {
      if (g.__ind) return; g.__ind = 1;
      var ind = document.createElement('i'); ind.className = 'sa-seg-ind'; ind.setAttribute('aria-hidden', 'true'); g.insertBefore(ind, g.firstChild); g.classList.add('has-ind');
      function place(now) {
        var c = g.querySelector('input:checked'), sp = c && c.nextElementSibling;
        if (!sp || !sp.offsetWidth) { ind.style.opacity = 0; return; }
        if (now) ind.style.transition = 'none';
        ind.style.opacity = 1; ind.style.width = sp.offsetWidth + 'px'; ind.style.height = sp.offsetHeight + 'px';
        var lb = sp.parentNode; ind.style.transform = 'translate(' + (lb.offsetLeft + sp.offsetLeft) + 'px,' + (lb.offsetTop + sp.offsetTop) + 'px)';
        if (now) { void ind.offsetWidth; ind.style.transition = ''; }
      }
      g.addEventListener('change', function () { place(); });
      requestAnimationFrame(function () { place(1); });
      if (window.ResizeObserver) new ResizeObserver(function () { place(1); }).observe(g);
    });
    /* filter chips: the black marker slides to the chosen one */
    $$('.sa-chips', root).forEach(function (c) { marker(c, '.sa-chip'); });
    /* filter chips: the chosen one is always in view */
    $$('.sa-chips', root).forEach(function (c) { var on = c.querySelector('.on'); if (on && c.scrollWidth > c.clientWidth) c.scrollLeft = on.offsetLeft - (c.clientWidth - on.offsetWidth) / 2; });
  }
  function closeSel() { if (window.SajiloSelect) SajiloSelect.close(); }

  /* ---- avatar menu */
  on(APP, 'click', '.sa-dd > button', function (e, b) { e.stopPropagation(); b.parentNode.classList.toggle('open'); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.sa-menu')) $$('.sa-dd.open').forEach(function (d) { d.classList.remove('open'); }); });

  /* ---- location chain: Province → City → Area */
  function locChain(value) {
    var L = D.locs || [], by = {};
    L.forEach(function (l) { by[l.id] = l; });
    function kids(p) { return L.filter(function (l) { return +l.p === +p; }); }
    var root = 0; while (kids(root).length === 1 && kids(kids(root)[0].id).length) root = kids(root)[0].id;
    var path = []; var x = +value; while (x && by[x] && x !== root) { path.unshift(x); x = +by[x].p; }
    var wrap = document.createElement('div'); wrap.className = 'sa-f3';
    var labels = [I.province, I.city, I.area], sels = [];
    labels.forEach(function (lab, i) {
      var l = document.createElement('label'); l.className = 'sa-f'; l.innerHTML = '<span>' + esc(lab) + '</span><select data-level="' + i + '"></select>';
      wrap.appendChild(l); sels.push($('select', l));
    });
    function fill(i, parent, val) {
      var k = i === 0 ? kids(root) : (parent ? kids(parent) : []);
      sels[i].innerHTML = '<option value="">—</option>' + k.map(function (l) { return '<option value="' + l.id + '">' + esc(l.n) + '</option>'; }).join('');
      sels[i].disabled = i > 0 && !k.length; if (val) sels[i].value = String(val);
    }
    fill(0, 0, path[0]); fill(1, path[0], path[1]); fill(2, path[1], path[2]);
    sels.forEach(function (s, i) { s.addEventListener('change', function () { for (var j = i + 1; j < 3; j++) fill(j, j === i + 1 ? s.value : 0); wrap.dispatchEvent(new Event('loc', { bubbles: true })); }); });
    return {
      el: wrap,
      get: function () { var v = ''; sels.forEach(function (s) { if (s.value) v = s.value; }); return v ? +v : 0; },
      name: function () { var n = []; sels.forEach(function (s) { var o = s.options[s.selectedIndex]; if (o && o.value) n.push(o.textContent); }); return n.reverse().slice(0, 2).join(', '); }
    };
  }

  /* ---- photo resize before upload (smaller files = faster on mobile data) */
  function shrink(file) {
    return new Promise(function (res) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || !window.createImageBitmap) return res(file);
      createImageBitmap(file).then(function (bmp) {
        var max = 2000, w = bmp.width, h = bmp.height;
        if (w <= max && h <= max && file.size < 1.5e6) return res(file);
        var r = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
        c.width = Math.round(w * r); c.height = Math.round(h * r);
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        c.toBlob(function (b) { res(b ? new File([b], 'photo.jpg', { type: 'image/jpeg' }) : file); }, 'image/jpeg', 0.86);
      }).catch(function () { res(file); });
    });
  }
  function upload(file, path) { return shrink(file).then(function (f) { var fd = new FormData(); fd.append('file', f, f.name || 'photo.jpg'); return api(path || 'me/upload', { method: 'POST', body: fd }); }); }

  /* ---- router */
  function replaceHash(a,b,url) { try { history.replaceState(a,b,url); } catch {} }
  var views = {}, cur = '', curArg = '';
  function go(hash) { if (location.hash !== '#' + hash) location.hash = hash; else route(); }
  window.addEventListener('member-refresh',function(){
    CACHE = {}; D.boot = null;
    if (['ads','overview','saved'].includes(cur) && !document.querySelector('.sa-modal') && !document.querySelector('input:focus')) route();
  });
  function route() {
    var wp = document.querySelector('.sa-wzpop'); if (wp && wp.__close) wp.__close();
    var h = (location.hash || '#overview').slice(1).split('/'), tab = h[0] || 'overview';
    if (!views[tab]) tab = 'overview';
    if (cur === 'post' && tab !== 'post' && wizardDirty && !window.confirm(I.leave)) { replaceHash(null, '', '#post' + (curArg ? '/' + curArg : '')); return; }
    cur = tab; curArg = h[1] || '';
    $$('[data-tab]', APP).forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-tab') === tab); });
    var pill = $('.sa-nav .sa-pill.on', APP), nav = $('.sa-nav', APP);
    if (pill && nav && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: pill.offsetLeft - (nav.clientWidth - pill.offsetWidth) / 2, behavior: 'smooth' });
    closeSel(); gen++; stopPoll();
    var fresh = MAIN.cloneNode(false); MAIN.parentNode.replaceChild(fresh, MAIN); MAIN = fresh;
    MAIN.innerHTML = '<div class="sa-skel"><i></i><i></i><i></i></div>';
    window.scrollTo(0, 0);
    var g = gen;
    try {
      Promise.resolve(views[tab](curArg)).catch(function (e) { if (g === gen) { if (!e.api && window.console) console.warn(e); MAIN.innerHTML = '<div class="sa-card">' + empty(msgOf(e)) + '</div>'; } });
    } catch (e) { if (window.console) console.warn(e); MAIN.innerHTML = '<div class="sa-card">' + empty(I.error) + '</div>'; }
  }
  var pollT = null;
  function stopPoll() { clearTimeout(pollT); pollT = null; }
  function show(html) { MAIN.innerHTML = '<div class="sa-view">' + html + '</div>'; enhance(MAIN); }
  /* the list area of the current section (a detached box when the section is gone, so nothing breaks) */
  function list() { return $('#sa-list', MAIN) || document.createElement('div'); }
  function setBadge(name, n) { n = +n || 0; $$('[data-badge="' + name + '"]', APP).forEach(function (b) { var was = +b.textContent || 0; b.textContent = n > 99 ? '99+' : n; b.hidden = !n; if (n > was) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }); }
  /* the count on each status chip (My ads, staff Ads): a small badge, yellow when something waits or was rejected */
  function paintChips(c) {
    if (!c) return;
    $$('.sa-chips [data-st]', MAIN).forEach(function (b) {
      var k = b.getAttribute('data-st'), n = +(k ? c[k] : c.all) || 0, em = $('em', b);
      if (!em) { b.insertAdjacentHTML('beforeend', '<em></em>'); em = $('em', b); }
      var was = em.textContent; em.textContent = n; em.hidden = !n; em.classList.toggle('hot', !!n && (k === 'pending' || k === 'umc_rejected'));
      if (was !== '' && was !== String(n)) { em.classList.remove('pop'); void em.offsetWidth; em.classList.add('pop'); }
    });
  }
  window.addEventListener('hashchange', route);
  marker($('.sa-nav', APP), '.sa-pill'); /* the black marker slides between the section tabs */
  /* every section's answers are fetched once the page is quiet, so opening any tab is instant */
  /* 1.9.35: gently – one section at a time, only the sections used most, never on a slow or data-saving connection */
  (function () {
    var cn = navigator.connection || {}; if (cn.saveData || /2g|3g/.test(cn.effectiveType || '')) return;
    var q = Object.keys(TAB_PATHS).filter(function (t) { return t !== cur && t !== 'post'; }).slice(0, 3);
    function next() { var t = q.shift(); if (!t) return; if (t !== cur) prefetch(t); setTimeout(next, 1500); }
    (window.requestIdleCallback || function (f) { setTimeout(f, 2500); })(next, { timeout: 4000 });
  })();
  /* someone who is away from the page does not need the numbers refreshed */
  var lastAct = Date.now();
  ['pointerdown', 'keydown', 'scroll', 'touchstart', 'mousemove'].forEach(function (ev) { window.addEventListener(ev, function () { lastAct = Date.now(); }, { passive: true }); });
  function awake() { return !document.hidden && Date.now() - lastAct < 180000; }
  /* opening a section is instant: its answers are fetched as soon as the pointer or finger is on its tab */
  ['pointerenter', 'touchstart', 'focusin'].forEach(function (ev) {
    APP.addEventListener(ev, function (e) { var t = e.target.closest && e.target.closest('[data-tab]'); if (t && t.getAttribute('data-tab') !== cur) prefetch(t.getAttribute('data-tab')); }, { passive: true, capture: ev === 'pointerenter' });
  });
  var wizardDirty = false;
  window.addEventListener('beforeunload', function (e) { if (wizardDirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ---- ad rows */
  /* ---- featuring: the places an ad can be featured, with an example sketch and price */
  function featCards(sel, none) {
    var F = D.feature || [];
    return '<div class="sa-fopts">' + (none ? '<button type="button" class="sa-fopt sa-fnone' + (!sel ? ' on' : '') + '" data-fk=""><b>' + esc(I.noThanks) + '</b><small>' + esc(I.noThanksTip) + '</small></button>' : '') +
      F.map(function (o) {
        return '<button type="button" class="sa-fopt' + (sel === o.key ? ' on' : '') + '" data-fk="' + esc(o.key) + '"><span class="sa-fex">' + o.svg + '</span><b>' + esc(o.title) + '</b><small>' + esc(o.where) + '</small><span class="sa-fpr"><em>' + esc(o.priceText) + '</em> ' + esc(o.daysText) + '</span></button>';
      }).join('') + '</div>';
  }
  function featureBox(id) {
    return new Promise(function (res) {
      var pick = '';
      var m = modal('<h2>' + esc(I.featureTitle) + '</h2><p>' + esc(I.featureIntro) + '</p>' + featCards('', false) +
        '<p class="sa-ferr" hidden></p><div class="sa-modal-a">' + (D.advertise ? '<a class="sa-btn sa-btn-light sa-fmore" href="' + esc(D.advertise) + '" target="_blank" rel="noopener">' + esc(I.knowMore) + ' ↗</a>' : '') +
        '<button class="sa-btn sa-btn-light" data-close>' + esc(I.cancel) + '</button><button class="sa-btn sa-btn-dark" data-ok>' + ic('star') + esc(I.sendRequest) + '</button></div>', true);
      on(m.el, 'click', '.sa-fopt', function (e, b) { pick = b.getAttribute('data-fk'); $$('.sa-fopt', m.el).forEach(function (x) { x.classList.toggle('on', x === b); }); $('.sa-ferr', m.el).hidden = true; });
      $('[data-ok]', m.el).addEventListener('click', function () {
        var b = this, er = $('.sa-ferr', m.el);
        if (!pick) { er.textContent = I.pickPlace; er.hidden = false; return; }
        busy(b, 1);
        api('me/ads/' + id + '/feature', { method: 'POST', body: { type: pick } }).then(function (r) { m.close(); toast(r.msg); res(r); }).catch(function (e) { busy(b, 0); er.textContent = msgOf(e); er.hidden = false; });
      });
    });
  }
  function promoTag(r) {
    if (!r.promo) return '';
    return r.promo.status === 'requested' ? st('pending', I.featReq) : st('feat', '★ ' + (r.promo.until ? I.featUntil.replace('%s', r.promo.until) : I.featured));
  }

  /* staff see every ad's ID (tap to copy) */
  function adId(id, all) { return id && (all || D.type === 'staff') ? '<button type="button" class="sa-adid" data-copyid="' + id + '" title="' + esc(I.adIdCopy || '') + '">ID ' + id + '</button>' : ''; }
  function adRow(r, acts) {
    var sxp = r.sx && SXI[r.sx.p] ? r.sx.p : '';
    return '<article class="sa-adrow" data-id="' + r.id + '"><div class="sa-thumb' + (r.img ? '' : (sxp ? ' sx-tile sx-' + sxp : ' noimg')) + '"' + (r.img ? ' style="background-image:url(\'' + esc(r.img) + '\')"' : '') + '>' + (sxp ? '<a class="sa-sxm sx-' + sxp + '" href="' + esc(r.sx.url) + '" target="_blank" rel="noopener" title="' + esc({ facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok' }[sxp]) + '" aria-label="' + esc({ facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok' }[sxp]) + '">' + SXI[sxp] + '</a>' : '') + '</div>' +
      '<div><div class="sa-tags">' + adId(r.id, 1) + (r.so ? st('umc_archived', r.so) : st(r.status, r.sl)) + (r.promo ? promoTag(r) : (r.f ? st('feat', '★') : '')) + '</div>' +
      '<h3>' + (r.url ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.t) + '</a>' : esc(r.t)) + '</h3>' +
      '<div class="sa-meta"><span class="sa-price">' + esc(r.p || '—') + '</span>' + (r.c ? '<span>' + esc(r.c) + '</span>' : '') + (r.l ? '<span>' + esc(r.l) + '</span>' : '') + '<span>' + esc(r.d) + '</span>' + (r.status === 'publish' ? '<span>' + r.views + ' ' + esc(I.views) + '</span>' : '') + (r.seller && D.type === 'staff' ? '<span>' + esc(I.seller) + ': ' + esc(r.seller) + '</span>' : '') + '</div>' +
      (r.reason ? '<div class="sa-reason"><b>' + esc(I.reason) + ':</b> ' + esc(r.reason) + '</div>' : '') + (r.note ? '<div class="sa-note">' + ic('clock') + '<span>' + esc(r.note) + '</span></div>' : '') + '</div>' +
      '<div class="sa-row-acts">' + acts + '</div></article>';
  }
  function btn(label, attrs, style, icon) { return '<button type="button" class="sa-btn sa-btn-sm sa-btn-' + (style || 'soft') + '" ' + attrs + '>' + (icon ? ic(icon) : '') + esc(label) + '</button>'; }

  on(document, 'click', '[data-copyid]', function (e, b) {
    e.preventDefault(); e.stopPropagation();
    var v = b.getAttribute('data-copyid'), done = function () { toast((I.adIdCopied || 'Copied') + ': ' + v); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(done, done); else done();
  });
  account();
  route();

  /* ================================================================ MY ACCOUNT */
  /* The ad wizard (all steps). Members post / edit here; staff edit any ad with it in a pop-up (opt.staff). */
  function wizard(ad, opt) {
    opt = opt || {}; var me = opt.me || D.me || {}, counts = null;
    var S = ad ? { id: ad.id, cat: +ad.fields.category, title: ad.title, content: ad.content, f: ad.fields, attrs: ad.attrs || {}, images: ad.images || [], promo: !!(ad.row && (ad.row.promo || ad.row.f)) } :
      { id: 0, cat: 0, title: '', content: '', f: { listing_type: 'sale', condition: '', price: '', price_type: 'fixed', price_unit: '', price_discount: '', location: me.loc || '', address: '', ext_url: '' }, attrs: {}, images: [] };
    var step = 0, loc = null, uploading = 0, catTypes = [], attrDefs = [], catHint = null;
    function top(id) { for (var i = 0; i < D.cats.length; i++) { var t = D.cats[i]; if (t.id === +id) return t; for (var j = 0; j < t.c.length; j++) if (t.c[j].id === +id) return t; } return null; }
    function catName(id) { var t = top(id); if (!t) return ''; if (t.id === +id) return t.n; var s = t.c.filter(function (c) { return c.id === +id; })[0]; return t.n + ' › ' + (s ? s.n : ''); }
    function seg(name, opts, val) { return '<div class="sa-seg">' + opts.map(function (o) { return '<label><input type="radio" name="' + name + '" value="' + esc(o[0]) + '"' + (String(val) === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>'; }).join('') + '</div>'; }
    var steps = [I.step1, I.step2, I.step3, I.step4, I.step5];
    show('<div class="sa-head"><h1 class="sa-h1">' + esc(ad ? I.edit + ': ' + ad.title : I.postAd) + '</h1>' + (opt.staff ? '<button type="button" class="sa-round sa-wzx" data-wzclose aria-label="' + esc(I.cancel) + '">' + ic('x') + '</button>' : '') + '</div>' +
      '<ol class="sa-steps">' + steps.map(function (s, i) { return '<li data-step="' + i + '"><b>' + (i + 1) + '</b><span>' + esc(s) + '</span></li>'; }).join('') + '</ol>' +
      '<div class="sa-wz"><div>' +
      // 1 category
      '<section class="sa-step sa-card" data-step="0"><div class="sa-card-h"><h2>' + esc(I.pickCat) + '</h2></div><div class="sa-tiles">' + D.cats.map(function (c) { return '<button type="button" class="sa-tile" data-top="' + c.id + '"><i><svg viewBox="0 0 24 24">' + c.ic + '</svg></i><b>' + esc(c.n) + '</b></button>'; }).join('') + '</div><div class="sa-subs" hidden><h3>' + esc(I.pickSub) + '</h3><div class="sa-cchips"></div></div>' +
      (D.social ? '<div class="sa-sx" id="w-sx" hidden><div class="sa-sx-h"><span class="sa-sx-ic">' + D.social.p.map(function (p) { return '<i class="sx-' + p + '">' + SXI[p] + '</i>'; }).join('') + '</span><div><h3>' + esc(I.sxTitle) + '</h3><small>' + esc(I.sxText) + '</small></div></div>' +
        '<div class="sa-sx-in"><input type="url" id="w-sxu" inputmode="url" autocomplete="off" placeholder="' + esc(I.sxPh) + '" value="' + esc(S.f.social_url || '') + '"><button type="button" class="sa-btn sa-btn-dark" data-sxgo>' + ic('arrow') + '<span>' + esc(I.sxGo) + '</span></button></div><div id="w-sxr" aria-live="polite"></div></div>' : '') +
      '</section>' +
      // 2 details
      '<section class="sa-step sa-card" data-step="1"><label class="sa-f"><span>' + esc(I.title) + '<em class="sa-req">' + esc(I.required) + '</em></span><input type="text" id="w-title" maxlength="120" placeholder="' + esc(I.titlePh) + '" value="' + esc(S.title) + '"></label>' +
      '<label class="sa-f"><span>' + esc(I.desc) + '<em class="sa-req">' + esc(I.required) + '</em></span><textarea id="w-desc" rows="7" placeholder="' + esc(I.descPh) + '">' + esc(S.content) + '</textarea></label>' +
      '<div class="sa-f2"><div class="sa-f"><span>' + esc(I.adType) + '</span><div id="w-types"></div></div><div class="sa-f" id="w-condf"><span>' + esc(I.condition) + '</span>' + seg('w-cond', D.opts.cond, S.f.condition || '') + '</div></div>' +
      '<label class="sa-f" id="w-extf" hidden><span><b id="w-xlab" style="font-weight:inherit"></b> <small class="sa-opt">' + esc(I.extNote) + '</small></span><input type="url" id="w-ext" inputmode="url" placeholder="https://" value="' + esc(S.f.ext_url || '') + '"></label>' +
      '<div id="w-attrs"></div></section>' +
      // 3 price & place
      '<section class="sa-step sa-card" data-step="2"><div class="sa-f"><span>' + esc(I.priceType) + '</span>' + seg('w-ptype', D.opts.ptypes, S.f.price_type || 'fixed') + '</div>' +
      '<div class="sa-f2"><label class="sa-f" id="w-pricef"><span><b id="w-plab" style="font-weight:inherit">' + esc(I.price) + '</b><em class="sa-req">' + esc(I.required) + '</em></span><span class="sa-money"><b>' + esc(D.cur) + '</b><input type="number" id="w-price" min="0" step="1" inputmode="numeric" value="' + esc(S.f.price) + '"></span></label>' +
      '<label class="sa-f"><span>' + esc(I.per) + '</span><select id="w-unit">' + D.opts.units.map(function (u) { return '<option value="' + esc(u[0]) + '"' + (String(S.f.price_unit || '') === u[0] ? ' selected' : '') + '>' + esc(u[0] ? u[1] : I.once) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="sa-f"><span>' + esc(I.location) + '<em class="sa-req">' + esc(I.required) + '</em></span><div id="w-loc"></div>' +
      (D.near && 'near.js' ? '<div class="sa-near"><button type="button" class="sa-btn sa-btn-light sa-btn-sm" id="w-near"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg><span>' + esc((D.near.t || {}).use || 'Use my location') + '</span></button><span class="sa-nearm" id="w-nearm" role="status" hidden></span>' +
        (D.mapLink ? '<label class="sa-nearpin" id="w-nearpin" hidden><input type="checkbox" id="w-nearpinc"> <span>' + esc((D.near.t || {}).pin || '') + '</span></label>' : '') + '</div>' : '') + '</div>' +
      '<label class="sa-f"><span>' + esc(I.address) + '</span><input type="text" id="w-addr" value="' + esc(S.f.address || '') + '"></label>' +
      (D.mapLink ? '<label class="sa-f" id="w-mapf"><span>' + esc(I.mapLink) + ' <small class="sa-opt">' + esc(I.mapOpt) + '</small></span><input type="url" id="w-map" inputmode="url" autocomplete="off" placeholder="https://maps.app.goo.gl/…" value="' + esc(S.f.map_url || '') + '"><small class="sa-help sa-maph">' + esc(I.mapHelp) + '</small></label>' : '') + '</section>' +
      // 4 photos
      '<section class="sa-step sa-card" data-step="3"><div class="sa-card-h"><h2>' + esc(I.photos) + '<em class="sa-req" id="w-phreq">' + esc(I.required) + '</em></h2><small>' + esc(I.photosHelp) + '</small></div><div class="sa-note sa-sx-note" id="w-phsx" hidden>' + esc(I.sxPhotosOpt || '') + '</div><div class="sa-photos" id="w-photos"></div></section>' +
      // 5 review
      '<section class="sa-step sa-card sa-review" data-step="4"><div class="sa-card-h"><h2>' + esc(I.review) + '</h2></div><div id="w-review"></div></section>' +
      '<div class="sa-wz-nav"><button type="button" class="sa-btn sa-btn-light" data-wz="prev" aria-label="' + esc(I.back) + '">' + ic('back') + '<span class="sa-bt">' + esc(I.back) + '</span></button><span class="sa-wz-err" aria-live="polite"></span>' +
      '<button type="button" class="sa-btn sa-btn-soft" data-wz="draft" hidden>' + esc(I.saveDraft) + '</button><button type="button" class="sa-btn sa-btn-dark sa-next" data-wz="next">' + esc(I.continue) + ic('arrow') + '</button><button type="button" class="sa-btn sa-btn-yellow sa-next" data-wz="send" hidden>' + ic('check') + esc(opt.staff ? I.save : I.submit) + '</button></div>' +
      '</div><aside class="sa-card sa-pv"><span class="sa-st"><i></i>' + esc(I.preview) + '</span><div class="sa-pv-img"></div><small id="pv-cat"></small><b id="pv-t"></b><small id="pv-l"></small><span class="sa-pp" id="pv-p"></span></aside></div>');

    // category
    function showSubs(t, sel) {
      $$('.sa-tile', MAIN).forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-top') === t.id); });
      var box = $('.sa-subs', MAIN); box.hidden = false;
      $('.sa-cchips', box).innerHTML = '<button type="button" class="sa-cchip" data-cat="' + t.id + '">' + esc(I.allOf.replace('%s', t.n)) + '</button>' + t.c.filter(function (c) { return c.v || c.id === sel; }).map(function (c) { return '<button type="button" class="sa-cchip d' + c.d + '" data-cat="' + c.id + '">' + esc(c.n) + '</button>'; }).join('');
      mark();
    }
    function mark() { $$('.sa-cchip', MAIN).forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-cat') === S.cat); }); }
    function setCat(id) { var changed = S.cat !== +id; S.cat = +id; mark(); wizardDirty = true; err(''); hints(); preview(); if (changed) { catTypes = []; catHint = null; loadAttrs(); } sxShow(); }
    /* examples, price label, ad types and "condition" that fit the chosen category */
    function hints() {
      var t = top(S.cat), H = (D.hints && D.hints[t ? t.type : 'general']) || (D.hints && D.hints.general) || null;
      if (!H) { $('#w-types').innerHTML = seg('w-type', D.opts.types, S.f.listing_type || 'sale'); enhance($('#w-types')); return; }
      $('#w-title').placeholder = catHint ? catHint.t : H.t; $('#w-desc').placeholder = catHint ? catHint.d : H.d; $('#w-plab').textContent = H.p;
      var types = D.opts.types.filter(function (o) { return H.types.indexOf(o[0]) > -1; });
      if (!types.length) types = D.opts.types;
      /* the sub-category can narrow it further (Properties for rent → For rent only) */
      if (catTypes.length) { var nt = types.filter(function (o) { return catTypes.indexOf(o[0]) > -1; }); if (nt.length) types = nt; }
      if (!types.some(function (o) { return o[0] === S.f.listing_type; })) S.f.listing_type = types[0][0];
      $('#w-types').innerHTML = seg('w-type', types, S.f.listing_type); enhance($('#w-types'));
      $('#w-condf').hidden = !H.cond; if (!H.cond) S.f.condition = '';
      $('#w-extf').hidden = !H.x; if (H.x) $('#w-xlab').textContent = H.x; else { S.f.ext_url = ''; $('#w-ext').value = ''; }
      if (H.unit && !S.f.price_unit && !S.id) { S.f.price_unit = H.unit; var u = $('#w-unit'); if (u) { u.value = H.unit; u.dispatchEvent(new Event('change')); } }
    }
    on(MAIN, 'click', '.sa-tile', function (e, b) { var t = top(b.getAttribute('data-top')); showSubs(t, 0); setCat(t.id); $('.sa-subs', MAIN).scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    on(MAIN, 'click', '.sa-cchip', function (e, b) { setCat(b.getAttribute('data-cat')); });
    if (S.cat && top(S.cat)) showSubs(top(S.cat), S.cat);

    // details for the category (1.9.34: only what fits the sub-category; some appear only when another answer needs them)
    function attrsShown() {
      /* answers that follow the ad type (For rent / For sale) */
      attrDefs.forEach(function (a) {
        if (!a.lt) return;
        var f = $('[data-af="' + a.k + '"]', MAIN), v = a.lt[S.f.listing_type];
        if (v) { S.attrs[a.k] = v; var i = f && $('[data-attr]', f); if (i && i.value !== v) { i.value = v; } }
        if (f) f.hidden = !!v;
      });
      attrDefs.forEach(function (a) {
        if (!a.w) return;
        var f = $('[data-af="' + a.k + '"]', MAIN); if (!f) return;
        var on = a.w.in.indexOf(String(S.attrs[a.w.k] == null ? '' : S.attrs[a.w.k])) > -1;
        if (f.hidden === !on) return;
        f.hidden = !on;
        if (!on) { delete S.attrs[a.k]; var i = $('[data-attr]', f); if (i) { i.value = ''; if (i.tagName === 'SELECT') i.dispatchEvent(new Event('change')); } }
        else { f.classList.remove('sa-af-in'); void f.offsetWidth; f.classList.add('sa-af-in'); }
      });
    }
    function loadAttrs() {
      var box = $('#w-attrs'); if (!S.cat) { box.innerHTML = ''; return; }
      var forCat = S.cat;
      api('me/attrs?cat=' + S.cat).then(function (r) {
        if (forCat !== S.cat) return;
        var list = Array.isArray(r) ? r : (r.a || []); catTypes = Array.isArray(r) ? [] : (r.t || []); attrDefs = list;
        /* answers from another category do not travel with the ad */
        var keep = {}; list.forEach(function (a) { keep[a.k] = 1; }); Object.keys(S.attrs).forEach(function (k) { if (!keep[k]) delete S.attrs[k]; });
        catHint = Array.isArray(r) ? null : (r.h && r.h.t ? r.h : null);
        hints();
        var ask = list.filter(function (a) { if (a.v != null) { S.attrs[a.k] = a.v; return false; } return true; });
        if (!ask.length) { box.innerHTML = ''; return; }
        box.innerHTML = '<h3 style="font:400 18px/1.3 var(--sa-font);margin:12px 0 14px">' + esc(I.extra) + '</h3><div class="sa-attrs">' + ask.map(function (a) {
          var v = S.attrs[a.k] == null ? '' : S.attrs[a.k], lab = '<span>' + esc(a.l + (a.u ? ' (' + a.u + ')' : '')) + '</span>', fa = ' data-af="' + esc(a.k) + '"';
          if (a.o && a.o.length && (a.type === 'select' || a.type === 'yesno')) return '<label class="sa-f"' + fa + '>' + lab + '<select data-attr="' + esc(a.k) + '"><option value="">—</option>' + a.o.map(function (o) { return '<option' + (String(v) === String(o) ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></label>';
          var dl = a.s && a.s.length ? '<datalist id="dl-' + esc(a.k) + '">' + a.s.map(function (o) { return '<option value="' + esc(o) + '">'; }).join('') + '</datalist>' : '';
          return '<label class="sa-f"' + fa + '>' + lab + '<input data-attr="' + esc(a.k) + '" type="' + (a.type === 'number' ? 'number' : a.type === 'date' ? 'date' : 'text') + '" step="any" value="' + esc(v) + '"' + (dl ? ' list="dl-' + esc(a.k) + '" autocomplete="off" placeholder="' + esc(I.typeOrPick || '') + '"' : '') + '>' + dl + '</label>';
        }).join('') + '</div>';
        enhance(box); attrsShown();
      }).catch(function () {});
    }
    loadAttrs();
    on(MAIN, 'change', '[data-attr]', function (e, i) { S.attrs[i.getAttribute('data-attr')] = i.value; wizardDirty = true; attrsShown(); });
    on(MAIN, 'input', '[data-attr]', function (e, i) { S.attrs[i.getAttribute('data-attr')] = i.value; });

    // AI ads (1.9.38): read the seller's own post and fill in the ad from it
    var SX = null; /* { post, fill } from the last read */
    function sxShow() { var b = $('#w-sx'); if (b) b.hidden = !S.cat; }
    function sxCard() {
      var r = $('#w-sxr'); if (!r) { photoReq(); return; }
      if (!S.f.social_url) { r.innerHTML = ''; photoReq(); return; }
      var p = SX && SX.post, pl = p ? p.p : sxPlat(S.f.social_url), name = { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok' }[pl] || '';
      var got = SX && SX.got ? SX.got : [];
      r.innerHTML = '<div class="sa-sx-ok"><span class="sa-sx-mk sx-' + esc(pl) + '"' + (p && p.th ? ' style="background-image:url(\'' + esc(p.th) + '\')"' : '') + '>' + (p && p.th ? '' : (SXI[pl] || '')) + '</span><div><b>' + esc(p && p.k === 'market' ? I.sxMarket : fmt(p && p.k === 'post' ? I.sxPost : I.sxVideo, name)) + (p && p.by ? ' · ' + esc(p.by) : '') + '</b><a href="' + esc(S.f.social_url) + '" target="_blank" rel="noopener">' + esc(S.f.social_url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)) + ' ↗</a></div><button type="button" class="sa-btn sa-btn-light" data-sxrm>' + esc(I.sxRemove) + '</button></div>' +
        (got.length ? '<div class="sa-sx-got"><span>' + esc(I.sxFilled) + '</span>' + got.map(function (g) { return '<i>' + ic('check') + esc(g) + '</i>'; }).join('') + '<small>' + esc(I.sxCheck) + '</small></div>' : '') +
        (SX && SX.post && !SX.post.text && !got.length ? '<div class="sa-sx-paste"><textarea id="w-sxt" rows="4" placeholder="' + esc(I.sxPaste) + '"></textarea><button type="button" class="sa-btn sa-btn-yellow" data-sxfill>' + ic('check') + esc(I.sxPasteBtn) + '</button></div>' : '') +
        (SX && SX.none ? '<small class="sa-muted">' + esc(I.sxNone) + '</small>' : '') +
        (pl === 'facebook' && p && p.k === 'video' ? '<small class="sa-sx-tip">' + esc(I.sxFbTip) + '</small>' : '') +
        '<div id="w-sxc"></div>';
      photoReq(); sxCoverDraw();
    }
    function sxPlat(u) { return /tiktok\.com/i.test(u) ? 'tiktok' : /instagram\.com|instagr\.am/i.test(u) ? 'instagram' : /facebook\.com|fb\.watch|fb\.com/i.test(u) ? 'facebook' : ''; }
    function setRadio(name, v) { var i = $('input[name=' + name + '][value="' + v + '"]', MAIN); if (i) { i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); return true; } return false; }
    function sxApply(f) {
      var got = [];
      if (!f) return got;
      if (f.title) { S.title = f.title; $('#w-title').value = f.title; got.push(I.title); }
      if (f.content && f.content.length >= 10) { S.content = f.content; $('#w-desc').value = f.content; got.push(I.desc); }
      if (f.listing_type) setRadio('w-type', f.listing_type);
      if (f.condition && !$('#w-condf').hidden && setRadio('w-cond', f.condition)) got.push(I.condition);
      if (f.price_type) { setRadio('w-ptype', f.price_type); }
      if (f.price) { S.f.price = String(f.price); $('#w-price').value = f.price; got.push($('#w-plab').textContent || I.price); }
      if (f.location) {
        var nl = locChain(f.location); if (nl.get()) { var box = $('#w-loc'); box.innerHTML = ''; box.appendChild(nl.el); enhance(nl.el); loc = nl; S.f.location = nl.get(); nl.el.addEventListener('loc', function () { S.f.location = loc.get(); preview(); }); got.push(I.location); }
      }
      if (f.address && !S.f.address) { S.f.address = f.address; $('#w-addr').value = f.address; }
      var n = 0;
      Object.keys(f.attrs || {}).forEach(function (k) {
        S.attrs[k] = f.attrs[k]; n++;
        var i = $('[data-attr="' + k + '"]', MAIN); if (i) { i.value = f.attrs[k]; i.dispatchEvent(new Event('change', { bubbles: true })); }
      });
      if (n) { attrsShown(); got.push(I.sxDetails + ' (' + n + ')'); }
      wizardDirty = true; preview();
      return got;
    }
    function sxRead(text) {
      var u = ($('#w-sxu').value || '').trim(), b = $('[data-sxgo]', MAIN);
      if (!u && !text) { err(I.sxNeedLink); $('#w-sxu').focus(); return; }
      err(''); busy(b, 1);
      api('me/social/read', { method: 'POST', body: { url: text ? '' : u, text: text || '', cat: S.cat } }).then(function (r) {
        busy(b, 0);
        if (!text) { SX = { post: r.post }; S.f.social_url = r.post.url; $('#w-sxu').value = r.post.url; }
        SX = SX || {};
        var got = sxApply(r.fill); SX.got = got; SX.none = !!text && !got.length;
        sxCard(); if (got.length) toast(I.sxFilled + ' ' + got.join(', '));
      }).catch(function (e) { busy(b, 0); err(msgOf(e)); });
    }
    if (D.social) {
      on(MAIN, 'click', '[data-sxgo]', function () { sxRead(''); });
      on(MAIN, 'click', '[data-sxfill]', function () { var t = ($('#w-sxt').value || '').trim(); if (t.length < 5) { $('#w-sxt').focus(); return; } sxRead(t); });
      on(MAIN, 'click', '[data-sxrm]', function () { S.f.social_url = ''; SX = null; $('#w-sxu').value = ''; wizardDirty = true; sxCard(); preview(); });
      $('#w-sxu').addEventListener('paste', function () { setTimeout(function () { if (/^https?:\/\//i.test($('#w-sxu').value.trim())) sxRead(''); }, 30); });
      $('#w-sxu').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); sxRead(''); } });
    }
    /* cover photo right here (1.9.43): Facebook / Instagram give no picture, so the seller adds one without going to the Photos step */
    function sxCoverDraw() {
      var el = $('#w-sxc'); if (!el) return;
      var pl = S.f.social_url ? sxPlat(S.f.social_url) : '', im = S.images[0];
      if (!pl || (pl === 'tiktok' && !im)) { el.innerHTML = ''; return; }
      var inp = '<input type="file" accept="image/jpeg,image/png,image/webp" data-sxcover hidden>';
      el.innerHTML = im
        ? '<div class="sa-sx-cov on"><span class="sa-sx-covi' + (im.up ? ' up' : '') + '" style="background-image:url(\'' + esc(im.url) + '\')"></span><div><b>' + ic('check') + esc(I.sxCoverOk) + '</b><small>' + esc(I.sxCoverOkTip) + '</small></div><label class="sa-btn sa-btn-light">' + esc(I.change) + inp + '</label></div>'
        : '<div class="sa-sx-cov"><span class="sa-sx-covi">' + ic('img') + '</span><div><small>' + esc(I.sxCover) + '</small></div><label class="sa-btn sa-btn-yellow">' + ic('plus') + esc(I.sxCoverAdd) + inp + '</label></div>';
    }
    on(MAIN, 'change', '[data-sxcover]', function (e, i) {
      if (!i.files || !i.files.length) return;
      var had = S.images.length;
      if (had && !S.images[0].up) { S.images.splice(0, 1); }
      var before = S.images.length; addFiles([i.files[0]]); i.value = '';
      if (S.images.length > before) { var it = S.images.pop(); S.images.unshift(it); drawPhotos(); }
    });
    function photoReq() { var h = $('#w-phreq'), n = $('#w-phsx'); if (h) h.hidden = !!S.f.social_url; if (n) { n.hidden = !S.f.social_url; n.textContent = S.f.social_url && sxPlat(S.f.social_url) !== 'tiktok' ? I.sxCover : I.sxPhotosOpt; } }
    sxShow(); sxCard();

    // details & price
    $('#w-title').addEventListener('input', function (e) { S.title = e.target.value; wizardDirty = true; preview(); });
    $('#w-desc').addEventListener('input', function (e) { S.content = e.target.value; wizardDirty = true; });
    on(MAIN, 'change', 'input[name=w-type]', function (e, i) { S.f.listing_type = i.value; attrsShown(); });
    on(MAIN, 'change', 'input[name=w-cond]', function (e, i) { S.f.condition = i.value; });
    on(MAIN, 'change', 'input[name=w-ptype]', function (e, i) { S.f.price_type = i.value; priceReq(); preview(); });
    $('#w-price').addEventListener('input', function (e) { S.f.price = e.target.value; wizardDirty = true; preview(); });
    $('#w-unit').addEventListener('change', function (e) { S.f.price_unit = e.target.value; preview(); });
    $('#w-addr').addEventListener('input', function (e) { S.f.address = e.target.value; });
    if ($('#w-map')) $('#w-map').addEventListener('input', function (e) { S.f.map_url = e.target.value.trim(); wizardDirty = true; });
    $('#w-ext').addEventListener('input', function (e) { S.f.ext_url = e.target.value.trim(); wizardDirty = true; });
    function priceNeeded() { return ['free', 'contact', 'on_request'].indexOf(S.f.price_type) < 0; }
    function priceReq() { $('#w-pricef').style.display = priceNeeded() ? '' : 'none'; }
    priceReq();
    loc = locChain(S.f.location); $('#w-loc').appendChild(loc.el); enhance(loc.el);
    loc.el.addEventListener('loc', function () { S.f.location = loc.get(); preview(); });

    /* "Use my location" (1.9.55): only when tapped; the phone asks first. Fills Province / City / Area with the
       nearest place; the exact spot goes into the ad only if the seller ticks the box. */
    if ($('#w-near')) {
      var nearAt = null, nearLink = '';
      var nearLib = function (cb) {
        if (window.UMC_NEAR) return cb();
        var sc = document.createElement('script'); sc.src = 'near.js'; sc.async = true; sc.onload = cb; document.head.appendChild(sc);
      };
      $('#w-near').addEventListener('click', function () {
        var b = this, T = D.near.t || {}, m = $('#w-nearm');
        var say = function (t) { m.textContent = t || ''; m.hidden = !t; };
        if (b.disabled) return; b.disabled = true; say(T.busy);
        nearLib(function () {
          var U = window.UMC_NEAR;
          U.where().then(function (p) {
            if (!U.nepal(p)) { b.disabled = false; say(T.out); return; }
            return U.places(D.near.places).then(function (ps) {
              b.disabled = false;
              var ids = {}; (D.locs || []).forEach(function (l) { ids[l.id] = 1; });
              ps = ps.filter(function (x) { return ids[x[0]]; });
              var hit = U.nearest(ps, p, ['a'], 6) || U.nearest(ps, p, ['c'], 80);
              if (!hit) { say(T.none); return; }
              var nl = locChain(hit.id); if (!nl.get()) { say(T.none); return; }
              var box = $('#w-loc'); box.innerHTML = ''; box.appendChild(nl.el); enhance(nl.el); loc = nl;
              S.f.location = nl.get(); nl.el.addEventListener('loc', function () { S.f.location = loc.get(); preview(); });
              preview(); wizardDirty = true;
              say((T.fill || '%s').replace('%s', nl.name()));
              nearAt = p; if ($('#w-nearpin')) { $('#w-nearpin').hidden = false; $('#w-nearpinc').checked = false; }
            });
          }).catch(function (err) { b.disabled = false; say(err === 'denied' || err === 'off' ? T.off : T.fail); });
        });
      });
      if ($('#w-nearpinc')) $('#w-nearpinc').addEventListener('change', function () {
        var f = $('#w-map'); if (!f || !nearAt) return;
        if (this.checked) { nearLink = 'https://www.google.com/maps?q=' + nearAt[0].toFixed(6) + ',' + nearAt[1].toFixed(6); f.value = nearLink; }
        else if (f.value === nearLink) f.value = '';
        S.f.map_url = f.value.trim(); wizardDirty = true;
      });
    }

    // photos
    var ph = $('#w-photos');
    function drawPhotos() {
      ph.innerHTML = S.images.map(function (im, i) { return '<div class="sa-ph' + (i === 0 ? ' cover' : '') + (im.up ? ' up' : '') + '" data-i="' + i + '" data-cover="' + esc(I.cover) + '" style="background-image:url(\'' + esc(im.url) + '\')">' + (im.up ? '' : '<button type="button" class="sa-ph-x" data-rm="' + i + '" aria-label="' + esc(I.remove) + '">×</button>') + '</div>'; }).join('') +
        (S.images.length < D.photos ? '<label class="sa-drop">' + ic('img') + '<span>' + esc(I.addPhotos) + '</span><small>' + S.images.filter(function (x) { return !x.up; }).length + ' / ' + D.photos + '</small><input type="file" accept="image/jpeg,image/png,image/webp" multiple></label>' : '');
      preview(); sxCoverDraw();
    }
    function addFiles(files) {
      Array.prototype.slice.call(files, 0, D.photos - S.images.length).forEach(function (f) {
        var tmp = { up: 1, url: URL.createObjectURL(f) }; S.images.push(tmp); uploading++; wizardDirty = true; err('');
        upload(f).then(function (r) { tmp.id = r.id; tmp.url = r.url; delete tmp.up; }).catch(function (e) { S.images.splice(S.images.indexOf(tmp), 1); fail(e); }).then(function () { uploading--; drawPhotos(); });
      });
      drawPhotos();
    }
    on(ph, 'change', 'input[type=file]', function (e, i) { addFiles(i.files); i.value = ''; });
    on(ph, 'click', '[data-rm]', function (e, b) { e.stopPropagation(); S.images.splice(+b.getAttribute('data-rm'), 1); wizardDirty = true; drawPhotos(); });
    ph.addEventListener('dragover', function (e) { if (e.dataTransfer && e.dataTransfer.types.indexOf('Files') > -1) { e.preventDefault(); var d = $('.sa-drop', ph); if (d) d.classList.add('over'); } });
    ph.addEventListener('dragleave', function () { var d = $('.sa-drop', ph); if (d) d.classList.remove('over'); });
    ph.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } });
    // reorder by dragging (mouse and touch)
    var dragI = -1, overEl = null;
    ph.addEventListener('pointerdown', function (e) { var t = e.target.closest('.sa-ph'); if (!t || e.target.closest('[data-rm]') || t.classList.contains('up')) return; dragI = +t.getAttribute('data-i'); t.classList.add('drag'); t.setPointerCapture(e.pointerId); });
    ph.addEventListener('pointermove', function (e) { if (dragI < 0) return; var el = document.elementFromPoint(e.clientX, e.clientY); el = el && el.closest('.sa-ph'); if (overEl && overEl !== el) overEl.classList.remove('over'); overEl = el; if (el) el.classList.add('over'); });
    ph.addEventListener('pointerup', function () {
      if (dragI < 0) return; var to = overEl ? +overEl.getAttribute('data-i') : dragI;
      if (to !== dragI) { var m = S.images.splice(dragI, 1)[0]; S.images.splice(to, 0, m); wizardDirty = true; }
      dragI = -1; overEl = null; drawPhotos();
    });
    drawPhotos();

    // preview
    function priceText() {
      if (S.f.price_type === 'free' || S.f.price_type === 'contact' || S.f.price_type === 'on_request') { var o = D.opts.ptypes.filter(function (p) { return p[0] === S.f.price_type; })[0]; return o ? o[1] : ''; }
      if (S.f.price === '') return '—';
      var u = D.opts.units.filter(function (x) { return x[0] && x[0] === S.f.price_unit; })[0];
      return money(S.f.price) + (u ? ' / ' + u[1].replace(/^per\s+/i, '') : '');
    }
    function preview() {
      $('#pv-cat').textContent = catName(S.cat); $('#pv-t').textContent = S.title || I.titlePh; $('#pv-p').textContent = priceText();
      $('#pv-l').textContent = loc ? loc.name() : '';
      var im = S.images[0], box = $('.sa-pv-img'), th = !im && S.f.social_url && SX && SX.post && SX.post.th, pl = !im && !th && S.f.social_url ? sxPlat(S.f.social_url) : '';
      box.style.backgroundImage = im ? 'url("' + im.url + '")' : th ? 'url("' + th + '")' : ''; box.classList.toggle('has', !!(im || th));
      box.className = box.className.replace(/\s?sx-\w+/g, '') + (pl ? ' sx-' + pl : ''); box.innerHTML = (pl ? SXI[pl] : '') + (S.feature ? '<span class="sa-pv-feat">' + esc(I.featTag || 'Featured') + '</span>' : '');
    }

    // review
    function review() {
      var a = []; for (var k in S.attrs) if (S.attrs[k] !== '' && S.attrs[k] != null) a.push(k);
      $('#w-review').innerHTML = '<div class="sa-note">' + esc(I.approvalNote) + '</div><dl>' +
        '<dt>' + esc(I.step1) + '</dt><dd>' + esc(catName(S.cat)) + '</dd><dt>' + esc(I.title) + '</dt><dd>' + esc(S.title) + '</dd><dt>' + esc(I.price) + '</dt><dd>' + esc(priceText()) + '</dd>' +
        '<dt>' + esc(I.location) + '</dt><dd>' + esc(loc.name() + (S.f.address ? ' · ' + S.f.address : '')) + '</dd><dt>' + esc(I.photos) + '</dt><dd>' + S.images.length + '</dd>' + (S.f.social_url ? '<dt>' + esc(I.sxReview) + '</dt><dd><a href="' + esc(S.f.social_url) + '" target="_blank" rel="noopener">' + esc({ facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok' }[sxPlat(S.f.social_url)] || '') + ' ↗</a></dd>' : '') +
        '<dt>' + esc(I.contactNote) + '</dt><dd>' + (opt.staff ? esc(ad && ad.seller ? [ad.seller.name, ad.seller.phone].filter(Boolean).join(' · ') : '—') : me.phone ? esc(me.phone) + (me.whatsapp && me.whatsapp !== me.phone ? ' · WhatsApp ' + esc(me.whatsapp) : '') : '<label class="sa-f" style="margin:0"><input type="tel" id="w-phone" placeholder="98XXXXXXXX"></label>') + '</dd></dl>' +
        ((D.feature || []).length && !S.promo && !opt.staff ? '<div class="sa-fstep"><div class="sa-card-h"><h2>' + ic('star') + esc(I.featStep) + '</h2>' + (D.advertise ? '<a class="sa-fmore" href="' + esc(D.advertise) + '" target="_blank" rel="noopener">' + esc(I.knowMore) + ' ↗</a>' : '') + '</div><small class="sa-muted">' + esc(I.featureIntro) + '</small>' + featCards(S.feature || '', true) + '</div>' : '') +
        (D.terms && !opt.staff ? '<label class="sa-terms" id="w-termsf"><input type="checkbox" id="w-terms"' + (S.terms ? ' checked' : '') + '><span>' + fmt(esc(I.acceptAd), '<a href="' + esc(D.terms.url) + '" target="_blank" rel="noopener">' + esc(I.termsLink) + '</a>', D.terms.privacy ? '<a href="' + esc(D.terms.privacy) + '" target="_blank" rel="noopener">' + esc(I.privacyLink) + '</a>' : esc(I.privacyLink)) + '</span></label>' : '');
    }
    on(MAIN, 'change', '#w-terms', function (e, c) { S.terms = c.checked; });
    on(MAIN, 'click', '.sa-fstep .sa-fopt', function (e, b) { S.feature = b.getAttribute('data-fk'); $$('.sa-fstep .sa-fopt', MAIN).forEach(function (x) { x.classList.toggle('on', x === b); }); preview(); });

    // navigation
    function err(m) { $('.sa-wz-err', MAIN).textContent = m || ''; }
    /* every problem in the step at once: each field gets its own note under it, the bar names them all */
    function fmt(t) { var a = [].slice.call(arguments, 1), k = 0; return String(t).replace(/%(\d)\$[sd]|%[sd]/g, function (m, n) { return n ? a[+n - 1] : a[k++]; }); }
    function clearNotes() { $$('.sa-fnote', MAIN).forEach(function (x) { x.remove(); }); $$('.sa-step .sa-invalid', MAIN).forEach(function (x) { x.classList.remove('sa-invalid'); }); }
    function note(el, m) {
      if (!el) return; var f = el.closest('.sa-f') || el; el.classList.add('sa-invalid');
      var n = document.createElement('small'); n.className = 'sa-fnote'; n.setAttribute('role', 'alert'); n.textContent = m; f.appendChild(n);
      var tgt = el.matches('input,textarea,select') ? el : el.querySelector('input,textarea,select');
      if (tgt) tgt.addEventListener(tgt.tagName === 'SELECT' ? 'change' : 'input', function x() { el.classList.remove('sa-invalid'); n.remove(); if (!$('.sa-fnote', MAIN)) err(''); tgt.removeEventListener(tgt.tagName === 'SELECT' ? 'change' : 'input', x); });
    }
    function problems(i) {
      var P = [], t = S.title.trim().length, d = S.content.trim().length;
      if (i === 0 && !S.cat) P.push([null, I.needCat, I.needCat]);
      if (i === 1) {
        if (!t) P.push([$('#w-title'), fmt(I.errReq, I.title), I.title]); else if (t < 4) P.push([$('#w-title'), fmt(I.errShort, I.title, 4, t), I.title]);
        if (!d) P.push([$('#w-desc'), fmt(I.errReq, I.desc), I.desc]); else if (d < 10) P.push([$('#w-desc'), fmt(I.errShort, I.desc, 10, d), I.desc]);
        if (S.f.ext_url && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(S.f.ext_url)) P.push([$('#w-ext'), I.errUrl, $('#w-xlab') ? $('#w-xlab').textContent : 'URL']);
      }
      if (i === 2) {
        if (priceNeeded()) { var pv = String(S.f.price).trim(); if (pv === '') P.push([$('#w-price'), fmt(I.errReq, $('#w-plab').textContent || I.price), $('#w-plab').textContent || I.price]); else if (isNaN(+pv)) P.push([$('#w-price'), I.errNum, I.price]); else if (+pv < 0) P.push([$('#w-price'), I.errNeg, I.price]); }
        if (!loc.get()) P.push([$('#w-loc .sa-f'), I.errLoc, I.location || 'Location']);
        if (S.f.map_url && !/^https?:\/\/((www\.|maps\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+\/|goo\.gl\/maps\/|maps\.app\.goo\.gl\/|g\.co\/kgs\/|share\.google\/)/i.test(S.f.map_url)) P.push([$('#w-map'), I.errMap, I.mapLink]);
      }
      if (i === 3 && !S.f.social_url && !S.images.filter(function (x) { return !x.up; }).length) P.push([null, I.errPhoto, I.errPhoto]);
      if (i === 3 && uploading) P.push([null, I.uploading, I.uploading]);
      if (i === 4 && D.terms && !opt.staff && !($('#w-terms') && $('#w-terms').checked)) P.push([$('#w-termsf'), I.agreeTerms, I.agreeTerms]);
      return P;
    }
    function bad(el, m) { err(m); if (el) { el.classList.add('sa-invalid'); el.focus(); el.addEventListener('input', function x() { el.classList.remove('sa-invalid'); err(''); el.removeEventListener('input', x); }); } return false; }
    function valid(i) {
      clearNotes();
      var P = problems(i);
      if (!P.length) { err(''); return true; }
      P.forEach(function (p) { if (p[0]) note(p[0], p[1]); });
      err(P.length === 1 ? P[0][1] : fmt(I.fixThese, P.map(function (p) { return p[2]; }).join(', ')));
      var first = P[0][0]; if (first) { var f = first.matches('input,textarea') ? first : first.querySelector('input,textarea,.sa-sel-b,button'); if (f) f.focus({ preventScroll: true }); first.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      return false;
    }
    function goStep(i) {
      step = Math.max(0, Math.min(4, i));
      $$('.sa-step', MAIN).forEach(function (s) { s.classList.toggle('on', +s.getAttribute('data-step') === step); });
      $$('.sa-steps li', MAIN).forEach(function (l, k) { l.classList.toggle('on', k === step); l.classList.toggle('done', k < step); });
      $('[data-wz=prev]', MAIN).style.visibility = step ? '' : 'hidden';
      $('[data-wz=next]', MAIN).hidden = step === 4; $('[data-wz=send]', MAIN).hidden = step !== 4; $('[data-wz=draft]', MAIN).hidden = step !== 4 || !!opt.staff;
      if (step === 4) review();
      var t = MAIN.getBoundingClientRect().top + window.scrollY - 80; if (window.scrollY > t) window.scrollTo(0, t);
    }
    on(MAIN, 'click', '[data-wz=next]', function () { if (valid(step)) goStep(step + 1); });
    on(MAIN, 'click', '[data-wz=prev]', function () { goStep(step - 1); });
    on(MAIN, 'click', '.sa-steps li', function (e, l) { var k = +l.getAttribute('data-step'); if (k <= step) return goStep(k); for (var j = step; j < k; j++) if (!valid(j)) return goStep(j); goStep(k); });
    function send(status, b) {
      if (status !== 'draft') { for (var j = 0; j < 4; j++) if (!valid(j)) return goStep(j); if (!valid(4)) return; }
      var phoneIn = $('#w-phone'), pre = Promise.resolve();
      if (status !== 'draft' && !me.phone && !opt.staff) {
        if (!phoneIn || phoneIn.value.replace(/\D/g, '').length < 7) return bad(phoneIn, I.phone);
        pre = api('me/profile', { method: 'POST', body: { name: me.name, email: me.email, phone: phoneIn.value, whatsapp: phoneIn.value, loc: me.loc, about: me.about } }).then(function (r) { me = r.me; });
      }
      busy(b, 1);
      pre.then(function () {
        return api(opt.staff ? 'staff/ads/' + S.id + '/full' : 'me/ads' + (S.id ? '/' + S.id : ''), { method: 'POST', body: { status: status, title: S.title, content: S.content, fields: { category: S.cat, listing_type: S.f.listing_type, condition: S.f.condition, price: S.f.price, price_type: S.f.price_type, price_unit: S.f.price_unit, location: loc.get(), address: S.f.address, map_url: S.f.map_url || '', ext_url: S.f.ext_url || '', social_url: S.f.social_url || '', feature: status === 'draft' ? '' : (S.feature || '') }, attrs: S.attrs, images: S.images.filter(function (x) { return x.id; }).map(function (x) { return x.id; }) } });
      }).then(function (r) {
        wizardDirty = false; counts = null;
        if (opt.onSaved) return opt.onSaved(r);
        if (status === 'draft') { toast(r.msg); go('ads/draft'); return; }
        try { document.dispatchEvent(new CustomEvent('sajilo:track', { detail: { name: S.id ? 'ad_updated' : 'ad_submitted', params: S.id ? {} : { item_id: String((r && r.id) || ''), category: S.cat, item_category: catName(S.cat) } } })); } catch (x) {}
        show('<div class="sa-card sa-done"><span class="sa-done-i">' + ic('clock') + '</span><h2>' + esc(I.sentOk) + '</h2><p>' + esc(r.msg) + '</p><div class="sa-acts"><a class="sa-btn sa-btn-dark" href="#ads/pending">' + esc(I.myAds) + '</a><a class="sa-btn sa-btn-light" href="#post" data-again>' + ic('plus') + esc(I.postAd) + '</a></div></div>');
        on(MAIN, 'click', '[data-again]', function (e) { e.preventDefault(); if (location.hash === '#post') route(); else go('post'); });
      }).catch(function (e) { busy(b, 0); err(msgOf(e)); });
    }
    on(MAIN, 'click', '[data-wz=send]', function (e, b) { send('pending', b); });
    on(MAIN, 'click', '[data-wz=draft]', function (e, b) { send('draft', b); });
    MAIN.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && step < 4) { e.preventDefault(); $('[data-wz=next]', MAIN).click(); } });
    hints(); goStep(ad ? 1 : 0); preview();
  }


  function account() {
    var me = D.me, counts = null;

    /* live badges: new chat messages and new comments on your ads, without reloading */
    var lastCm = -1, lastUn = -1, lastAds = null, cmN = 0, rejN = 0, adsLoad = null;
    function setCm(n) { cmN = +n || 0; setBadge('adsnote', cmN + rejN); }
    function liveBadges(force) {
      if ((document.hidden || !window.memberActive) && !force) return;
      api('me/badges', { keep: 1 }).then(function (b) {
        setBadge('unread', b.unread); setCm(b.comments);
        if (b.ads) {
          rejN = +b.ads.umc_rejected || 0; setCm(b.comments);
          counts = Object.assign(counts || {}, b.ads);
          if (cur === 'ads') paintChips(b.ads);
          var sig = JSON.stringify(b.ads);
          if (lastAds !== null && sig !== lastAds) {
            Object.keys(CACHE).forEach(function (k) { if (/^me(\/ads|\?|$)/.test(k)) delete CACHE[k]; });
            if (cur === 'ads' && adsLoad && !$('.sa-modal')) adsLoad().catch(function () {});
            if (cur === 'overview' && !$('.sa-modal')) route();
          }
          lastAds = sig;
        }
        if (b.unread !== lastUn) { delete CACHE['me/chats']; Object.keys(CACHE).forEach(function (k) { if (/^me\/chats/.test(k)) delete CACHE[k]; }); lastUn = b.unread; }
        if (lastCm > -1 && b.comments !== lastCm) Object.keys(CACHE).forEach(function (k) { if (/^me(\/ads|\?|$)/.test(k)) delete CACHE[k]; }); /* something new: show it fresh */
        if (lastCm > -1 && b.comments > lastCm && cur === 'ads' && !$('.sa-modal')) route();
        lastCm = b.comments;
      }).catch(function () {});
    }
    LIVE.fn = liveBadges;
    setTimeout(liveBadges, 1500);
    setInterval(function () {
      if (awake() && (cur === 'ads' || cur === 'overview')) liveBadges();
    }, 6000);
    setInterval(function () { if (awake() && cur !== 'ads' && cur !== 'overview') liveBadges(); }, 30000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) liveBadges(); });
    window.addEventListener('focus', function () {
      if (cur === 'ads' && adsLoad && !$('.sa-modal') && !document.querySelector('input:focus')) {
        Object.keys(CACHE).forEach(function(k){ if(k.indexOf('me/ads')===0) delete CACHE[k]; });
        adsLoad().catch(function(){});
      }
      liveBadges();
    });

    views.overview = function () {
      return api('me').then(function (r) {
        me = r.me; counts = r.counts; rejN = +counts.umc_rejected || 0; setBadge('unread', counts.unread); setCm(counts.comments);
        var c = counts;
        var pct = function (n) { return String(n); }; /* counts, not percentages */
        var welcome = /[?&]welcome=1/.test(location.search) ? '<div class="sa-welcome"><div><b>' + esc(I.welcome) + '</b><p>' + esc(I.welcomeText || I.approvalNote) + '</p></div><div class="sa-welcome-a"><a class="sa-btn sa-btn-dark" href="#post">' + ic('plus') + esc(I.postAd) + '</a><a class="sa-btn sa-btn-light" href="' + esc(D.urls.listings) + '">' + ic('search') + esc(I.browse) + '</a></div></div>' : '';
        if (welcome) { var ws = location.search.replace(/^\?/, '').split('&').filter(function (x) { return x && x.indexOf('welcome=') !== 0; }).join('&'); replaceHash(null, '', location.pathname + (ws ? '?' + ws : '') + location.hash); }
        var inbox = r.chats.length ? '<div class="sa-crows">' + r.chats.map(function (c) { return chatRow(c); }).join('') + '</div>' : empty(I.noChats, I.noChatsTip);
        show(welcome +
          '<section class="sa-hero"><div><h1 class="sa-hello">' + esc(I.hello) + ', ' + esc(me.name.split(' ')[0]) + '</h1>' +
          (c.all ? '<div class="sa-bars"><a class="sa-bar sa-bar-k" href="#ads/publish" style="flex-grow:' + Math.max(1, c.publish) + '"><small>' + esc(I.live) + '</small><span>' + pct(c.publish) + '</span></a><a class="sa-bar sa-bar-y" href="#ads/pending" style="flex-grow:' + Math.max(1, c.pending) + '"><small>' + esc(I.pending) + '</small><span>' + pct(c.pending) + '</span></a><a class="sa-bar sa-bar-h" href="#ads/draft" style="flex-grow:' + Math.max(1, c.draft) + '"><small>' + esc(I.drafts) + '</small><span>' + pct(c.draft) + '</span></a><a class="sa-bar sa-bar-o" href="#ads/umc_expired" style="flex-grow:' + Math.max(1, c.umc_expired + c.umc_archived + c.umc_rejected) + '"><small>' + esc(I.expired) + '</small><span>' + pct(c.umc_expired + c.umc_archived + c.umc_rejected) + '</span></a></div>' : '') +
          '</div><div class="sa-big"><a href="#ads/publish"><b>' + c.publish + '</b><small>' + esc(I.liveAds) + '</small></a><div><b>' + c.views + '</b><small>' + esc(I.views) + '</small></div><a href="#chat"><b>' + c.unread + '</b><small>' + esc(I.unreadChats) + '</small></a></div></section>' +
          '<div class="sa-grid"><section class="sa-card sa-span2"><div class="sa-card-h"><h2>' + esc(I.myAds) + '</h2><a class="sa-round" href="#ads" aria-label="' + esc(I.myAds) + '">' + ic('arrow') + '</a></div>' +
          (r.recent.length ? '<div class="sa-rows">' + r.recent.map(function (a) { return adRow(a, ''); }).join('') + '</div>' : empty(I.noAds, '', '<br><a class="sa-btn sa-btn-dark" href="#post">' + ic('plus') + esc(I.postAd) + '</a>')) + '</section>' +
          '<section class="sa-card sa-dark"><div class="sa-card-h"><h2>' + esc(I.postAd) + '</h2></div><p style="color:#bdbcb5;margin:0 0 18px">' + esc(I.approvalNote) + '</p><a class="sa-btn sa-btn-yellow sa-wide" href="#post">' + ic('plus') + esc(I.postAd) + '</a></section>' +
          '<section class="sa-card sa-span3"><div class="sa-card-h"><h2>' + esc(I.chat) + '</h2><a class="sa-round" href="#chat" aria-label="' + esc(I.chat) + '">' + ic('arrow') + '</a></div>' + inbox + '</section></div>');
      });
    };

    /* ---- my ads */
    views.ads = function (status) {
      var state = { status: status || '', page: 1, q: '' };
      function load() {
        if (!list().children.length) list().innerHTML = '<div class="sa-skel sa-skel-rows"><i></i><i></i><i></i></div>'; else list().style.opacity = .5;
        return api('me/ads?status=' + state.status + '&page=' + state.page + '&q=' + encodeURIComponent(state.q)).then(function (r) {
          var html = r.rows.length ? '<div class="sa-rows">' + r.rows.map(function (a) { return adRow(a, acts(a)); }).join('') + '</div>' + pager(state.page, r.pages) : '<div class="sa-card">' + empty(I.noAds, '', '<br><a class="sa-btn sa-btn-dark" href="#post">' + ic('plus') + esc(I.postAd) + '</a>') + '</div>';
          list().innerHTML = html; list().style.opacity = 1;
        });
      }
      function acts(a) {
        var h = '';
        if (a.url) h += '<a class="sa-btn sa-btn-sm sa-btn-soft" href="' + esc(a.url) + '" target="_blank" rel="noopener">' + ic('eye') + esc(I.view) + '</a>';
        if (a.status !== 'umc_archived') h += '<a class="sa-btn sa-btn-sm sa-btn-soft" href="#post/' + a.id + '">' + ic('edit') + esc(a.status === 'umc_rejected' || a.status === 'umc_expired' ? I.repost : I.edit) + '</a>';
        if ((D.feature || []).length && (a.status === 'publish' || a.status === 'pending') && !a.promo && !a.f && !a.so) h += btn(I.featureAd, 'data-feat="' + a.id + '"', 'yellow', 'star');
        if (a.status === 'publish' && !a.so) h += btn(I.markSold, 'data-sold="' + a.id + '"', 'soft', 'check');
        if (a.status === 'publish' && a.so) h += btn(I.takeOffline, 'data-offline="' + a.id + '"', 'dark', 'off');
        /* comments on this ad: number of new ones; opens the ad's comments to reply */
        if (a.status === 'publish' && (a.cmAll || a.cmNew)) h += '<a class="sa-btn sa-btn-sm ' + (a.cmNew ? 'sa-btn-yellow' : 'sa-btn-soft') + ' sa-cmbtn" href="' + esc(a.url) + '#comments" target="_blank" rel="noopener" title="' + esc(a.cmNew ? (a.cmNew === 1 ? I.newComment : I.newComments).replace('%d', a.cmNew) : I.comments) + '">' + ic('chat') + esc(I.comments) + '<i class="sa-cmn">' + (a.cmNew || a.cmAll) + '</i></a>';
        h += btn(I.delete, 'data-del="' + a.id + '"', 'red', 'trash');
        return h;
      }
      var tabs = [['', I.all], ['publish', I.live], ['pending', I.pending], ['draft', I.drafts], ['umc_rejected', I.rejected], ['umc_expired', I.expired], ['umc_archived', I.sold]];
      show('<div class="sa-head"><h1 class="sa-h1">' + esc(I.myAds) + '</h1></div>' +
        '<div class="sa-toolbar"><div class="sa-chips">' + tabs.map(function (t) { return '<button class="sa-chip' + (t[0] === state.status ? ' on' : '') + '" data-st="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('') + '</div>' +
        '<label class="sa-search">' + ic('search') + '<input type="search" placeholder="' + esc(I.search) + '"></label></div><div id="sa-list"></div>');
      on(MAIN, 'click', '[data-st]', function (e, b) { state.status = b.getAttribute('data-st'); state.page = 1; $$('[data-st]', MAIN).forEach(function (x) { x.classList.toggle('on', x === b); }); replaceHash(null, '', '#ads' + (state.status ? '/' + state.status : '')); load().catch(fail); });
      var tq; $('.sa-search input', MAIN).addEventListener('input', function (e) { clearTimeout(tq); tq = setTimeout(function () { state.q = e.target.value; state.page = 1; load().catch(fail); }, 300); });
      on(MAIN, 'click', '[data-page]', function (e, b) { state.page = +b.getAttribute('data-page'); load().catch(fail); window.scrollTo(0, 0); });
      on(MAIN, 'click', '[data-feat]', function (e, b) { featureBox(b.getAttribute('data-feat')).then(function () { load(); }); });
      on(MAIN, 'click', '[data-sold]', function (e, b) { confirmBox(I.confirmSold, I.markSold).then(function (ok) { if (!ok) return; busy(b, 1); api('me/ads/' + b.getAttribute('data-sold') + '/sold', { method: 'POST' }).then(function (r) { toast(r.msg); load(); }).catch(function (e) { busy(b, 0); fail(e); }); }); });
      on(MAIN, 'click', '[data-offline]', function (e, b) { confirmBox(I.confirmOffline, I.takeOffline).then(function (ok) { if (!ok) return; busy(b, 1); api('me/ads/' + b.getAttribute('data-offline') + '/offline', { method: 'POST' }).then(function (r) { toast(r.msg); load(); }).catch(function (e) { busy(b, 0); fail(e); }); }); });
      on(MAIN, 'click', '[data-del]', function (e, b) { confirmBox(I.confirmDelete, I.delete, true).then(function (ok) { if (!ok) return; busy(b, 1); api('me/ads/' + b.getAttribute('data-del'), { method: 'DELETE' }).then(function (r) { toast(r.msg); load(); }).catch(function (e) { busy(b, 0); fail(e); }); }); });
      adsLoad = load;
      return (counts ? Promise.resolve() : api('me').then(function (r) { counts = r.counts; rejN = +counts.umc_rejected || 0; setBadge('unread', counts.unread); setCm(counts.comments); })).then(function () { paintChips(counts); return load(); });
    };

    /* ---- post / edit an ad */
    views.post = function (id) {
      wizardDirty = false;
      if (!id) return wizard(null, { me: me });
      return api('me/ads/' + id).then(function (ad) { return wizard(ad, { me: me }); });
    };

    /* ---- chat (buyers ↔ advertisers). Enquiries to the SajiloWay team are under Help. */
    function avatarHtml(o) { return o.avatar ? '<img src="' + esc(o.avatar) + '" alt="">' : '<b>' + esc(o.initials || '?') + '</b>'; }
    function chatRow(c, on) {
      return '<a class="sa-crow' + (c.unread ? ' unread' : '') + (on ? ' on' : '') + '" href="#chat/' + c.id + '" data-cid="' + c.id + '">' +
        '<span class="sa-cimg"' + (c.ad.img ? ' style="background-image:url(\'' + esc(c.ad.img) + '\')"' : '') + '><i class="sa-avatar">' + avatarHtml(c.other) + '</i></span>' +
        '<span class="sa-cmid"><b>' + esc(c.other.name) + (c.role === 'seller' ? ' <em>' + esc(I.buyer) + '</em>' : '') + '</b><small>' + esc(c.ad.t) + '</small><span>' + esc(c.last) + '</span></span>' +
        '<span class="sa-cend"><small>' + esc(c.when) + '</small>' + (c.unread ? '<i class="sa-badge">' + c.unread + '</i>' : '') + '</span></a>';
    }
    var chatOther = '';
    function bubbles(msgs, lastDay) {
      var h = '';
      msgs.forEach(function (m) {
        if (m.day !== lastDay.v) { h += '<div class="sa-day"><span>' + esc(m.day) + '</span></div>'; lastDay.v = m.day; }
        var q = m.reply ? '<a class="sa-quote" href="#" data-goto="' + m.reply.id + '"><b>' + esc(m.reply.mine ? (I.you || 'You') : chatOther) + '</b><span>' + esc(m.reply.body) + '</span></a>' : '';
        h += '<div class="sa-brow' + (m.mine ? ' me' : '') + '" data-mid="' + m.id + '"><div class="sa-bub' + (m.mine ? ' me' : '') + '">' + q + '<p>' + esc(m.body).replace(/\n/g, '<br>') + '</p><small>' + esc(m.time) + '</small></div>' +
          '<button type="button" class="sa-rbtn" data-reply="' + m.id + '" aria-label="' + esc(I.reply || 'Reply') + '" title="' + esc(I.reply || 'Reply') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg></button></div>';
      });
      return h;
    }
    window.addEventListener('hashchange', function () { if (!/^#chat\/\d+/.test(location.hash)) document.documentElement.classList.remove('sa-sheet'); });
    views.messages = function () { replaceHash(null, '', '#chat'); return views.chat(''); };
    views.chat = function (arg) {
      var sel = +arg || 0, rows = [], last = 0, lastDay = { v: '' }, sending = false, replyTo = 0;
      var wide = function () { return window.matchMedia('(min-width: 900px)').matches; };
      show('<div class="sa-head"><h1 class="sa-h1">' + esc(I.chat) + '</h1></div><div class="sa-chat' + (sel ? ' th' : '') + '"><aside class="sa-card sa-clist"><div id="c-list"><div class="sa-skel"><i></i><i></i></div></div></aside>' +
        '<section class="sa-card sa-thread" id="c-th">' + empty(I.pickChat) + '</section></div>');
      var listEl = $('#c-list', MAIN), th = $('#c-th', MAIN), box = $('.sa-chat', MAIN);
      function drawList() {
        listEl.innerHTML = rows.length ? rows.map(function (c) { return chatRow(c, c.id === sel); }).join('') : empty(I.noChats, I.noChatsTip, '<br><a class="sa-btn sa-btn-dark" href="' + esc(D.urls.listings) + '">' + esc(I.browse) + '</a>');
      }
      function loadList() {
        return api('me/chats').then(function (r) {
          rows = r.rows; setBadge('unread', r.unread); drawList();
          if (!sel && !+arg && rows.length && wide()) open(rows[0].id);
        });
      }
      function open(id) {
        sel = +id; stopPoll(); last = 0; lastDay = { v: '' };
        replaceHash(null, '', '#chat/' + sel); box.classList.add('th'); document.documentElement.classList.toggle('sa-sheet', !wide());
        $$('.sa-crow', listEl).forEach(function (a) { a.classList.toggle('on', +a.getAttribute('data-cid') === sel); });
        th.innerHTML = '<div class="sa-skel"><i></i><i></i></div>';
        return api('me/chats/' + sel).then(function (r) {
          if (+id !== sel) return; /* another conversation was opened meanwhile */
          var c = r.chat, ad = c.ad; lastDay = { v: '' }; replyTo = 0; chatOther = c.other.name;
          setBadge('unread', r.unread);
          rows.forEach(function (x) { if (x.id === c.id) x.unread = 0; }); var a = $('.sa-crow[data-cid="' + c.id + '"]', listEl); if (a) { a.classList.remove('unread'); var b = $('.sa-badge', a); if (b) b.remove(); }
          th.innerHTML = '<header class="sa-th-h"><a class="sa-round sa-th-back" href="#chat" aria-label="' + esc(I.back) + '">' + ic('back') + '</a><span class="sa-avatar">' + avatarHtml(c.other) + '</span><div><b>' + esc(c.other.name) + (c.other.verified ? ' ✓' : '') + '</b><small>' + esc(c.role === 'seller' ? I.buyerAbout : I.sellerOf) + '</small></div>' +
            '<button type="button" class="sa-round" data-chide aria-label="' + esc(I.removeChat) + '" title="' + esc(I.removeChat) + '">' + ic('trash') + '</button></header>' +
            '<a class="sa-th-ad"' + (ad.url ? ' href="' + esc(ad.url) + '" target="_blank" rel="noopener"' : '') + '><span class="sa-thumb' + (ad.img ? '' : ' noimg') + '"' + (ad.img ? ' style="background-image:url(\'' + esc(ad.img) + '\')"' : '') + '></span><span><small>' + esc(ad.c || '') + (ad.l ? ' · ' + esc(ad.l) : '') + '</small><b>' + esc(ad.t) + '</b><em>' + esc(ad.p || '') + '</em></span>' + (ad.sold ? st('umc_archived', ad.sold) : !ad.live ? st('umc_expired', I.adGone) : '<span class="sa-th-go">' + ic('arrow') + '</span>') + '</a>' +
            '<div class="sa-bubs" id="c-msgs">' + bubbles(r.msgs, lastDay) + '</div>' +
            '<div class="sa-replying" id="c-rep" hidden><span><b>' + esc(I.replyingTo || 'Replying to') + ' <i></i></b><em></em></span><button type="button" class="sa-round" data-unreply aria-label="' + esc(I.cancelReply || 'Cancel') + '">×</button></div>' +
            '<form class="sa-compose" id="c-form"><textarea rows="1" maxlength="2000" placeholder="' + esc(I.typeMsg) + '" aria-label="' + esc(I.typeMsg) + '"></textarea><button class="sa-send" aria-label="' + esc(I.send) + '">' + ic('arrow') + '</button></form>';
          if (r.msgs.length) last = r.msgs[r.msgs.length - 1].id;
          down(); poll();
          var ta = $('textarea', th); if (wide()) ta.focus();
        });
      }
      function down() { var m = $('#c-msgs', th); if (m) m.scrollTop = m.scrollHeight; }
      function append(msgs) {
        var m = $('#c-msgs', th); if (!m || !msgs.length) return;
        msgs = msgs.filter(function (x) { return !$('.sa-brow[data-mid="' + x.id + '"]', m); }); if (!msgs.length) return;
        var near = m.scrollHeight - m.scrollTop - m.clientHeight < 120;
        m.insertAdjacentHTML('beforeend', bubbles(msgs, lastDay)); last = Math.max(last, msgs[msgs.length - 1].id);
        if (near || msgs[msgs.length - 1].mine) down();
      }
      function poll() {
        stopPoll();
        pollT = setTimeout(function () {
          if (document.hidden || !sel) return poll();
          api('me/chats/' + sel + '?after=' + last).then(function (r) { append(r.msgs); setBadge('unread', r.unread); poll(); }).catch(poll);
        }, 4000);
      }
      on(MAIN, 'click', '.sa-crow', function (e, a) { e.preventDefault(); open(a.getAttribute('data-cid')).catch(fail); });
      on(MAIN, 'click', '.sa-chat', function (e, b) { if (e.target === b && b.classList.contains('th') && !wide()) { var bk = $('.sa-th-back', th); if (bk) bk.click(); } });
      on(MAIN, 'click', '.sa-th-back', function (e) { e.preventDefault(); stopPoll(); sel = 0; box.classList.remove('th'); document.documentElement.classList.remove('sa-sheet'); replaceHash(null, '', '#chat'); loadList().catch(fail); });
      on(MAIN, 'submit', '#c-form', function (e, f) {
        e.preventDefault(); var ta = $('textarea', f), v = ta.value.trim(); if (!v || sending) return;
        sending = true; var b = $('.sa-send', f); busy(b, 1);
        api('me/chats/' + sel, { method: 'POST', body: replyTo ? { body: v, reply_to: replyTo } : { body: v } }).then(function (r) {
          ta.value = ''; ta.style.height = ''; unreply(); append([r.msg]);
          rows.forEach(function (x) { if (x.id === sel) { x.last = r.msg.body; x.when = r.msg.time; } });
          var a = $('.sa-crow[data-cid="' + sel + '"]', listEl); if (a) { $('.sa-cmid span', a).textContent = r.msg.body; $('.sa-cend small', a).textContent = r.msg.time; listEl.insertBefore(a, listEl.firstChild); }
        }).catch(fail).then(function () { sending = false; busy(b, 0); ta.focus(); });
      });
      /* reply to a message: the reply button (computers: on hover), or swipe a message to the right (phones) */
      function startReply(id) {
        var row = $('.sa-brow[data-mid="' + id + '"]', th), bar = $('#c-rep', th); if (!row || !bar) return;
        replyTo = +id; var mine = row.classList.contains('me');
        $('b i', bar).textContent = mine ? (I.you || 'You') : chatOther;
        $('em', bar).textContent = ($('.sa-bub > p', row) || {}).textContent || '';
        bar.hidden = false; var ta = $('#c-form textarea', th); if (ta) ta.focus();
      }
      function unreply() { replyTo = 0; var bar = $('#c-rep', th); if (bar) bar.hidden = true; }
      on(MAIN, 'click', '[data-reply]', function (e, b) { e.preventDefault(); startReply(b.getAttribute('data-reply')); });
      on(MAIN, 'click', '[data-unreply]', function (e) { e.preventDefault(); unreply(); });
      on(MAIN, 'click', '.sa-quote', function (e, a) {
        e.preventDefault(); var t = $('.sa-brow[data-mid="' + a.getAttribute('data-goto') + '"]', th); if (!t) return;
        t.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash');
      });
      MAIN.__startReply = startReply;
      if (!MAIN.__swipe) (function swipe() {
        MAIN.__swipe = 1;
        var sx = 0, sy = 0, row = null, dx = 0;
        MAIN.addEventListener('touchstart', function (e) { var r = e.target.closest && e.target.closest('.sa-brow'); if (!r || e.touches.length > 1) { row = null; return; } row = r; sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; }, { passive: true });
        MAIN.addEventListener('touchmove', function (e) { if (!row) return; dx = e.touches[0].clientX - sx; var dy = Math.abs(e.touches[0].clientY - sy); if (dy > 24 && dx < 20) { row.style.transform = ''; row = null; return; } if (dx > 0) { row.style.transition = 'none'; row.style.transform = 'translateX(' + Math.min(dx, 80) + 'px)'; row.classList.toggle('swiping', dx > 56); } }, { passive: true });
        MAIN.addEventListener('touchend', function () { if (!row) return; var r = row; row = null; r.style.transition = ''; r.style.transform = ''; r.classList.remove('swiping'); if (dx > 56 && MAIN.__startReply) MAIN.__startReply(r.getAttribute('data-mid')); }, { passive: true });
      })();
      on(MAIN, 'keydown', '#c-form textarea', function (e, ta) { if (e.key === 'Escape' && replyTo) { unreply(); return; } if (e.key === 'Enter' && !e.shiftKey && wide()) { e.preventDefault(); ta.form.requestSubmit ? ta.form.requestSubmit() : ta.form.dispatchEvent(new Event('submit', { cancelable: true })); } });
      on(MAIN, 'input', '#c-form textarea', function (e, ta) { ta.style.height = '44px'; var hh = ta.scrollHeight + 2; ta.style.height = Math.max(44, Math.min(140, hh)) + 'px'; ta.classList.toggle('scroll', hh > 140); });
      on(MAIN, 'click', '[data-chide]', function () {
        confirmBox(I.confirmRemoveChat, I.removeChat, true).then(function (ok) {
          if (!ok) return;
          api('me/chats/' + sel + '/hide', { method: 'POST' }).then(function (r) { toast(r.msg); setBadge('unread', r.unread); rows = rows.filter(function (x) { return x.id !== sel; }); sel = 0; stopPoll(); box.classList.remove('th'); document.documentElement.classList.remove('sa-sheet'); th.innerHTML = empty(I.pickChat); replaceHash(null, '', '#chat'); drawList(); }).catch(fail);
        });
      });
      return loadList().then(function () { if (+arg) return open(+arg); });
    };

    /* ---- help: questions to the SajiloWay team (these are the Enquiries the team sees) */
    views.help = function () {
      return api('me/help').then(function (r) {
        show('<div class="sa-head"><h1 class="sa-h1">' + esc(I.help) + '</h1></div><div class="sa-grid">' +
          '<form class="sa-card sa-span2" id="h-form"><div class="sa-card-h"><h2>' + esc(I.helpTitle) + '</h2></div><p class="sa-muted">' + esc(I.helpIntro) + '</p>' +
          '<label class="sa-f"><span>' + esc(I.topic) + '</span><select name="topic">' + D.helpTopics.map(function (t) { return '<option value="' + esc(t[0]) + '">' + esc(t[1]) + '</option>'; }).join('') + '</select></label>' +
          '<label class="sa-f"><span>' + esc(I.yourMsg) + '<em class="sa-req">' + esc(I.required) + '</em></span><textarea name="message" rows="6" maxlength="3000"></textarea></label>' +
          '<button class="sa-btn sa-btn-dark">' + ic('mail') + esc(I.sendHelp) + '</button></form>' +
          '<section class="sa-card"><div class="sa-card-h"><h2>' + esc(I.myRequests) + '</h2></div><div id="sa-list">' + helpRows(r.rows) + '</div></section></div>');
        var f = $('#h-form', MAIN);
        f.addEventListener('submit', function (e) {
          e.preventDefault(); var b = $('.sa-btn-dark', f); busy(b, 1);
          api('me/help', { method: 'POST', body: { topic: f.topic.value, message: f.message.value } }).then(function (x) {
            toast(x.msg); f.message.value = ''; return api('me/help').then(function (y) { list().innerHTML = helpRows(y.rows); });
          }).catch(fail).then(function () { busy(b, 0); });
        });
      });
    };
    function helpRows(rows) {
      return rows.length ? '<div class="sa-msgs">' + rows.map(function (h) { return '<div class="sa-msg open"><div><p>' + esc(h.msg) + '</p><div class="sa-tags">' + st(h.status === 'closed' ? 'publish' : h.status === 'contacted' ? 'pending' : 'draft', h.sl) + '</div></div><small>' + esc(h.when) + '</small></div>'; }).join('') + '</div>' : empty(I.noRequests);
    }

    /* ---- saved */
    var savedVersion = null;
    function checkSaved() {
      if (!window.memberActive || cur !== 'saved' || document.hidden || savedVersion === null) return;
      api('me/saved?ids_only=1', { fresh:1 }).then(function(r) {
        if (cur === 'saved' && savedVersion !== null && savedVersion !== r.ids.join(',')) route();
      }).catch(function(){});
    }
    window.addEventListener('focus',checkSaved);
    setInterval(checkSaved,5000);
    views.saved = function () {
      savedVersion = null;
      var local = store('sw_guest_saved') || {}, ids = Object.keys(local).map(Number).filter(Boolean);
      return api('me/saved', ids.length ? { method:'POST', body:{ids:ids} } : {fresh:1}).then(function (r) {
        if (ids.length) store('sw_guest_saved', {});
        savedVersion = r.ids.join(',');
        show('<div class="sa-head"><h1 class="sa-h1">' + esc(I.saved) + '</h1></div>' + (r.cards.length ? '<div class="sa-cards">' + r.cards.map(function (c) {
          return '<a class="sa-cardx" href="' + esc(c.url) + '"><span class="sa-ci"' + (c.img ? ' style="background-image:url(\'' + esc(c.img) + '\')"' : '') + '></span><span class="sa-cb"><small>' + esc(c.cn || c.c) + '</small><b>' + esc(c.t) + '</b><small style="text-transform:none;letter-spacing:0;font-weight:400">' + esc(c.l) + '</small><span class="sa-cp">' + esc(c.p || '') + '</span></span><button type="button" class="sa-unsave" data-unsave="' + c.id + '" aria-label="' + esc(I.remove) + '">' + ic('heart') + '</button></a>';
        }).join('') + '</div>' : '<div class="sa-card">' + empty(I.saved, I.noSaved, '<br><a class="sa-btn sa-btn-dark" href="' + esc(D.urls.listings) + '">' + esc(I.browse) + '</a>') + '</div>'));
        on(MAIN, 'click', '[data-unsave]', function (e, b) {
          e.preventDefault(); var id = +b.getAttribute('data-unsave'), card = b.closest('.sa-cardx');
          card.style.opacity = .4;
          api('me/saved', { method: 'POST', body: { remove: [id] } }).then(function (r) { savedVersion = r.ids.join(','); card.remove(); }).catch(function(e) { card.style.opacity = 1; fail(e); });
        });
      });
    };

    /* ---- profile */
    views.profile = function () {
      return api('me').then(function (r) {
        me = r.me; var av = me.avatar ? null : undefined;
        var avHtml = function () { return me.avatar ? '<img src="' + esc(me.avatar) + '" alt="">' : '<b>' + esc(me.initials) + '</b>'; };
        show('<div class="sa-head"><h1 class="sa-h1">' + esc(I.profile) + '</h1></div><div class="sa-prof">' +
          '<aside class="sa-card sa-me"><span class="sa-avatar" id="p-av">' + avHtml() + '</span><h2>' + esc(me.name) + '</h2><p>' + esc(I.memberSince) + ' ' + esc(me.since) + (me.verified ? '<br>' + st('publish', I.verified) : '') + '</p>' +
          '<div class="sa-av-acts"><label class="sa-btn sa-btn-soft sa-btn-sm">' + esc(I.change) + '<input type="file" accept="image/jpeg,image/png,image/webp" id="p-file" hidden></label>' + (me.avatar ? '<button type="button" class="sa-btn sa-btn-sm sa-btn-light" id="p-rm">' + esc(I.remove) + '</button>' : '') + '</div>' +
          '<p style="margin-top:18px"><a class="sa-btn sa-btn-light sa-wide" href="' + esc(D.urls.signout) + '">' + esc(I.signout) + '</a></p></aside>' +
          '<div style="display:flex;flex-direction:column;gap:20px"><form class="sa-card" id="p-form"><div class="sa-card-h"><h2>' + esc(I.profile) + '</h2></div>' +
          '<label class="sa-f"><span>' + esc(I.fullName) + '</span><input type="text" name="name" value="' + esc(me.name) + '" required></label>' +
          '<div class="sa-f2"><label class="sa-f"><span>' + esc(I.phone) + '<em class="sa-req">' + esc(I.required) + '</em></span><input type="tel" name="phone" value="' + esc(me.phone) + '"></label><label class="sa-f"><span>' + esc(I.whatsapp) + '</span><input type="tel" name="whatsapp" value="' + esc(me.whatsapp) + '"></label></div>' +
          '<label class="sa-f"><span>' + esc(I.emailAddr) + '</span><input type="email" name="email" value="' + esc(me.email) + '"></label>' +
          '<label class="sa-f" id="p-cur" hidden><span>' + esc(I.currentPw) + '</span><input type="password" name="current" autocomplete="current-password"></label>' +
          '<div class="sa-f"><span>' + esc(I.location) + '</span><div id="p-loc"></div></div>' +
          '<label class="sa-f"><span>' + esc(I.aboutYou) + '</span><textarea name="about" rows="3">' + esc(me.about) + '</textarea></label>' +
          '<button class="sa-btn sa-btn-dark">' + esc(I.save) + '</button></form>' +
          (me.pwSet === false
            ? '<form class="sa-card" id="pw-form"><div class="sa-card-h"><h2>' + esc(I.setPw) + '</h2></div><p class="sa-muted sa-pw-note">' + esc(I.setPwNote) + '</p><label class="sa-f"><span>' + esc(I.newPw) + '</span><input type="password" name="password" autocomplete="new-password" minlength="8" required></label><input type="hidden" name="current" value=""><button class="sa-btn sa-btn-light">' + esc(I.setPw) + '</button></form>'
            : '<form class="sa-card" id="pw-form"><div class="sa-card-h"><h2>' + esc(I.changePw) + '</h2></div><div class="sa-f2"><label class="sa-f"><span>' + esc(I.currentPw) + '</span><input type="password" name="current" autocomplete="current-password" required></label><label class="sa-f"><span>' + esc(I.newPw) + '</span><input type="password" name="password" autocomplete="new-password" minlength="8" required></label></div><button class="sa-btn sa-btn-light">' + esc(I.changePw) + '</button></form>') +
          '<section class="sa-card sa-devs" id="p-devs"><div class="sa-card-h"><div><h2>' + esc(I.devTitle) + '</h2><p class="sa-muted">' + esc(I.devText) + '</p></div></div><div class="sa-devs-l"><div class="sa-skel" style="height:56px"></div></div></section>' +
          (me.staff ? '' : '<section class="sa-card sa-del"><div class="sa-del-t"><h2>' + esc(I.delAcc) + '</h2><p>' + esc(I.delAccText) + '</p></div><button type="button" class="sa-btn sa-btn-red" id="p-del">' + esc(I.delAcc) + '</button></section>') +
          '</div></div>');
        var lc = locChain(me.loc); $('#p-loc').appendChild(lc.el); enhance(lc.el);
        /* add-ons (SajiloWay PWA: notifications on this device) can add a card under "Signed-in devices" (1.9.56) */
          var f = $('#p-form');
        f.email.addEventListener('input', function () { $('#p-cur').hidden = f.email.value === me.email; });
        function save(extra) {
          var body = { name: f.name.value, phone: f.phone.value, whatsapp: f.whatsapp.value, email: f.email.value, current: f.current.value, loc: lc.get(), about: f.about.value };
          for (var k in extra) body[k] = extra[k];
          return api('me/profile', { method: 'POST', body: body }).then(function (r) { me = r.me; D.me = me; toast(r.msg); $$('.sa-avatar', APP).forEach(function (a) { if (!a.closest('.sa-who')) a.innerHTML = avHtml(); }); return r; });
        }
        f.addEventListener('submit', function (e) { e.preventDefault(); var b = $('button', f); busy(b, 1); save({}).catch(fail).then(function () { busy(b, 0); }); });
        $('#p-file').addEventListener('change', function (e) { var file = e.target.files[0]; if (!file) return; $('#p-av').style.opacity = .5; upload(file).then(function (r) { return save({ avatar: r.id }); }).then(function () { route(); }).catch(fail).then(function () { $('#p-av').style.opacity = 1; }); });
        var rm = $('#p-rm'); if (rm) rm.addEventListener('click', function () { save({ avatar: 0 }).then(route).catch(fail); });
        var pf = $('#pw-form');
        pf.addEventListener('submit', function (e) { e.preventDefault(); var b = $('button', pf); busy(b, 1); api('me/password', { method: 'POST', body: { current: pf.current.value, password: pf.password.value } }).then(function (r) { D.nonce = r.nonce; toast(r.msg); pf.reset(); if (me.pwSet === false) { me.pwSet = true; route(); } }).catch(fail).then(function () { busy(b, 0); }); });
        /* devices signed in to this account (1.9.37) */
        function devs() {
          var box = $('#p-devs .sa-devs-l'); if (!box) return;
          api('me/devices', { keep: 1 }).then(function (r) {
            var rows = r.rows || [], others = rows.filter(function (d) { return !d.me; }).length;
            /* one line per device (browser + system); its sign-ins open underneath (1.9.43) */
            var G = [], by = {};
            rows.forEach(function (d) { var k = d.type + '|' + d.name; if (!by[k]) { by[k] = { name: d.name, type: d.type, me: false, rows: [] }; G.push(by[k]); } by[k].rows.push(d); if (d.me) by[k].me = true; });
            G.sort(function (a, b) { return (b.me - a.me) || ((b.rows[0].t || 0) - (a.rows[0].t || 0)); });
            function line(d) { return esc([d.place, d.ip ? 'IP ' + d.ip : '', d.since ? I.devSince.replace('%s', d.since) : ''].filter(Boolean).join(' · ')); }
            function icon(g) { return '<span class="sa-dev-i">' + ic(g.type === 'phone' ? 'mobile' : g.type === 'tablet' ? 'tablet' : 'monitor') + '</span>'; }
            box.innerHTML = G.map(function (g) {
              var d = g.rows[0];
              if (g.rows.length === 1) return '<div class="sa-dev">' + icon(g) + '<div class="sa-dev-t"><b>' + esc(d.name) + (d.me ? ' <em>' + esc(I.devThis) + '</em>' : '') + '</b><small>' + line(d) + '</small></div><button type="button" class="sa-btn sa-btn-light" data-dev="' + esc(d.id) + '" data-me="' + (d.me ? 1 : 0) + '">' + esc(I.devOut) + '</button></div>';
              var ids = g.rows.filter(function (x) { return !x.me; }).map(function (x) { return x.id; });
              return '<details class="sa-dev-g"><summary class="sa-dev">' + icon(g) + '<div class="sa-dev-t"><b>' + esc(g.name) + (g.me ? ' <em>' + esc(I.devThis) + '</em>' : '') + ' <i class="sa-dev-n">' + esc(String(I.devN).replace('%d', g.rows.length)) + '</i></b><small>' + line(d) + '</small></div>' + (ids.length ? '<button type="button" class="sa-btn sa-btn-light" data-devg="' + esc(ids.join(',')) + '">' + esc(g.me ? I.devOutRest : I.devOut) + '</button>' : '') + '<span class="sa-dev-cv">' + ic('chev') + '</span></summary>' +
                '<div class="sa-dev-ss">' + g.rows.map(function (x) { return '<div class="sa-dev-s"><div class="sa-dev-t"><b>' + esc(x.since || x.name) + (x.me ? ' <em>' + esc(I.devThis) + '</em>' : '') + '</b><small>' + esc([x.place, x.ip ? 'IP ' + x.ip : ''].filter(Boolean).join(' · ')) + '</small></div><button type="button" class="sa-btn sa-btn-light sa-btn-sm" data-dev="' + esc(x.id) + '" data-me="' + (x.me ? 1 : 0) + '">' + esc(I.devOut) + '</button></div>'; }).join('') + '</div></details>';
            }).join('') + (others ? '<button type="button" class="sa-btn sa-btn-dark sa-devs-all" data-devall>' + esc(I.devAll) + '</button>' : '');
          }).catch(function () { box.innerHTML = ''; });
        }
        devs();
        on(MAIN, 'click', '[data-dev]', function (e, b) {
          var mine = b.getAttribute('data-me') === '1';
          confirmBox(mine ? I.devOutMe : I.devOutQ, I.devOut).then(function (ok) {
            if (!ok) return; busy(b, 1);
            api('me/devices/' + b.getAttribute('data-dev'), { method: 'DELETE' }).then(function (r) { if (r.me) { window.memberRequest({signout:true}); return; } toast(r.msg); devs(); }).catch(function (er) { busy(b, 0); fail(er); });
          });
        });
        on(MAIN, 'click', '[data-devg]', function (e, b) {
          e.preventDefault(); e.stopPropagation();
          confirmBox(I.devOutQ, I.devOut).then(function (ok) {
            if (!ok) return; busy(b, 1);
            var ids = b.getAttribute('data-devg').split(',').filter(Boolean);
            ids.reduce(function (p, id) { return p.then(function () { return api('me/devices/' + id, { method: 'DELETE' }); }); }, Promise.resolve()).then(function () { toast(I.devGone); devs(); }).catch(function (er) { busy(b, 0); fail(er); devs(); });
          });
        });
        on(MAIN, 'click', '[data-devall]', function (e, b) { confirmBox(I.devAllQ, I.devAll).then(function (ok) { if (!ok) return; busy(b, 1); api('me/devices/others', { method: 'DELETE' }).then(function (r) { toast(r.msg); devs(); }).catch(function (er) { busy(b, 0); fail(er); }); }); });
        var del = $('#p-del');
        if (del) del.addEventListener('click', function () {
          var m = modal('<h2>' + esc(I.delTitle) + '</h2><ul class="sa-del-l">' + (I.delPoints || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '<li>' + esc(I.delWait) + '</li></ul>' +
            '<label class="sa-f"><span>' + esc(I.delReason) + '</span><textarea rows="2" maxlength="500" name="reason"></textarea></label>' +
            (me.pwSet === false ? '' : '<label class="sa-f"><span>' + esc(I.delPw) + '</span><input type="password" name="password" autocomplete="current-password"></label>') +
            '<label class="sa-check sa-del-c"><input type="checkbox" name="confirm"> <span>' + esc(I.delConfirm) + '</span></label>' +
            '<p class="sa-ferr" hidden></p><div class="sa-modal-a"><button type="button" class="sa-btn sa-btn-light" data-close>' + esc(I.keepAcc) + '</button><button type="button" class="sa-btn sa-btn-red sa-btn-del" data-ok disabled>' + esc(I.delGo) + '</button></div>');
          var c = $('[name=confirm]', m.el), ok = $('[data-ok]', m.el), er = $('.sa-ferr', m.el);
          c.addEventListener('change', function () { ok.disabled = !c.checked; });
          ok.addEventListener('click', function () {
            var pw = $('[name=password]', m.el); er.hidden = true;
            if (pw && !pw.value) { er.textContent = I.delPw; er.hidden = false; pw.focus(); return; }
            busy(ok, 1);
            api('me/delete', { method: 'POST', body: { confirm: 1, password: pw ? pw.value : '', reason: $('[name=reason]', m.el).value } }).then(function (r) {
              try { localStorage.removeItem('umc_tabp_' + (D.type || 'a')); } catch (x) {}
              window.memberRequest({signout:true});
            }).catch(function (e2) { busy(ok, 0); er.textContent = e2 && e2.api && e2.message ? e2.message : I.error; er.hidden = false; });
          });
        });
      });
    };
  }

})();
