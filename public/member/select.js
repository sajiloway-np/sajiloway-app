/* SajiloWay dropdowns: one look for every <select> on SajiloWay pages.
 * The native <select> stays in the form (values, events, form posts); a styled button and list sit on top.
 * Usage: SajiloSelect.enhance(rootElement, { search: 'Search' }); SajiloSelect.close();
 * Add data-native to a <select> to leave it as the browser draws it. */
(function () {
  'use strict';
  if (window.SajiloSelect) return;
  var openSel = null, menu = null, opts = {};
  var CHEV = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var P = window.HTMLSelectElement && HTMLSelectElement.prototype;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function label(s) {
    var w = s.saw; if (!w) return;
    var o = s.options[s.selectedIndex];
    w.lab.textContent = o ? o.textContent : '';
    w.el.classList.toggle('ph', !o || o.value === '');
    w.el.classList.toggle('dis', s.disabled); w.btn.disabled = s.disabled;
  }
  function make(s) {
    var el = document.createElement('span'); el.className = 'sa-sel';
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sa-sel-b'; btn.innerHTML = '<span></span>' + CHEV;
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    var lab = s.closest('label'); if (lab) { var t = lab.querySelector('span'); if (t) btn.setAttribute('aria-label', t.textContent); }
    s.parentNode.insertBefore(el, s); el.appendChild(s); el.appendChild(btn); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true');
    s.saw = { el: el, btn: btn, lab: btn.firstChild };
    /* keep the button text right when code sets .value / .selectedIndex */
    ['value', 'selectedIndex'].forEach(function (k) {
      var d = Object.getOwnPropertyDescriptor(P, k); if (!d || !d.set) return;
      try { Object.defineProperty(s, k, { configurable: true, get: function () { return d.get.call(this); }, set: function (v) { d.set.call(this, v); label(this); } }); } catch (e) {}
    });
    label(s);
    btn.addEventListener('click', function () { if (openSel === s) close(); else open(s); });
    btn.addEventListener('keydown', function (e) { if (openSel !== s && /^(ArrowDown|ArrowUp|Enter| )$/.test(e.key)) { e.preventDefault(); open(s); } });
    s.addEventListener('change', function () { label(s); });
    if (s.form) s.form.addEventListener('reset', function () { setTimeout(function () { label(s); }, 0); });
    if (window.MutationObserver) new MutationObserver(function () { label(s); }).observe(s, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  }
  function open(s) {
    close(); if (s.disabled) return; openSel = s; s.saw.el.classList.add('open'); s.saw.btn.setAttribute('aria-expanded', 'true');
    var many = s.options.length > 9, act = Math.max(0, s.selectedIndex), items = [];
    menu = document.createElement('div'); menu.className = 'sa-sel-m';
    menu.innerHTML = (many ? '<input class="sa-sel-q" type="text" autocomplete="off" placeholder="' + esc(opts.search || s.getAttribute('data-search') || ((window.UMC_T && window.UMC_T['Search']) || 'Search')) + '">' : '') + '<div class="sa-sel-l" role="listbox" data-native-scroll></div>';
    document.body.appendChild(menu);
    var L = menu.querySelector('.sa-sel-l'), Q = menu.querySelector('.sa-sel-q');
    /* the mouse wheel over an open list scrolls the list – never the page behind it */
    menu.addEventListener('wheel', function (e) { if (e.ctrlKey) return; e.preventDefault(); e.stopPropagation(); L.scrollTop += e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY; }, { passive: false });
    function draw() {
      var q = Q ? Q.value.toLowerCase() : ''; items = [];
      L.innerHTML = Array.prototype.map.call(s.options, function (o, i) {
        /* an empty "—" line is only the box's placeholder, never a choice in the list */
        if (o.hidden || (o.value === '' && /^[\s\u2014\u2013-]*$/.test(o.textContent)) || (q && o.textContent.toLowerCase().indexOf(q) < 0)) return '';
        items.push(i);
        return '<div class="sa-sel-o' + (i === s.selectedIndex ? ' on' : '') + (o.disabled ? ' off' : '') + '" role="option" aria-selected="' + (i === s.selectedIndex) + '" data-i="' + i + '">' + esc(o.textContent || ' ') + '</div>';
      }).join('');
      act = Math.max(0, items.indexOf(s.selectedIndex)); paint();
    }
    function paint() {
      Array.prototype.forEach.call(L.children, function (o, k) {
        o.classList.toggle('act', k === act);
        if (k === act) { var t = o.offsetTop; if (t < L.scrollTop || t + o.offsetHeight > L.scrollTop + L.clientHeight) L.scrollTop = t - L.clientHeight / 2; }
      });
    }
    function pick(i) {
      if (i == null || s.options[i].disabled) return;
      var ch = s.selectedIndex !== i; s.selectedIndex = i; label(s); var b = s.saw.btn; close(); b.focus({ preventScroll: true });
      if (ch) { s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    function key(e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); act = Math.min(items.length - 1, act + 1); paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); act = Math.max(0, act - 1); paint(); }
      else if (e.key === 'Enter') { e.preventDefault(); pick(items[act]); }
      else if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') e.stopPropagation(); var b = s.saw.btn; close(); if (e.key === 'Escape') b.focus(); }
    }
    draw(); place();
    if (Q) { if (window.matchMedia('(hover:hover)').matches) Q.focus(); else { menu.tabIndex = -1; menu.focus({ preventScroll: true }); } Q.addEventListener('input', draw); Q.addEventListener('keydown', key); menu.addEventListener('keydown', function (e) { if (e.target === menu) key(e); }); }
    else { menu.tabIndex = -1; menu.focus({ preventScroll: true }); menu.addEventListener('keydown', key); }
    menu.addEventListener('mousedown', function (e) { if (!e.target.closest('.sa-sel-q')) e.preventDefault(); });
    menu.addEventListener('click', function (e) { var o = e.target.closest('.sa-sel-o'); if (o) pick(+o.getAttribute('data-i')); });
  }
  function place() {
    if (!openSel || !menu) return;
    var r = openSel.saw.btn.getBoundingClientRect(), vh = window.innerHeight, vw = window.innerWidth, w = Math.max(200, r.width), mh = Math.min(320, menu.scrollHeight);
    if (r.bottom < 0 || r.top > vh) { close(); return; }
    menu.style.width = Math.min(w, vw - 16) + 'px'; menu.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + 'px';
    if (r.bottom + mh + 8 > vh && r.top > mh + 8) { menu.style.top = ''; menu.style.bottom = (vh - r.top + 6) + 'px'; }
    else { menu.style.bottom = ''; menu.style.top = (r.bottom + 6) + 'px'; menu.style.maxHeight = Math.max(160, Math.min(320, vh - r.bottom - 14)) + 'px'; }
  }
  function close() {
    if (!openSel) return;
    openSel.saw.el.classList.remove('open'); openSel.saw.btn.setAttribute('aria-expanded', 'false');
    if (menu && menu.parentNode) menu.parentNode.removeChild(menu); menu = null; openSel = null;
  }
  function enhance(root, o) {
    if (o) opts = o;
    var ins = (root || document).querySelectorAll('input[list]:not([data-native])');
    for (var j = 0; j < ins.length; j++) if (!ins[j].sac) combo(ins[j]);
    if (!P) return;
    var list = (root || document).querySelectorAll('select:not([data-native]):not([multiple])');
    for (var i = 0; i < list.length; i++) if (!list[i].saw) make(list[i]);
  }

  /* Type-or-pick boxes (Brand, Model …, 1.9.49): the browser's own suggestion list is replaced by the SajiloWay list.
   * The text box stays a normal text box – people can type anything; the list only helps. */
  var cmb = null, cm = null;
  function combo(inp) {
    var lid = inp.getAttribute('list'), words = [];
    function fresh() { var dl = document.getElementById(lid); if (dl) words = Array.prototype.map.call(dl.options, function (o) { return o.value; }).filter(Boolean); return words; }
    fresh();
    inp.removeAttribute('list'); inp.setAttribute('autocomplete', 'off'); inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false');
    var wrap = document.createElement('span'); wrap.className = 'sa-cmb'; inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
    var tg = document.createElement('button'); tg.type = 'button'; tg.className = 'sa-cmb-t'; tg.tabIndex = -1; tg.setAttribute('aria-hidden', 'true'); tg.innerHTML = CHEV; wrap.appendChild(tg);
    inp.sac = { words: words, wrap: wrap };
    var act = -1, shown = [];
    function list(all) {
      var q = all ? '' : inp.value.trim().toLowerCase();
      shown = fresh().filter(function (w) { return !q || w.toLowerCase().indexOf(q) > -1; }).sort(function (a, b) { return q ? (a.toLowerCase().indexOf(q) === 0 ? 0 : 1) - (b.toLowerCase().indexOf(q) === 0 ? 0 : 1) : 0; }).slice(0, 60);
      if (!shown.length) { shut(); return; }
      if (cmb !== inp) { close(); shut(); cmb = inp; cm = document.createElement('div'); cm.className = 'sa-sel-m sa-cmb-m'; cm.innerHTML = '<div class="sa-sel-l" role="listbox" data-native-scroll></div>'; document.body.appendChild(cm);
        cm.addEventListener('mousedown', function (e) { e.preventDefault(); });
        cm.addEventListener('click', function (e) { var o = e.target.closest('.sa-sel-o'); if (o) pick(+o.getAttribute('data-i')); });
        cm.addEventListener('wheel', function (e) { if (e.ctrlKey) return; e.preventDefault(); e.stopPropagation(); var L = cm.firstChild; L.scrollTop += e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY; }, { passive: false });
        wrap.classList.add('open'); inp.setAttribute('aria-expanded', 'true'); }
      act = -1;
      cm.firstChild.innerHTML = shown.map(function (w, i) { return '<div class="sa-sel-o' + (w === inp.value ? ' on' : '') + '" role="option" data-i="' + i + '">' + esc(w) + '</div>'; }).join('');
      at();
    }
    function at() {
      if (!cm || cmb !== inp) return;
      var r = inp.getBoundingClientRect(), vh = window.innerHeight, vw = window.innerWidth, w = Math.max(200, r.width), mh = Math.min(300, cm.scrollHeight);
      if (r.bottom < 0 || r.top > vh) { shut(); return; }
      cm.style.width = Math.min(w, vw - 16) + 'px'; cm.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + 'px';
      if (r.bottom + mh + 8 > vh && r.top > mh + 8) { cm.style.top = ''; cm.style.bottom = (vh - r.top + 6) + 'px'; cm.style.maxHeight = '300px'; }
      else { cm.style.bottom = ''; cm.style.top = (r.bottom + 6) + 'px'; cm.style.maxHeight = Math.max(150, Math.min(300, vh - r.bottom - 14)) + 'px'; }
    }
    function paint() { if (!cm) return; Array.prototype.forEach.call(cm.firstChild.children, function (o, k) { o.classList.toggle('act', k === act); if (k === act) o.scrollIntoView({ block: 'nearest' }); }); }
    function pick(i) { inp.value = shown[i]; shut(); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); }
    function shut() { if (cmb === inp) { if (cm && cm.parentNode) cm.parentNode.removeChild(cm); cm = null; cmb = null; } wrap.classList.remove('open'); inp.setAttribute('aria-expanded', 'false'); }
    inp.sac.shut = shut; inp.sac.at = at;
    inp.addEventListener('focus', function () { list(true); });
    inp.addEventListener('click', function () { if (cmb !== inp) list(true); });
    inp.addEventListener('input', function (e) { if (e.isTrusted !== false) list(false); });
    inp.addEventListener('blur', function () { setTimeout(shut, 120); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (cmb !== inp) list(true); else { act = Math.min(shown.length - 1, act + 1); paint(); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); act = Math.max(0, act - 1); paint(); }
      else if (e.key === 'Enter' && cmb === inp && act > -1) { e.preventDefault(); pick(act); }
      else if (e.key === 'Escape' && cmb === inp) { e.stopPropagation(); shut(); }
      else if (e.key === 'Tab') shut();
    });
    tg.addEventListener('mousedown', function (e) { e.preventDefault(); });
    tg.addEventListener('click', function () { if (cmb === inp) shut(); else { inp.focus(); list(true); } });
  }
  window.addEventListener('scroll', function (e) { if (cmb && !(cm && cm.contains(e.target))) cmb.sac.at(); }, true);
  window.addEventListener('resize', function () { if (cmb) cmb.sac.at(); });
  /* The field title (label) never opens anything: only the box itself opens the SajiloWay list (like the filters on the listings page). */
  document.addEventListener('click', function (e) {
    var l = e.target.closest && e.target.closest('label'); if (!l || e.target.closest('.sa-sel')) return;
    var c = l.control || l.querySelector('select'); if (c && c.saw) e.preventDefault();
  }, true);
  document.addEventListener('mousedown', function (e) { if (openSel && !e.target.closest('.sa-sel-m') && !openSel.saw.el.contains(e.target)) close(); });
  document.addEventListener('touchstart', function (e) { if (openSel && !e.target.closest('.sa-sel-m') && !openSel.saw.el.contains(e.target)) close(); }, { passive: true });
  window.addEventListener('scroll', function (e) { if (openSel && !(menu && menu.contains(e.target))) place(); }, true);
  window.addEventListener('resize', function () { if (openSel) place(); });
  window.SajiloSelect = { enhance: enhance, close: close, sync: label };
})();
