import test from 'node:test';
import assert from 'node:assert/strict';
import { dialogTitle, enquiryError } from '../../src/screens/infoLogic.js';

test('advertising dialogs announce the current heading after leaving a preview', () => {
  const preview = { title: 'Homepage banner' };
  const form = ['div', { id: 'sadv-ask' }, [
    ['div', { class: 'frm' }, [['h3', {}, ['Ask about advertising']]]],
    ['div', { class: 'ok' }, [['h3', {}, ['Message sent']]]],
  ]];
  assert.equal(dialogTitle(['div', { id: 'sadv-pv' }, []], preview, false), preview.title);
  assert.equal(dialogTitle(form, preview, false), 'Ask about advertising');
  assert.equal(dialogTitle(form, preview, true), 'Message sent');
});

test('contact uses the active form’s validation messages and accepts optional fields being blank', () => {
  const labels = { 'data-req': 'Required by this form', 'data-mail': 'Email is invalid' };
  const fields = { name: 'Test', email: 'test@example.invalid', type: 'account', message: 'Please help' };
  for (const key of Object.keys(fields)) {
    assert.equal(enquiryError('contact', { ...fields, [key]: '' }, false, labels), labels['data-req']);
  }
  const badEmail = { ...fields, email: 'test@' };
  assert.equal(enquiryError('contact', badEmail, false, labels), labels['data-mail']);
  assert.equal(enquiryError('contact', fields, false, labels), '');
  assert.match(enquiryError('contact', badEmail, true), /इमेल/);
  assert.match(enquiryError('contact', {}, true), /भर्नुहोस्/);
});

test('advertising accepts a phone or an email without a contact topic or message', () => {
  const fields = { name: 'Test' };
  assert.ok(enquiryError('advertise', fields, false));
  assert.ok(enquiryError('advertise', { phone: '1234' }, true));
  assert.equal(enquiryError('advertise', { ...fields, phone: '1234' }, true), '');
  assert.equal(enquiryError('advertise', { ...fields, email: 'test@example.invalid' }, false), '');
  assert.ok(enquiryError('advertise', { ...fields, email: 'bad', phone: '1234' }, false));
});
