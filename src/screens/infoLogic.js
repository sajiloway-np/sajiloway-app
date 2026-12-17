// Shared interactions for the web and phone layouts.
import { useRef, useState } from 'react';

export const words = node => typeof node === 'string' ? node : node[2].map(words).join(' ');
const normalize = value => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
export function usePage({ ne, page, drafts, submit }) {
  const [values, set] = useState(drafts.current);
  const [modal, setModal] = useState('');
  const [preview, previewing] = useState(null);
  const [busy, sending] = useState(false);
  const [error, fail] = useState('');
  const [success, sent] = useState('');
  const sendingRef = useRef(false);
  const update = (k, v) => {
    drafts.current = { ...drafts.current, [k]: v };
    set(drafts.current);
  };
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
  async function send(topic) {
    if (sendingRef.current) return;
    const clean = Object.fromEntries(Object.entries(values).map(([k,v]) => [k, v.trim()]));
    if (!clean.name || (page === 'contact' && (!clean.message || !clean.type || !clean.email))
      || (page === 'advertise' && !clean.email && !clean.phone)) {
      return fail(page === 'advertise'
        ? (ne ? 'नाम र फोन वा इमेल दिनुहोस्।' : 'Enter your name and either a phone number or email.')
        : (ne ? 'कृपया आवश्यक विवरण भर्नुहोस्।' : 'Please fill in the required fields.'));
    }
    if (clean.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean.email)) {
      return fail(ne ? 'सही इमेल लेख्नुहोस्।' : 'Please enter a valid email address.');
    }
    fail('');
    sendingRef.current = true;
    sending(true);
    try {
      sent(await submit(clean, topic));
      set({});
    } catch (e) {
      fail(e.detail || (ne ? 'सन्देश पठाउन सकिएन। फेरि प्रयास गर्नुहोस्।' : 'Message could not be sent. Please try again.'));
    } finally {
      sendingRef.current = false;
      sending(false);
    }
  }
  return { values, update, ask, show, modal, preview, close, match, query, send, busy, success, error };
}
