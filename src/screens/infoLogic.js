// Shared interactions for the web and phone layouts.
import { useRef, useState } from 'react';

export const words = node => typeof node === 'string' ? node : node[2].map(words).join(' ');
const normalize = value => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

// The preview, enquiry form and sent confirmation have distinct headings.
// A preview can stay in memory after opening the enquiry form.
export function dialogTitle(node, preview, sent) {
  if (!Array.isArray(node)) return '';
  const [tag, attrs, children] = node;
  if (attrs.id === 'sadv-pv') return preview?.title;
  if ((attrs.class === 'frm' && sent) || (attrs.class === 'ok' && !sent)) return '';
  if (tag === 'h3') return words(node);
  for (const child of children) {
    const title = dialogTitle(child, preview, sent);
    if (title) return title;
  }
  return '';
}

// Contact supplies translations on the form itself. Offline copies may
// predate those attributes, and advertising has different requirements.
export function enquiryError(page, fields, ne, labels = {}) {
  if (page === 'contact' && (!fields.name || !fields.email || !fields.type || !fields.message)) {
    return labels['data-req'] || (ne ? 'कृपया भर्नै पर्ने ठाउँहरू भर्नुहोस्।' : 'Please fill in the required fields.');
  }
  if (page === 'advertise' && (!fields.name || (!fields.email && !fields.phone))) {
    return ne ? 'नाम र फोन वा इमेल दिनुहोस्।' : 'Enter your name and either a phone number or email.';
  }
  if (fields.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email)) {
    return labels['data-mail'] || (ne ? 'कृपया सही इमेल ठेगाना लेख्नुहोस्।' : 'Please enter a valid email address.');
  }
  return '';
}

export function usePage({ ne, page, values, setValues, submit }) {
  const [modal, setModal] = useState('');
  const [preview, previewing] = useState(null);
  const [busy, sending] = useState(false);
  const [error, fail] = useState('');
  const [success, sent] = useState('');
  const sendingRef = useRef(false);
  const update = (k, v) => setValues(previous => ({ ...previous, [k]: v }));
  const query = normalize(values.search || '').trim().split(/\s+/).filter(Boolean);
  const match = item => query.every(q => normalize(words(item)).includes(q));
  function ask(place) {
    if (busy) return;
    fail('');
    sent('');
    update('place', place);
    setModal('sadv-ask');
  }
  function show(title, svg) {
    previewing({ title, svg });
    setModal('sadv-pv');
  }
  function close() {
    if (!busy) setModal('');
  }
  async function send(topic, labels = {}) {
    if (sendingRef.current) return;
    const clean = Object.fromEntries(Object.entries(values).map(([k,v]) => [k, v.trim()]));
    const invalid = enquiryError(page, clean, ne, labels);
    if (invalid) return fail(invalid);
    fail('');
    sendingRef.current = true;
    sending(true);
    try {
      sent(await submit(clean, topic));
      setValues({});
    } catch (e) {
      fail(e.detail || (ne ? 'सन्देश पठाउन सकिएन। फेरि प्रयास गर्नुहोस्।' : 'Message could not be sent. Please try again.'));
    } finally {
      sendingRef.current = false;
      sending(false);
    }
  }
  return { values, update, ask, show, modal, preview, close, match, query, send, busy, success, error };
}
