// Opens the finished preview like an iPhone, against the LIVE website, and saves what it sees
// (screenshots, how long things took, any errors) into dist/check/ – so every update is checked before use.
import { chromium } from 'playwright';
import fs from 'fs';

const out = 'dist/check';
fs.mkdirSync(out, { recursive: true });
const log = [];
const t0 = Date.now();
const note = (m) => log.push(`${((Date.now() - t0) / 1000).toFixed(1)}s  ${m}`);

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
});
const page = await ctx.newPage();
page.on('pageerror', (e) => note('PAGE ERROR: ' + String(e).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && note('console error: ' + m.text().slice(0, 300)));
page.on('requestfailed', (r) => note('FAILED: ' + r.url().slice(0, 120) + ' ' + (r.failure() && r.failure().errorText)));
page.on('response', (r) => {
  if (r.url().includes('/wp-json/')) note(`${r.status()} ${r.url().replace(/^https:\/\/[^/]+\/wp-json\/umc\/v1/, '').slice(0, 90)}`);
});
await page.addInitScript(() => {
  try {
    if (location.hostname === 'localhost') localStorage.setItem('sw_site', 'https://sajiloway.com'); // the live website (app page only)
  } catch (e) {}
});

const shot = async (name, wait) => {
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}/${name}.png` });
  note('screenshot ' + name);
};

try {
  await page.goto('http://localhost:8000/sajiloway-app/');
  await shot('1-welcome', 6000);
  await page.evaluate(() => localStorage.setItem('sw_onboarded', 'true'));
  await page.reload();
  note('home opened');
  await shot('2-home-3s', 3000);
  await shot('3-home-10s', 7000);
  const tabs = page.getByRole('tab');
  await tabs.nth(1).click();
  await shot('4-listings', 6000);
  await page.mouse.click(110, 560);
  await shot('5-tap', 5000);
} catch (e) {
  note('CHECK STOPPED: ' + String(e).slice(0, 300));
}
// Exercise each public screen without sending any enquiries to the live site.
try {
  const check = (ok, why) => { if (!ok) throw new Error(why); };
  page.setDefaultTimeout(7500);
  await page.reload();
  await page.getByRole('tab', { name: 'Settings' }).click();
  let requests = 0;
  await page.route('**/*', route => route.request().method() === 'POST' ? route.abort() : route.continue());
  await page.route(/\/wp-json\/umc\/v1\/(enquiries|advertise-enquiry)(\?|$)/, async route => {
    requests++;
    await route.fulfill({ json: { ok: true, msg: 'Test only' } });
  });
  await page.route(/\/wp-json\/umc\/v1\/token(\?|$)/, route => route.fulfill({ json: { token: 'test-only' } }));
  for (const [key, label] of Object.entries({privacy:'Privacy policy', terms:'Terms of service', contact:'Contact us', help:'FAQ', advertise:'Advertise'})) {
    await page.getByText(label, { exact: true }).first().click();
    const root = page.locator('.sw-info').last();
    await root.locator('h1').first().waitFor();
    await page.evaluate(() => document.fonts.load('700 16px SWInfo'));
    await shot('info-' + key, 400);
    for (const lang of ['en','ne']) {
      const switcher = page.getByRole('button', { name: lang === 'en' ? 'नेपाली' : 'English', exact: true }).last();
      await page.locator('.sw-info[lang=' + lang + '] h1').first().waitFor();
      const overflow = await root.evaluate(el => el.scrollWidth - el.clientWidth);
      note(key + ' ' + lang + ' overflow=' + overflow + ' heading=' + await root.locator('h1').first().innerText());
      check(await switcher.isVisible(), 'missing language control');
      await switcher.click();
    }
    await page.locator('.sw-info[lang=en] h1').first().waitFor();
    if (key === 'privacy' || key === 'terms') {
      await root.locator('.ip-toc a').first().click();
      await page.waitForTimeout(650);
      check(await root.locator('.ip-s').first().evaluate(el => el.getBoundingClientRect().top < 200), 'section jump');
    } else if (key === 'help') {
      const field = root.locator('#hp-q');
      await field.fill('not-a-question-9999');
      await root.locator('.hp-none').waitFor();
      await field.fill('');
      await root.locator('summary').first().click();
      await root.locator('details[open]').first().waitFor();
    } else if (key === 'contact') {
      await root.locator('[data-topic]').first().click();
      check(await root.locator('select').first().inputValue(), 'empty topic');
      await root.locator('[name=name]').fill('Testing');
      await root.locator('[name=email]').fill('test@example.invalid');
      await root.locator('textarea').fill('Test form response');
      await root.locator('.ip-send').click();
      await root.locator('.ip-ok').waitFor();
    } else {
      await root.locator('[data-pv]').first().click();
      await root.locator('.pg svg').first().waitFor();
      await root.locator('[data-ask-from-pv]').click();
      await root.locator('[name=name]').fill('Testing');
      await root.locator('[name=email]').fill('test@example.invalid');
      await root.locator('.send').click();
      await root.locator('.ok').waitFor();
      await root.locator('[data-close]').click();
    }
    await page.getByRole('button', { name: 'Back', exact: true }).last().click();
    await page.locator('.sw-info').waitFor({ state: 'detached' });
    note(key + ' interactions passed');
  }
  check(requests === 2, 'unexpected mock submission count');
} catch (e) {
  note('INFO CHECK STOPPED: ' + String(e).slice(0, 450));
  await shot('info-error', 100);
}

await browser.close();
fs.writeFileSync(`${out}/report.txt`, log.join('\n') + '\n');
console.log(log.join('\n'));
