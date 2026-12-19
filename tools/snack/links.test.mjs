import test from 'node:test';
import assert from 'node:assert/strict';
import { routeLink } from '../../src/linkRoutes.js';

const site = 'https://sajiloway.com';
const pages = { account: site + '/account/', post_ad: site + '/account/#post', help: site + '/help-faqs/' };
const route = (url, signedIn = false, hint) => routeLink(url, hint, site, pages, signedIn);

test('SajiloWay map links open the map and keep external maps external', () => {
  assert.deepEqual(route('/map/?umc_l=ne'), { tab: 'map' });
  assert.deepEqual(route('', false, 'map'), { tab: 'map' });
  const url = 'https://www.google.com/maps/search/?query=Kathmandu';
  assert.deepEqual(route(url), { out: url });
});

test('FAQ registration links open sign-up for guests and the account for members', () => {
  for (const link of [site + '/account/?sa=signup', '/account/?umc_l=ne&sa=signup', '/register/', '/signup/']) {
    assert.deepEqual(route(link), { screen: 'Login', params: { mode: 'up' } });
    assert.deepEqual(route(link, true), { screen: 'Account', params: { section: 'overview' } });
  }
  assert.deepEqual(route('/signin/'), { screen: 'Login', params: { mode: 'in' } });
  for (const path of ['/account/?sa=forgot', '/account/?sa=google', '/signin/?action=lostpassword', '/account/?action=rp']) {
    assert.deepEqual(route(path), { web: site + path });
  }
});

test('public and nested account links preserve the requested destination', () => {
  assert.deepEqual(route('/help-faqs/'), { screen: 'Info', params: { page: 'help' } });
  assert.deepEqual(route('/about/'), { screen: 'About' });
  assert.deepEqual(route('/account/#post'), { tab: 'post' });
  assert.deepEqual(route('/account/#saved'), { tab: 'saved' });
  for (const section of ['ads', 'devices', 'profile', 'chat', 'help']) {
    assert.deepEqual(route('/account/#' + section), { screen: 'Account', params: { section } });
  }
  assert.deepEqual(route('/account/#messages'), { screen: 'Account', params: { section: 'chat' } });
});

test('listing links retain the website category, place, sort and search filters', () => {
  const results = params => ({ screen: 'Results', params });
  assert.deepEqual(route('/listings/'), results({}));
  assert.deepEqual(route('/listings/?feat=1'), results({ feat: 1 }));
  assert.deepEqual(route('/listings/in/kathmandu/'), results({ loc: 'kathmandu' }));
  assert.deepEqual(route('/listings/cars-vehicles/motorcycles/in/lalitpur/?sort=plh&q=blue+bike'),
    results({ cat: 'motorcycles', loc: 'lalitpur', sort: 'plh', q: 'blue bike' }));
  assert.deepEqual(route('/listings/?cat=13&sub=21&loc=146&pmin=200&pmax=4000&cond=Used&sort=za'),
    results({ cat: '21', loc: '146', pmin: '200', pmax: '4000', cond: 'Used', sort: 'za' }));
  assert.deepEqual(route('/listings/?q=' + encodeURIComponent('घर')), results({ q: 'घर' }));
  for (const query of ['page=2', 'sx=only', 'sort=mine', 'a_rooms=2']) {
    const link = site + '/listings/?' + query;
    assert.deepEqual(route(link), { web: link });
  }
});

test('dashboard hints still win and external sites stay external', () => {
  assert.deepEqual(route('/listings/', false, 'ad:15'), { screen: 'Ad', params: { id: 15 } });
  assert.deepEqual(route('', false, 'category:31'), { screen: 'Results', params: { cat: 31 } });
  for (const url of ['https://example.org/account/?sa=signup', 'mailto:support@sajiloway.com', 'tel:123']) {
    assert.deepEqual(route(url), { out: url });
  }
  assert.equal(route('javascript:invalid'), null);
});
