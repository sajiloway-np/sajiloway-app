import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { dialogTitle, usePage } from './infoLogic';
import styles from './infoStyles';

const h = React.createElement;
const tags = new Set('div section main aside nav article h1 h2 h3 h4 p b strong em small span i u a br ol ul li dl dt dd time address blockquote hr details summary form input select option textarea button label svg path g rect line circle polyline polygon ellipse text tspan'.split(' '));
const names = { class: 'className', viewbox: 'viewBox', tabindex: 'tabIndex', maxlength: 'maxLength',
  autocomplete: 'autoComplete', inputmode: 'inputMode', 'stroke-width': 'strokeWidth', 'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin', 'fill-opacity': 'fillOpacity', 'font-size': 'fontSize',
  'font-weight': 'fontWeight', 'text-anchor': 'textAnchor' };
const font = '@font-face{font-family:SWInfo;src:url("./info/inter-latin.woff") format("woff");font-weight:400 800;font-display:swap}';
function attributes(attrs) {
  const props = {};
  for (const [key, val] of Object.entries(attrs)) {
    if (key === 'style') {
      props.style = {};
      for (const pair of val.split(';')) {
        const [prop, raw] = pair.split(':').map(v => v.trim());
        if (/^(background|margin-top|justify-content|display|height|padding-top|padding-bottom)$/.test(prop) && raw && !/url/i.test(raw)) {
          props.style[prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = raw;
        }
      }
    } else if (key === 'hidden' || key === 'required') props[key] = true;
    else if (/^(class|id|name|value|type|placeholder|maxlength|rows|autocomplete|inputmode|tabindex|role|aria-[a-z]+|data-[a-z-]+|viewbox|width|height|d|fill|stroke|stroke-width|stroke-linejoin|stroke-linecap|rx|ry|r|x|y|x1|x2|y1|y2|cx|cy|opacity|fill-opacity|transform|points|font-size|font-weight|text-anchor)$/.test(key)) {
      props[names[key] || key] = val;
    }
  }
  return props;
}

// Animation from the website's advertise.js, scoped to the active preview.
function animatePlacement(pv) {
  /* Preview: show the whole page, then glide in so the yellow place sits in the middle, hold, and go back. */
  let anims = [], rz;
  function stop() { anims.forEach(function (a) { a.cancel(); }); anims = []; }
  function play() {
    stop();
    const scr = pv.querySelector('.scr'), pg = pv.querySelector('.pg'), tag = pv.querySelector('.tag'), svg = pg.querySelector('svg');
    if (!scr.clientWidth || !scr.clientHeight || !tag || !svg || !svg.viewBox.baseVal.width || !svg.animate || !pv.classList.contains('on')) return;
    const vb = svg.viewBox.baseVal, Sw = scr.clientWidth, Sh = scr.clientHeight;
    pg.style.width = Sw + 'px';
    const k = Sw / vb.width, W = Sw, H = vb.height * k;
    let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    svg.querySelectorAll('[fill="#ffdd00"],[stroke="#ffdd00"]').forEach(function (el) { const b = el.getBBox(); x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x + b.width); y2 = Math.max(y2, b.y + b.height); });
    if (x2 < x1) { x1 = vb.x; y1 = vb.y; x2 = vb.x + vb.width; y2 = vb.y + vb.height; }
    const bx = (x1 - vb.x) * k, by = (y1 - vb.y) * k, bw = (x2 - x1) * k, bh = (y2 - y1) * k;
    const s0 = Math.min(Sw / W, Sh / H) * 0.92, t0 = [(Sw - W * s0) / 2, (Sh - H * s0) / 2];
    const s1 = Math.max(s0 * 1.15, Math.min(Sw * 0.6 / bw, Sh * 0.55 / bh, 3.4)), t1 = [Sw / 2 - (bx + bw / 2) * s1, Sh / 2 - (by + bh / 2) * s1];
    const T = function (t, s) { return 'translate(' + t[0].toFixed(1) + 'px,' + t[1].toFixed(1) + 'px) scale(' + s.toFixed(4) + ')'; };
    /* the tag goes just under the place (or above it when there is no room) */
    const th = 34, below = Sh / 2 + bh * s1 / 2 + 12, ty = below + th <= Sh - 6 ? below : Math.max(6, Sh / 2 - bh * s1 / 2 - th - 12);
    tag.style.transform = 'translate(-50%,0)'; tag.style.left = (Sw / 2) + 'px'; tag.style.top = ty + 'px';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { pg.style.transform = T(t1, s1); tag.style.opacity = 1; return; }
    pg.style.transform = T(t0, s0);
    const ease = 'cubic-bezier(.65,0,.35,1)';
    anims.push(pg.animate([
      { transform: T(t0, s0), offset: 0 }, { transform: T(t0, s0), offset: 0.2, easing: ease },
      { transform: T(t1, s1), offset: 0.48 }, { transform: T(t1, s1), offset: 0.84, easing: ease },
      { transform: T(t0, s0), offset: 1 }
    ], { duration: 7600, iterations: Infinity }));
    anims.push(tag.animate([
      { opacity: 0, translate: '0 8px', offset: 0 }, { opacity: 0, translate: '0 8px', offset: 0.46 },
      { opacity: 1, translate: '0 0', offset: 0.54 }, { opacity: 1, translate: '0 0', offset: 0.8 },
      { opacity: 0, translate: '0 8px', offset: 0.86 }, { opacity: 0, translate: '0 8px', offset: 1 }
    ], { duration: 7600, iterations: Infinity }));
  }

  const resize = () => { clearTimeout(rz); rz = setTimeout(play, 100); };
  const id = requestAnimationFrame(play);
  window.addEventListener('resize', resize);
  return () => {
    window.removeEventListener('resize', resize);
    cancelAnimationFrame(id);
    clearTimeout(rz);
    stop();
  };
}

export default function InfoContent(props) {
  const { roots, ne, follow, page } = props;
  const state = usePage(props);
  const root = useRef(null);
  const last = useRef(null);
  const dialogRef = useRef(null);
  const pictures = {};
  let shown = 0;
  function jump(id) {
    const el = Array.from(root.current.querySelectorAll('[id]')).find(n => n.id === id);
    if (el?.tagName === 'DETAILS') el.open = true;
    el?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  useEffect(() => {
    const links = Array.from(root.current.querySelectorAll('.ip-toc a'));
    if (!links.length || !window.IntersectionObserver) return;
    const watcher = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        const active = links.find(link => link.hash === '#' + entry.target.id);
        links.forEach(link => link.classList.toggle('on', link === active));
      }
    }, { rootMargin: '-76px 0px -65% 0px' });
    root.current.querySelectorAll('.ip-s').forEach(section => watcher.observe(section));
    return () => watcher.disconnect();
  }, []);
  useEffect(() => {
    if (state.modal) {
      dialogRef.current?.querySelector('button')?.focus({ preventScroll: true });
    } else last.current?.focus({ preventScroll: true });
  }, [state.modal]);
  useEffect(() => {
    if (state.success && page === 'contact') root.current.querySelector('.ip-ok')?.scrollIntoView({ block: 'center' });
  }, [state.success, page]);

  useEffect(() => {
    const dialog = state.modal === 'sadv-pv' && dialogRef.current;
    if (dialog) return animatePlacement(dialog);
  }, [state.modal, state.preview]);

  function render(node, index, picture = '') {
    if (typeof node === 'string') return node;
    const [tag, a, children] = node;
    if (!tags.has(tag)) return null;
    /** @type {React.AllHTMLAttributes<HTMLElement> & React.RefAttributes<HTMLElement>} */
    const p = { ...attributes(a), key: index };
    const cls = (a.class || '').split(' ');
    if (a.id?.startsWith('place-')) picture = a.id.slice(6);
    if (tag === 'svg' && picture) pictures[picture] = node;
    if (tag === 'a' && a.href && /^(#|https:\/\/|mailto:|tel:)/i.test(a.href)) {
      p.href = a.href;
      p.onClick = e => {
        e.preventDefault();
        if (a.href.startsWith('#')) jump(a.href.slice(1));
        else follow(a.href);
      };
    }
    if (tag === 'details') {
      if (!state.match(node)) return null;
      shown++;
      p.key = index + '-' + state.query.join(' ');
      if (state.query.length && shown <= 3) p.open = true;
    }
    if (cls.includes('hp-none')) p.hidden = shown !== 0;
    if (cls.includes('ip-form')) p.id = 'ip-form';
    if (tag === 'form') {
      p.noValidate = true;
      p.hidden = !!state.success;
      p.onSubmit = e => {
        e.preventDefault();
        const select = e.currentTarget.querySelector('select[name=type]');
        state.send(select instanceof HTMLSelectElement ? select.selectedOptions[0]?.textContent : undefined, a);
      };
    }
    if (['input','textarea','select'].includes(tag)) {
      const name = a.id === 'hp-q' ? 'search' : a.name;
      p.value = state.values[name] || '';
      p.onChange = e => {
        const input = e.currentTarget;
        if ('value' in input) state.update(name, input.value);
      };
      p.disabled = state.busy;
      if (name === 'search') p.onKeyDown = e => {
        if (e.key === 'Escape') state.update('search', '');
        if (e.key === 'Enter') root.current.querySelector('.hp-faq')?.scrollIntoView({ block: 'start' });
      };
    }
    if (cls.includes('hp-find-b')) p.onClick = () => root.current.querySelector('.hp-faq')?.scrollIntoView({ block: 'start' });
    if ('data-topic' in a) {
      if (a['data-topic'] === state.values.type) p.className += ' on';
      p.onClick = () => { state.update('type', a['data-topic']); jump('ip-form'); };
    }
    if ('data-ask' in a || 'data-pv' in a) p.onClick = e => {
      last.current = e.currentTarget;
      if ('data-pv' in a) state.show(a['data-pvt'], pictures[a['data-pv']]);
      else state.ask(a['data-ask']);
    };
    if ('data-close' in a) p.onClick = state.close;
    if ('data-ask-from-pv' in a) p.onClick = () => state.ask(state.preview.title);
    if (cls.includes('sadv-md')) {
      if (a.id !== state.modal) return null;
      p.className += ' on';
      p.ref = dialogRef;
      p.role = 'dialog';
      p['aria-modal'] = true;
      if (a.id === 'sadv-ask' && state.success) {
        delete p['aria-labelledby'];
        p['aria-label'] = dialogTitle(node, state.preview, state.success);
      }
      p.style = { top:0, height:'100dvh', overscrollBehavior:'contain', touchAction:'pan-y' };
      p.onClick = e => { if (e.target === e.currentTarget) state.close(); };
      p.onKeyDown = e => {
        if (e.key === 'Escape') state.close();
        if (e.key !== 'Tab') return;
        const items = Array.from(e.currentTarget.querySelectorAll('button,input,textarea,select'))
          .filter(el => el instanceof HTMLElement && el.tabIndex >= 0 && el.offsetWidth && !el.matches(':disabled'));
        const first = items[0], end = items[items.length - 1];
        if (e.shiftKey && e.target === first && end instanceof HTMLElement) { e.preventDefault(); end.focus(); }
        if (!e.shiftKey && e.target === end && first instanceof HTMLElement) { e.preventDefault(); first.focus(); }
      };
    }
    if (a.id === 'sajilo-advertise') p.inert = !!state.modal;
    if (cls.includes('frm')) p.hidden = !!state.success;
    if (cls.includes('ok') || (cls.includes('ip-ok') && 'hidden' in a)) p.hidden = !state.success;
    if (cls.includes('send') || cls.includes('ip-send')) p.disabled = state.busy;
    if (['input','hr','br','textarea'].includes(tag)) return h(tag, p);
    let content;
    if (cls.includes('ip-er') || cls.includes('er')) {
      p.hidden = !state.error;
      p.role = 'alert';
      content = state.error;
    } else if (cls.includes('okm')) content = state.success;
    else if (a.id === 'sadv-pv-t') content = state.preview?.title;
    else if (cls.includes('pg')) content = state.preview?.svg && render(state.preview.svg, 0);
    else if (tag === 'em' && state.modal === 'sadv-pv' && !children.length) content = 'sajiloway.com';
    else content = children.map((child, i) => render(child, i, picture));
    if (cls.includes('sadv-md')) {
      return createPortal(h('div', { className:'sw-info sw-overlay', lang:ne ? 'ne' : 'en' },
        h('style', null, '.sw-overlay .sadv-md .box{max-height:calc(100dvh - 36px);overscroll-behavior:contain}.sw-overlay .sadv-md h3{padding-right:42px}.sw-overlay .scr{overflow:hidden}'),
        h(tag, p, content)), document.body, a.id);
    }
    return h(tag, p, content);
  }
  return <div ref={root} className="sw-info" lang={ne ? 'ne' : 'en'}>
    <style>{font + styles}</style>
    {roots.map((node, i) => render(node, i))}
  </div>;
}
