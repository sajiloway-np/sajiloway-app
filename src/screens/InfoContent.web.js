import React, { useEffect, useRef } from 'react';
import { SITE } from '../config';
import { usePage } from './infoLogic';
import styles from './infoStyles';

const h = React.createElement;
const tags = new Set('div section main aside nav article h1 h2 h3 h4 p b strong em small span i u a br ol ul li dl dt dd time address blockquote hr details summary form input select option textarea button label svg path g rect line circle polyline polygon ellipse text tspan'.split(' '));
const names = { class: 'className', viewbox: 'viewBox', tabindex: 'tabIndex', maxlength: 'maxLength',
  autocomplete: 'autoComplete', inputmode: 'inputMode', 'stroke-width': 'strokeWidth', 'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin', 'fill-opacity': 'fillOpacity', 'font-size': 'fontSize',
  'font-weight': 'fontWeight', 'text-anchor': 'textAnchor' };
const font = '@font-face{font-family:SWInfo;src:url("' + SITE + '/wp-content/plugins/unified-marketplace-core/assets/fonts/inter-latin.woff?v=1") format("woff");font-weight:400 800;font-display:swap}';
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

export default function InfoContent(props) {
  const { roots, ne, follow, page } = props;
  const state = usePage(props);
  const root = useRef(null);
  const last = useRef(null);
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
      root.current.querySelector('.sadv-md.on button')?.focus({ preventScroll: true });
    } else last.current?.focus({ preventScroll: true });
  }, [state.modal]);
  useEffect(() => {
    if (state.success && page === 'contact') root.current.querySelector('.ip-ok')?.scrollIntoView({ block: 'center' });
  }, [state.success, page]);

  function render(node, index, picture = '') {
    if (typeof node === 'string') return node;
    const [tag, a, children] = node;
    if (!tags.has(tag)) return null;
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
    if (tag === 'form') {
      p.hidden = !!state.success;
      p.onSubmit = e => {
        e.preventDefault();
        const select = e.currentTarget.querySelector('select[name=type]');
        state.send(select?.selectedOptions[0]?.textContent);
      };
    }
    if (['input','textarea','select'].includes(tag)) {
      const name = a.id === 'hp-q' ? 'search' : a.name;
      p.value = state.values[name] || '';
      p.onChange = e => state.update(name, e.target.value);
      p.disabled = state.busy;
      if (name === 'search') p.onKeyDown = e => {
        if (e.key === 'Escape') state.update('search', '');
        if (e.key === 'Enter') root.current.querySelector('.hp-faq')?.scrollIntoView({ block: 'start' });
      };
    }
    if (cls.includes('hp-find-b')) p.onClick = () => root.current.querySelector('.hp-faq')?.scrollIntoView({ block: 'start' });
    if ('data-topic' in a) {
      if (a['data-topic'] === state.values.type) p.className += ' on';
      p.onClick = () => { state.update('type', a['data-topic']); jump('ip-cf'); };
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
      p.onClick = e => { if (e.target === e.currentTarget) state.close(); };
      p.onKeyDown = e => {
        if (e.key === 'Escape') state.close();
        if (e.key !== 'Tab') return;
        const items = Array.from(e.currentTarget.querySelectorAll('button,input,textarea,select')).filter(el => el.tabIndex >= 0 && el.offsetWidth && !el.disabled);
        const first = items[0], end = items[items.length - 1];
        if (e.shiftKey && e.target === first) { e.preventDefault(); end?.focus(); }
        if (!e.shiftKey && e.target === end) { e.preventDefault(); first?.focus(); }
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
    return h(tag, p, content);
  }
  return h('div', { ref: root, className: 'sw-info', lang: ne ? 'ne' : 'en' },
    h('style', null, font + styles), roots.map((node, i) => render(node, i)));
}
