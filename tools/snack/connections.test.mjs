import test from 'node:test';
import assert from 'node:assert/strict';
import { configuredTabs, reminderDue } from '../../src/appSettings.js';
import { roadblockPage, roadblockPlan, eligible } from '../../src/roadblock.js';

const standard = ['home', 'listings', 'post', 'saved', 'settings'].map(key => ({ key, on:true, label:key }));
const creative = { type:'banner', img:'https://example.test/phone.png', id:1 };
function feed(places, rules = {}, items = [creative]) {
  return { roadblock_rules: { places, ...rules }, placements: { roadblock: { items } } };
}

test('Legacy dashboard, disabled maps, too few or duplicate tabs keep usable navigation', () => {
  const tabs = standard.slice(0, 3).concat({ key:'map', on:true, icon:'map', label:'नक्सा' });
  assert.equal(configuredTabs({ tabs }, standard), standard);
  const config = { menu_version:2, tabs };
  assert.equal(configuredTabs(config, standard)[3].label, 'नक्सा');
  assert.equal(configuredTabs({ ...config, map:{ on:false } }, standard).length, 3);
  for (const bad of [tabs.slice(0, 2), tabs.concat(tabs[0]), null, [{ key:'invalid' }]]) {
    assert.equal(configuredTabs({ ...config, tabs:bad }, standard), standard);
  }
});

test('Zero disables reminders and fractional days and absent settings match WordPress', () => {
  const day = 86400000;
  assert.equal(reminderDue(0, 0, 9*day), false);
  assert.equal(reminderDue(0.5, 1, day/2), false);
  assert.equal(reminderDue(0.5, 1, day/2 + 1), true);
  assert.equal(reminderDue(undefined, 0, 7*day), true);
});

test('Roadblock follows page selection on public tabs, categories, items, map and chosen information pages', () => {
  for (const [route, params, place] of [
    ['home', {}, 'home'], ['tab_search', {}, 'listings'], ['listings', {}, 'listings'],
    ['S_map', {}, 'map'], ['S_listings', {cat:1}, 'browse'], ['Categories', {}, 'browse'], ['Ad', {}, 'ad'],
  ]) {
    const page = roadblockPage(route, params);
    assert.ok(roadblockPlan(feed([place]), page));
    assert.equal(roadblockPlan(feed([]), page), null);
  }
  const privacy = roadblockPage('Info', {page:'privacy'});
  assert.ok(roadblockPlan(feed(['pages'], { pages:['privacy'] }), privacy));
  assert.equal(roadblockPlan(feed(['pages'], { pages:['terms'] }), privacy), null);
  for (const route of ['Login', 'SettingsLogin', 'Account', 'S_post', 'PostAd', 'settings', 'saved', 'WebPage', 'Search', 'unknown']) {
    assert.equal(roadblockPlan(feed(['all']), roadblockPage(route, {})), null);
  }
});

test('No roadblock on missing campaigns, disabled ads, bad URLs or incomplete responses', () => {
  for (const invalid of [null, {}, feed(['all'], {enabled:false}), feed(['home'], {}, []),
    feed(['home'], {}, [{ ...creative, img:'file://private' }]), feed(['home'], {}, [null])]) {
    assert.equal(roadblockPlan(invalid, 'home'), null);
  }
});

test('Roadblock countdown and visitor frequency match the published rules including every visit', () => {
  const plan = roadblockPlan(feed(['home'], {every_hours:0.5, delay_seconds:2, close_after_seconds:3, auto_close_seconds:9}), 'home');
  assert.deepEqual(plan, { choices:[creative], cooldown:1800000, delay:2000, lock:3, auto:9 });
  assert.equal(eligible(plan, 500, 1800499), false);
  assert.equal(eligible(plan, 500, 1800500), true);
  assert.equal(eligible(roadblockPlan(feed(['all'], {every_hours:0}), 'ad'), 500, 501), true);
});
