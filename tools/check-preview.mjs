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
// Which picture the first ads use (helps spot the website's "no photo" picture).
let imgsNoted = false;
page.on('response', async (r) => {
  if (imgsNoted || !/\/listings\?per_page=14/.test(r.url())) return;
  imgsNoted = true;
  try {
    const d = await r.json();
    (d.items || []).slice(0, 6).forEach((it) => note(`IMG ${it.id} img=${String(it.img || '').slice(0, 140)} ims=${(it.ims || []).length}`));
  } catch (e) {
    note('IMG could not read');
  }
});
await page.addInitScript(() => {
  localStorage.setItem('sw_site', 'https://sajiloway.com'); // the live website
  if (!sessionStorage.getItem('first')) { sessionStorage.setItem('first', '1'); }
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
await browser.close();
fs.writeFileSync(`${out}/report.txt`, log.join('\n') + '\n');
console.log(log.join('\n'));
