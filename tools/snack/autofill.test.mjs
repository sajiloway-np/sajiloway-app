import test from 'node:test';
import assert from 'node:assert/strict';
import { pairedFill, updateField } from '../../src/ui/signInFields.js';

const blank = { login: '', password: '', filled: null };
const login = ['login', 'example@sample.invalid'];
const password = ['password', 'sample-value'];

test('native autofill preserves both batched updates, in either order', () => {
  for (const [first, second] of [[login, password], [password, login]]) {
    const partial = updateField(blank, ...first, true, 100);
    assert.equal(pairedFill(partial.filled), false);
    const pair = updateField(partial, ...second, true, 350);
    assert.equal(pair.login, login[1]);
    assert.equal(pair.password, password[1]);
    assert.equal(pairedFill(pair.filled), true);
    assert.equal(updateField(pair, ...second, true, 400), pair);
    assert.equal(pairedFill(updateField(pair, 'login', 'edited', true, 400).filled), false);
    assert.equal(pairedFill(updateField(partial, ...second, true, 351).filled), false);
  }
});

test('typing, blank values, signup and web never trigger a paired sign-in', () => {
  for (const events of [[['login', 'a'], login, password], [['login', '  '], password], [login, ['password', '']]]) {
    const next = events.reduce((state, [key, value]) => updateField(state, key, value, true, 20), blank);
    assert.equal(pairedFill(next.filled), false);
  }
  const manual = updateField(updateField(blank, ...login, false, 20), ...password, false, 20);
  assert.equal(pairedFill(manual.filled), false);
});
