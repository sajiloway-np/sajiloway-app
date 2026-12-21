// Opens the finished preview like an iPhone, against the LIVE website, and saves what it sees
// (screenshots, how long things took, any errors) into dist/check/ – so every update is checked before use.
import { chromium } from 'playwright';
import fs from 'fs';
import { Buffer } from 'node:buffer';

const out = 'dist/check';
fs.mkdirSync(out, { recursive: true });
const log = [];
let failures = 0;
const t0 = Date.now();
const note = (m) => log.push(`${((Date.now() - t0) / 1000).toFixed(1)}s  ${m}`);

// Run all journeys for a useful report, then block deployment on failures.
const failed = message => { failures++; note(message); };
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
});
const page = await ctx.newPage();
// Live campaigns can cover the page on either tab. Wait for the real
// close control or auto-dismissal without clicking the ad or skipping its timer.
const liveAd = page.getByText(/^(Advertisement|विज्ञापन)$/).last();
const dismissCampaign = async () => {
  if (!await liveAd.isVisible()) return;
  const close = liveAd.locator('..').getByRole('button', { name: /^(Close|बन्द गर्नुहोस्)$/ });
  await Promise.race([
    close.waitFor({ state: 'visible', timeout: 35000 }),
    liveAd.waitFor({ state: 'hidden', timeout: 35000 }),
  ]);
  if (await close.isVisible()) await close.click({ timeout: 3000 });
  await liveAd.waitFor({ state: 'hidden', timeout: 3000 });
  note('Live roadblock dismissed');
};
page.on('pageerror', (e) => failed('PAGE ERROR: ' + String(e).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && note('console error: ' + m.text().slice(0, 300)));
page.on('requestfailed', (r) => note('FAILED: ' + r.url().slice(0, 120) + ' ' + (r.failure() && r.failure().errorText)));
page.on('response', (r) => {
  if (r.url().includes('/wp-json/')) note(`${r.status()} ${r.url().replace(/^https:\/\/[^/]+\/wp-json\/umc\/v1/, '').slice(0, 90)}`);
});
await page.addInitScript(() => {
  try {
    if (location.hostname === 'localhost') localStorage.setItem('sw_site', 'https://sajiloway.com'); // the live website (app page only)
  } catch {}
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
  await dismissCampaign();
  const live = page.getByText('Live listings',{exact:true}).first();
  if(await live.count()){
    await live.evaluate(el=>el.scrollIntoView({block:'start'}));
    await shot('live-cards',850);
  }
  const tabs = page.getByRole('tab');
  await tabs.nth(1).click();
  await shot('4-listings', 6000);
  await dismissCampaign();
  const counter=page.getByText(/^Showing 1/).first();
  if(await counter.count()){
    for(let i=0;i<3;i++){
      const before=await counter.innerText();
      note('LIST COUNT '+before);
      if(/–(\d+) of \1 ads/.test(before)) break;
      await counter.evaluate(el=>{
        for(let a=el;a;a=a.parentElement) if(a.scrollHeight>a.clientHeight+30 && /auto|scroll/.test(getComputedStyle(a).overflowY)){a.scrollTop=a.scrollHeight;break;}
      });
      await page.waitForTimeout(2700);
      const load=page.getByText('Load more ads',{exact:true});
      if(await load.count() && await counter.innerText()===before) { await load.click({timeout:1500}); await page.waitForTimeout(2500); }
    }
  }
  const cards=page.getByTestId('listing-row').locator(':scope > [role=button]');
  const last=cards.last();
  await last.evaluate(el=>el.scrollIntoView({block:'center'}));
  await page.waitForTimeout(400);
  await dismissCampaign();
  await shot('last-listing',100);
  const visible = await last.evaluate(el=>{
    const b=el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
  });
  note('LIST RENDERED '+await cards.count()+' last visible '+visible);
  if (!visible) throw Error('Last ad obscured by another element');
  await last.click({timeout:3000});
  await shot('5-tap', 5000);
} catch (e) {
  failed('CHECK STOPPED: ' + String(e).slice(0, 300));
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
      check(overflow <= 1, key + ' content overflow in ' + lang);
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
      await root.locator('[data-pv]').last().click();
      const overlay = page.locator('.sw-overlay');
      await overlay.locator('.pg svg').first().waitFor();
      await page.waitForTimeout(450);
      const previewBox = await overlay.locator('.box').boundingBox();
      note('PREVIEW center '+(previewBox.y+previewBox.height/2)+' animations '+await overlay.locator('.pg').evaluate(el=>el.getAnimations().length));
      await shot('advertise-preview',150);
      await overlay.locator('[data-ask-from-pv]').click();
      const askBox = await overlay.locator('.box').boundingBox();
      note('ENQUIRY center '+(askBox.y+askBox.height/2));
      await overlay.locator('[name=name]').fill('Testing');
      await overlay.locator('[name=email]').fill('test@example.invalid');
      await overlay.locator('.send').click();
      await overlay.locator('.ok').waitFor();
      await overlay.locator('[data-close]').click();
    }
    await page.getByRole('button', { name: 'Back', exact: true }).last().click();
    await page.locator('.sw-info').waitFor({ state: 'detached' });
    note(key + ' interactions passed');
  }
  check(requests === 2, 'unexpected mock submission count');
} catch (e) {
  failed('INFO CHECK STOPPED: ' + String(e).slice(0, 450));
  await shot('info-error', 100);
}

// Local-only signed-in checks. All API calls here use fixtures, never a real member.
const sandbox = await browser.newContext({ viewport:{ width:390,height:844 }, isMobile:true, hasTouch:true });
const member = await sandbox.newPage();
member.setDefaultTimeout(4500);
member.on('pageerror', e => failed('MEMBER ERROR ' + String(e).slice(0,200)));
const fixture = { me: { id: 42, name: 'Preview member', email: 'member@example.invalid', loc:20,phone:'9800000000', initials:'PM' }, counts:{}, recent:[], chats:[] };
let submitted, uploaded = false, fullMember=false, favouriteIds=[];
member.on('console',m=>{if(fullMember && ['warning','error'].includes(m.type()))note('FRAME '+m.text().slice(0,180));});
const helpTopics=[['ad','My ad / approval'],['account','My account'],['other','Something else']];
const ownerAd={id:501,t:'Live test',status:'publish',sl:'Live',cmAll:2,c:'Other Deals',l:'Bhaktapur',d:'Today',
  p:'Rs 5,200',seller:'Preview member',views:17,date:new Date().toISOString().slice(0,10),
  img:'http://localhost:8000/sajiloway-app/check/1-welcome.png'};
const mockApi = async r => {
  const req = r.request(), url = new URL(req.url());
  if (url.hostname==='localhost' && url.pathname.endsWith('/check/1-welcome.png') && fs.existsSync(out+'/1-welcome.png'))
    return r.fulfill({path:out+'/1-welcome.png',contentType:'image/png'});
  if (!url.pathname.startsWith('/wp-json/umc/v1/')) return url.hostname === 'localhost' && req.method() === 'GET' ? r.continue() : r.abort();
  const path = url.pathname.split('/v1/')[1];
  const rows = {
    'items/77': {id:77,title:'Photo test',photos:['http://localhost:8000/sajiloway-app/check/1-welcome.png','http://localhost:8000/sajiloway-app/check/1-welcome.png'],price:{value:'2100'}, seller:{name:'Preview seller',verified:true}},
    'me/ads':{rows:[ownerAd,{id:502,t:'Expired test',status:'umc_expired',sl:'Expired',sold:true},{id:503,t:'Sold test',status:'publish',so:'Sold',sold:true}]},
    'me/ads/502':{fields:{category:33},title:'Original title',content:'Original description'},
    me: fixture, categories:[{ id: 33, name: 'Test category', parent:0 }], locations:[{id:20,parent:0,name:"Kathmandu"}],
    'me/attrs': {a:[], t:[]}, 'me/saved': {ids:[]}, 'app/config': {}, listings:{ items:[], total:0 },
    banners: { placements:{home_slides:{ interval: 60, items:[
      { title:'Test slide one', app:'ad:77', link:'/ad/sample/', style:'yellow' },
      { title:'Test slide two', link:'/advertise/', style:'dark' }
    ]}}}
  };
  if (path==='me/ads' && req.method()==='GET' && url.searchParams.has('status')) {
    const status=url.searchParams.get('status');
    if(status) rows[path].rows=rows[path].rows.filter(row=>row.status===status);
  }
  if (path==='me/app-options' && fullMember) rows[path]={
    type:'account',me:fixture.me,urls:{},opts:{types:[['sale','For sale']],cond:[],units:[],ptypes:[['fixed','Fixed']]},cats:[{id:33,n:'Test category',c:[]}],
    locs:[],hints:{},photos:20,feature:[{key:'week',title:'One week',daysText:'7 days',priceText:'Rs 200'}],helpTopics,i18n:{overview:'Overview',myAds:'My ads',saved:'Saved',profile:'Profile',postAd:'Post an ad',pickCat:'Pick a category',step1:'Category',step2:'Details',step3:'Price',step4:'Photos',step5:'Review',error:'Error'}
  };
  if (path==='me/saved') {
    const body=req.method()==='POST'?req.postDataJSON():{};
    favouriteIds=[...new Set([...favouriteIds,...(body.ids||[])])].filter(id=>!body.remove?.includes(id));
    rows[path]={ids:favouriteIds,cards:favouriteIds.map(id=>({id,t:'Saved fixture '+id,p:'Rs 100',cn:'Demo'}))};
  }
  if (path === 'me/upload') uploaded = req.headers()['content-type']?.includes('multipart/form-data');
  if (path === 'me/ads' && req.method() === 'POST') { submitted = req.postDataJSON(); rows[path]={id:55,msg:'Mock success'}; }
  return r.fulfill({ json: rows[path] || {id:55,msg:'Mock success',rows:[]} });
};
await member.route('**/*', mockApi);
await member.addInitScript(data => {
  if(window.top!==window) return;
  localStorage.setItem('sw_onboarded','true');
  localStorage.setItem('sws_token','mock-only');
  if(location.search==='?cold-account') localStorage.removeItem('sw_me');
  else localStorage.setItem('sw_me',JSON.stringify(data));
  localStorage.setItem('sw_lang','"en"');
}, fixture);
async function drag(client,x,y,dx,dy,held,release='touchEnd') {
  const touch = (type,i) => client.send('Input.dispatchTouchEvent',{type,touchPoints:i===null?[]:[{x:x+i*dx/10,y:y+i*dy/10}]});
  await touch('touchStart',0);
  for(let i=1;i<=10;i++){await touch('touchMove',i); await member.waitForTimeout(23);}
  try { await held?.(); } finally { await touch(release,null); }
}
const swipeBack = client => drag(client,135,365,200,5);
const tab = name => member.getByRole('tab',{name,exact:true}).click();
const btn = name => member.getByRole('button',{name,exact:true}).last();
const capture = async name => { await member.waitForTimeout(350); await member.screenshot({ path: out + '/' + name + '.png', timeout: 12000 }); };
try {
  await member.goto('http://localhost:8000/sajiloway-app/');
  await member.getByText('Test slide one').waitFor();
  await capture('member-home');
  const client = await sandbox.newCDPSession(member);
  const sponsor = member.getByTestId('business-home_slides');
  const liveHeading = member.getByText('Live listings',{exact:true}).first();
  if ((await sponsor.boundingBox()).y <= (await liveHeading.boundingBox()).y)
    throw Error('Home slides must follow Live listings');
  await sponsor.evaluate(el => el.scrollIntoView({block:'center'}));
  await member.waitForTimeout(260);
  const box = await member.getByText('Test slide one').boundingBox();
  const swipe = (type,x) => client.send('Input.dispatchTouchEvent',{type,touchPoints:x ? [{x,y:box.y+6}] : []});
  await swipe('touchStart',320);
  for (let x=290;x>=40;x-=25) { await swipe('touchMove',x); await member.waitForTimeout(18); }
  await swipe('touchEnd');
  await member.waitForTimeout(500);
  await capture('member-swipe');
  const slid = (await btn('2 / 2').boundingBox()).width > (await btn('1 / 2').boundingBox()).width;
  note('MANUAL SWIPE ' + slid);
  if (!slid) throw Error('Banner swipe did not select slide two');
  await member.getByText('Test slide two').click();
  await member.locator('.sadv').first().waitFor();
  note('BANNER ROUTE passed');
  await member.waitForTimeout(350);
  await swipeBack(client);
  await member.locator('.sadv').waitFor({state:'detached'});
  note('MID SCREEN SWIPE passed');
} catch(e) { failed('BANNER CHECK '+String(e).slice(0,250)); }
try {
  await member.reload();
  await tab('Settings');
  const strong = member.getByText('Strong', {exact:true});
  await strong.click();
  await member.waitForFunction(() => localStorage.getItem('sw_hapticLevel') === JSON.stringify('strong'));
  await member.getByText('Haptics',{exact:true}).click();
  await strong.waitFor({state:'hidden'});
  await member.waitForFunction(() => localStorage.getItem('sw_haptics') === 'false');
  note('HAPTIC SENSITIVITY passed');
  await member.getByText('Dark',{exact:true}).click();
  await capture('member-dark');
  note('LOGO dark '+await member.getByTestId('settings-logo').evaluate(el=>getComputedStyle(el).backgroundColor));
  note('MENU HAPTICS '+await member.evaluate(()=>localStorage.getItem('sw_haptics')));
  await member.getByText('Light',{exact:true}).click();
  await member.getByText('Profile',{exact:true}).click();
  await btn('Save profile').waitFor();
  await btn('Back').click();
  await tab('Post');
  await capture('member-post');
  await btn('Next').click();
  await member.getByText('Choose a category.',{exact:true}).waitFor();
  await btn('Category').click();
  const picker = member.getByPlaceholder(/Search categories/i).locator('xpath=ancestor::div[.//div[text()="Test category"]][1]');
  await picker.getByText('Test category',{exact:true}).click();
  const nextStep=async()=>{
    const button=btn('Next');
    await button.evaluate(el=>el.scrollIntoView({block:'center'}));
    await button.click();
  };
  await nextStep();
  const progress=member.getByTestId('posting-steps');
  const actions=member.getByTestId('posting-actions');
  const form=member.getByTestId('posting-scroll');
  await actions.getByRole('button',{name:'Previous'}).waitFor();
  const position=async()=>[(await progress.boundingBox()).y,(await actions.boundingBox()).y];
  const start=await position();
  const offset=await form.evaluate(el=>{el.scrollTop=96; return el.scrollTop;});
  await capture('posting-scroll');
  const end=await position();
  const glass=el=>{
    for(let n=el;n;n=n.parentElement){
      const css=getComputedStyle(n);
      if(css.backdropFilter && css.backdropFilter!=='none') return css.backdropFilter;
    }
    return 'none';
  };
  note('POST GLASS '+[await progress.evaluate(glass),await btn('Previous').evaluate(glass),await btn('Next').evaluate(glass)].join(' / '));
  const gapClear=await actions.evaluate(el=>{
    const b=el.getBoundingClientRect();
    return !el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2));
  });
  note('POST FIXED '+JSON.stringify({start,end,offset,gapClear}));
  if(!offset || !gapClear || start.some((v,i)=>Math.abs(v-end[i])>1)) throw Error('Posting controls moved or blocked scrolling');
  await nextStep();
  await member.getByText(/Enter at least 4 characters/).waitFor();
  await capture('required-title');
  note('REQUIRED fields passed');
  await member.getByLabel('Ad title',{exact:true}).fill('Preview test');
  await member.getByLabel('Description',{exact:true}).fill('Preview test description');
  const center = locator => locator.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  await nextStep();
  const free = member.getByText('Free',{exact:true}).last();
  await center(free);
  await free.click();
  await nextStep();
  await center(btn('Add photos'));
  const [choose] = await Promise.all([member.waitForEvent('filechooser'), btn('Add photos').click()]);
  await choose.setFiles({ name:'sample.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64') });
  await member.getByLabel('Remove photo').waitFor();
  await nextStep();
  await capture('member-review');
  await center(btn('Submit for review'));
  await btn('Submit for review').click();
  await member.getByText('Mock success').waitFor();
  if (!uploaded || submitted?.status !== 'pending' || submitted?.images?.[0] !== 55 || submitted?.fields?.category !== 33) throw Error('Wrong submission');
  note('MEMBER PROFILE AND MOCK AD passed');
} catch(e) { failed('MEMBER CHECK '+String(e).slice(0,310)); await capture('member-error'); }
try {
  await member.reload();
  await tab('Settings');
  await member.getByText('Haptics', {exact:true}).waitFor();
  await member.getByText('Version', {exact:false}).last().scrollIntoViewIfNeeded();
  await capture('member-brand');
  note('LOGO light '+await member.getByTestId('settings-logo').evaluate(el=>getComputedStyle(el).backgroundColor));
  await tab('Home');
  await member.getByText('Test slide one').waitFor();
  await member.getByText('Test slide one').click();
  // Test the newly opened sheet before the zoom controls scroll into view.
  const cdp = await sandbox.newCDPSession(member);
  const adTitle=member.getByText('Photo test',{exact:true});
  await adTitle.waitFor();
  await member.waitForTimeout(450);
  const photo=await member.getByLabel('Photo 1 of 2',{exact:true}).boundingBox();
  const photoY=photo.y+photo.height/2;
  await drag(cdp,photo.x+photo.width*0.8,photoY,-photo.width*0.65,18);
  await member.getByText('2 / 2',{exact:true}).last().waitFor();
  await member.waitForTimeout(350);
  await drag(cdp,photo.x+photo.width/2,photoY,4,135);
  await adTitle.waitFor({state:'detached'});
  note('AD horizontal photo swipe and downward dismissal passed');
  await member.getByText('Test slide one').click();
  await btn('View full screen').click();
  await btn('Zoom in').click();
  const scale = () => member.getByTestId('photo-zoom').evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a);
  await member.waitForTimeout(120);
  note('ZOOM in '+await scale());
  await btn('Zoom out').click();
  await member.waitForTimeout(120);
  const pinch = (type,dx) => cdp.send('Input.dispatchTouchEvent',{type, touchPoints:dx?[{x:195-dx,y:355,id:1},{x:195+dx,y:355,id:2}]:[]});
  await pinch('touchStart',35);
  for (let dx=40;dx<116;dx+=10) { await pinch('touchMove',dx); await member.waitForTimeout(32); }
  await pinch('touchEnd');
  await capture('member-zoom');
  note('PINCH '+await scale());
  const transition = async (action, expected, direction) => {
    await member.getByTestId('photo-slide').evaluate(el => {
      window.photoOffsets=[];
      function observe(){
        if (!el.isConnected || !el.dataset.testid) return;
        window.photoOffsets.push(new DOMMatrix(getComputedStyle(el).transform).e);
        requestAnimationFrame(observe);
      }
      observe();
    });
    await action();
    await btn(expected).waitFor();
    const moved=await member.evaluate(dir=>window.photoOffsets.some(v=>v*dir>5 && v*dir<innerWidth-2),direction);
    note('PHOTO slide '+expected+' intermediate='+moved);
  };
  await transition(()=>btn('Next photo').click(),'Previous photo',-1);
  await transition(()=>btn('Previous photo').click(),'Next photo',1);
  await transition(()=>drag(cdp,290,370,-190,0),'Previous photo',-1);
  await transition(()=>drag(cdp,95,370,190,0),'Next photo',1);
  await drag(cdp,180,240,0,225);
  await btn('Zoom in').waitFor({state:'hidden'});
  await adTitle.waitFor();
  note('PHOTO dismissal passed');
} catch(e) { failed('ZOOM CHECK ' + String(e).slice(0,260)); await capture('zoom-error'); }

try {
  fullMember=true;
  await member.reload();
  await tab('Post');
  await member.getByTestId('posting-steps').waitFor();
  await capture('member-wizard');
  note('NATIVE steps '+await member.getByTestId('posting-steps').getByRole('button').count());
  await tab('Settings');
  await member.getByTestId('account-card').click();
  await member.getByTestId('native-account').waitFor();
  await capture('native-account');
  if(await member.locator('iframe').count()) throw Error('Web account embedded');
  note('NATIVE ACCOUNT overview passed');
  await btn('Back').click();
  await member.waitForTimeout(300);
  favouriteIds=[77];
  await tab('Saved');
  await member.getByText('Saved fixture 77').first().waitFor();
  favouriteIds=[78];
  await member.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await member.getByText('Saved fixture 78').first().waitFor();
  note('SAVED external replacement passed');
} catch(e){ failed('ACCOUNT CHECK '+String(e).slice(0,300)); await capture('account-error'); }
try {
  await page.reload();
  await page.getByRole('tab',{name:'Settings'}).click();
  const login=page.getByRole('button',{name:'Log in',exact:true}).first();
  const create=page.getByRole('button',{name:'Create account',exact:true}).first();
  await login.waitFor();
  note('AUTH widths '+(await login.boundingBox()).width+' '+(await create.boundingBox()).width);
  const authPosition=async(id,mode)=>{
    const screen=page.getByTestId(id);
    const area=await screen.boundingBox();
    const form=await screen.getByTestId('auth-content').boundingBox();
    const dy=form.y+form.height/2-area.y-area.height/2;
    const dx=form.x+form.width/2-area.x-area.width/2;
    note('AUTH center '+id+' '+mode+' '+JSON.stringify({dx,dy,height:form.height,screen:area.height}));
    if(Math.abs(dx)>2 || (area.height-form.height>=190 && Math.abs(dy)>2)) throw Error('Auth form off center');
  };
  for(const mode of [login,create]){
    await mode.click();
    await page.getByTestId('settings-login').waitFor();
    await shot(mode===login?'settings-login':'settings-create',350);
    await authPosition('settings-login',mode===login?'login':'create');
    await page.reload();
    await page.getByRole('tab',{name:'Settings'}).click();
  }
  note('AUTH popups passed');
  for(const name of ['Log in','Create account']) {
    await page.reload();
    await page.getByRole('tab',{name:'Post',exact:true}).click();
    await page.getByRole('button',{name,exact:true}).last().click();
    await page.getByTestId('login-page').waitFor();
    await shot(name==='Log in'?'page-login':'page-create',350);
    await authPosition('login-page',name);
    note('AUTH full page '+name+' passed');
  }
  await page.setViewportSize({width:320,height:568});
  await page.waitForTimeout(250);
  const formBody=page.getByTestId('login-page').getByTestId('auth-content');
  const short=await formBody.evaluate(el=>{
    const before=el.getBoundingClientRect().top;
    el.scrollIntoView({block:'end'});
    return [before,el.getBoundingClientRect().bottom,innerHeight];
  });
  note('AUTH short viewport '+JSON.stringify(short));
  await shot('short-create',200);
  await page.setViewportSize({width:430,height:932});
  await page.waitForTimeout(300);
  await authPosition('login-page','resized');
} catch(e) {failed('AUTH CHECK '+String(e).slice(0,240));}
try {
  await member.reload();
  await tab('Settings');
  await member.getByText('Profile',{exact:true}).click();
  await btn('Change password').click();
  await capture('password-form');
  await btn('Save password').click();
  await member.getByText('Enter your current password.').waitFor();
  await swipeBack(await sandbox.newCDPSession(member));
  await btn('Save password').waitFor({state:'hidden'});
  await member.getByTestId('swipe-page').nth(1).waitFor({state:'detached'});
  await btn('Save profile').waitFor();
  if(await member.getByTestId('swipe-page').count()!==1) throw Error('Password swipe popped more than one page');
  await btn('Back').click();
  await member.waitForTimeout(320);
  await member.getByText('My ads',{exact:true}).last().click();
  await btn('Mark as sold').waitFor();
  await btn('Take offline').waitFor();
  await capture('owner-ads');
  await btn('Edit and repost').click();
  await member.getByTestId('posting-steps').last().waitFor();
  await member.waitForTimeout(300);
  await btn('Next').click();
  await member.waitForFunction(()=>[...document.querySelectorAll('input')].some(el=>el.value==='Original title'));
  note('PASSWORD validation, swipe and MY ADS passed');
} catch(e) {failed('OWNER CHECK '+String(e).slice(0,260));await capture('owner-error');}
// Exercise scrollable pages after they have actually slid in. A successful
// swipe removes the pushed screen, leaving the existing Settings tab selected.
const topPage = p=>p.getByTestId('swipe-page').last();
async function opened(p) {
  await topPage(p).waitFor();
  await p.waitForTimeout(210);
}
async function backToTab(p, name) {
  await topPage(p).waitFor({state:'detached',timeout:1600});
  const destination = name==='Settings' ? p.getByTestId('settings-logo') : p.getByRole('button',{name:'Log in',exact:true}).last();
  await destination.waitFor({state:'visible',timeout:1500});
}
try {
  await member.reload();
  await tab('Settings');
  const touch=await sandbox.newCDPSession(member);
  for(const [i,label] of ['Privacy policy','Terms of service','About us','Contact us','FAQ','Advertise'].entries()){
    const item=member.getByText(label,{exact:true}).first();
    await item.evaluate(el=>el.scrollIntoView({block:'center'}));
    await item.click();
    await opened(member);
    if(i===0){
      const heading=topPage(member).locator('h1').first();
      const startY=(await heading.boundingBox()).y;
      await drag(touch,155,515,14,-150);
      await member.waitForTimeout(220);
      if ((await heading.boundingBox()).y>=startY-25) throw Error('Vertical page scroll blocked');
      await drag(touch,18,300,17,1);
      await member.waitForTimeout(200);
      const rect=await topPage(member).boundingBox();
      if (!rect || Math.abs(rect.x)>2) throw Error('Small drag failed to settle');
      note('SWIPE scroll and short drag passed');
    }
    await drag(touch,i%2?12:104,318,180,12);
    await backToTab(member,'Settings');
    note('SWIPE touch '+label+' passed');
  }
} catch(e){failed('SWIPE touch CHECK '+String(e).slice(0,260));await capture('touch-swipe-error');}
// Gate a mock read until the placeholder is visible, independent of network timing.
async function checkLoading(path, start, skeleton, ready, snapshot) {
  let resume;
  const release=new Promise(resolve=>{resume=resolve;});
  const match=url=>url.pathname==='/wp-json/umc/v1/'+path;
  const pause=async route=>{
    if(route.request().method()==='GET') await release;
    return mockApi(route);
  };
  await member.route(match,pause);
  try {
    await Promise.all([
      member.waitForRequest(req=>req.method()==='GET' && match(new URL(req.url())),{timeout:3000}),
      start()
    ]);
    await skeleton.waitFor({state:'visible',timeout:2200});
    if(snapshot) await capture(snapshot);
  } finally {
    resume();
    await member.unroute(match,pause);
  }
  await ready.waitFor();
  await skeleton.waitFor({state:'hidden'});
}
try {
  await member.reload();
  await tab('Settings');
  const skeleton=topPage(member).getByTestId('account-skeleton').first();
  const liveAd=topPage(member).getByText('Live test',{exact:true});
  await checkLoading('me/ads',()=>member.getByText('My ads',{exact:true}).last().click(),
    skeleton,liveAd,'my-ads-loading');
  note('MY ADS initial skeleton passed');
  const strip=member.getByTestId('ad-status-scroll');
  const chips=strip.getByRole('button');
  const ys=await chips.evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().y));
  if(ys.length!==7 || Math.max(...ys)-Math.min(...ys)>1) throw Error('Status buttons not in one row '+JSON.stringify(ys));
  const rect=await strip.boundingBox();
  const touch=await sandbox.newCDPSession(member);
  const slide=async dir=>{
    await drag(touch,rect.x+rect.width*(dir<0?0.84:0.16),rect.y+rect.height/2,dir*rect.width*0.68,1);
    await member.waitForTimeout(250);
    const card=await topPage(member).boundingBox({timeout:650});
    if(!card || Math.abs(card.x)>2) throw Error('Status swipe interfered with page navigation');
    return strip.evaluate(el=>el.scrollLeft);
  };
  const left=await slide(-1);
  const right=await slide(1);
  if(left<30 || right>=left-20) throw Error('Status scroll did not move both ways '+JSON.stringify({left,right}));
  if(!await strip.evaluate(el=>getComputedStyle(el).scrollbarWidth==='none'||getComputedStyle(el,'::-webkit-scrollbar').display==='none'))
    throw Error('Status scrollbar still visible');
  note('MY ADS single row and horizontal scroll passed');
  await checkLoading('me/ads',()=>strip.getByText('Live',{exact:true}).click(),skeleton,liveAd);
  if(await topPage(member).getByText('Expired test',{exact:true}).count()) throw Error('Wrong filtered ad list');
  note('MY ADS filtered skeleton passed');
} catch(e) {failed('MY ADS CHECK '+String(e).slice(0,260));await capture('status-error');}

// A pull must cause a new read before the periodic account timer fires. Use
// visible text for the touch target, avoiding the inputs and horizontal chips.
const touchPull=await sandbox.newCDPSession(member);
// Measure the actual content. An indicator appearing over a static screen
// would otherwise satisfy the refresh checks.
async function checkTravel(anchor, originalY, min) {
  await anchor.evaluate(async (el,{originalY,min})=>{
    const start=performance.now();
    let dy;
    do {
      await new Promise(requestAnimationFrame);
      dy=el.getBoundingClientRect().top-originalY;
      if(min ? dy>=min : Math.abs(dy)<2) return;
    } while(performance.now()-start<1500);
    throw Error('Unexpected pull displacement '+dy+'px (expected '+(min?'at least '+min:'near zero')+')');
  },{originalY,min});
}
async function pullFor(anchor,path,method='GET',checkMotion=false) {
  await anchor.waitFor();
  await anchor.evaluate(el=>{
    for(let p=el;p;p=p.parentElement)
      if(/auto|scroll/.test(getComputedStyle(p).overflowY)) p.scrollTop=0;
  });
  await member.waitForTimeout(300);
  const b=await anchor.boundingBox();
  if(!b || b.y<60 || b.y>620) throw Error('Pull anchor outside visible content '+JSON.stringify(b));
  await Promise.all([
    member.waitForRequest(r=>r.method()===method && new URL(r.url()).pathname==='/wp-json/umc/v1/'+path,{timeout:2200}),
    drag(touchPull,b.x+b.width/2,b.y+b.height/2,2,155,
      checkMotion ? ()=>checkTravel(anchor,b.y,18) : undefined)
  ]);
  if(checkMotion) {
    await member.getByTestId('pull-refresh').waitFor({state:'detached'});
    await checkTravel(anchor,b.y,0);
  }
}
async function openOwner() {
  await member.reload();
  await tab('Settings');
  await member.getByText('My ads',{exact:true}).last().click();
  await opened(member);
  await member.getByTestId('owner-ad-501').waitFor();
}
const byId=id=>member.getByTestId(id);
try {
  await openOwner();
  const card=byId('owner-ad-501');
  const text=await card.innerText();
  if(![/ID\s*501/i,/Bhaktapur/,/Other Deals/,/17\s*views/i].every(re=>re.test(text)))
    throw Error('Incomplete owner metadata '+text.slice(0,160));
  const action=name=>card.getByRole('button',{name,exact:true});
  const [view,edit,feature]=await Promise.all(['View ad','Edit ad','Feature ad'].map(name=>action(name).boundingBox()));
  if(!view || !edit || !feature || Math.max(view.y,edit.y,feature.y)-Math.min(view.y,edit.y,feature.y)>2)
    throw Error('Owner quick actions are stacked');
  await action('Delete ad').waitFor();
  await byId('my-ads-support').waitFor();
  await byId('my-ads-post').click();
  await byId('posting-steps').last().waitFor();
  note('MY ADS compact actions, metadata and header post passed');
} catch(e) {failed('COMPACT CARD CHECK '+String(e).slice(0,300));await capture('compact-error');}
const ownerList=url=>url.pathname==='/wp-json/umc/v1/me/ads';
try {
  // Page two holds both an in-range and an older ad under a category absent
  // from page one. The general category catalogue contains only Test category.
  const daysAgo=n=>new Date(Date.now()-n*86400000).toISOString().slice(0,10);
  const sample=Array.from({length:20},(_,i)=>({...ownerAd,id:501+i,t:'Preview offer '+i,img:'',cmAll:0}));
  const bike={...ownerAd,id:521,t:'City bike',c:'Bicycles',date:daysAgo(2),cmAll:0};
  sample.push(bike,{...bike,id:522,t:'Older bike',date:daysAgo(60)});
  let ownerReads=0;
  await member.route(ownerList,r=>{
    if(r.request().method()!=='GET') return mockApi(r);
    ownerReads++;
    const p=new URL(r.request().url()).searchParams;
    const first=(Number(p.get('page')||1)-1)*20;
    const list=sample.filter(a=>a.t.toLowerCase().includes((p.get('q')||'').toLowerCase()));
    return r.fulfill({json:{rows:list.slice(first,first+20),total:list.length,pages:Math.ceil(list.length/20)}});
  });
  await openOwner();
  const search=byId('my-ads-search');
  await search.fill('City bike');
  await byId('my-ads-submit').click();
  await byId('owner-ad-521').waitFor();
  await search.fill('');
  await byId('my-ads-submit').click();
  await byId('owner-ad-501').waitFor();
  await byId('my-ads-filters').click();
  await btn('Bicycles').waitFor();
  if(await btn('Test category').isVisible()) throw Error('Unposted category in filter');
  await btn('Custom range').click();
  await member.getByLabel('From',{exact:true}).fill('2026-02-30');
  if(await byId('filter-apply').isEnabled()) throw Error('Invalid calendar date accepted');
  await member.getByLabel('From',{exact:true}).fill('2026-02-25');
  await member.getByLabel('To',{exact:true}).fill('2026-02-20');
  if(await byId('filter-apply').isEnabled()) throw Error('Reversed date range accepted');
  await btn('Last 7 days').click();
  await btn('Bicycles').click();
  await capture('my-ads-filter');
  await byId('filter-apply').click();
  await byId('filter-apply').waitFor({state:'hidden'});
  const onlyBike=async()=>{
    await byId('owner-ad-521').waitFor();
    if(await topPage(member).locator('[data-testid^="owner-ad-"]').count()!==1) throw Error('Date or category not applied');
  };
  await onlyBike();
  note('MY ADS inline search, posted categories across pages and date filter passed');
  const filteredCard=byId('owner-ad-521');
  const title=filteredCard.getByText('City bike',{exact:true});
  const readsBefore=ownerReads;
  for(const [distance,release] of [[38,'touchEnd'],[115,'touchCancel']]) {
    const b=await title.boundingBox();
    await drag(touchPull,b.x+b.width/2,b.y+b.height/2,1,distance,()=>checkTravel(title,b.y,5),release);
    await member.getByTestId('pull-refresh').waitFor({state:'detached'});
    await checkTravel(title,b.y,0);
    if(ownerReads!==readsBefore) throw Error('A short or cancelled drag refreshed ads');
  }
  note('PULL touch short and cancelled drags settle without refreshing passed');
  bike.t='Updated city bike';
  // The title changes during refresh, so track its card throughout the gesture.
  await pullFor(filteredCard,'me/ads','GET',true);
  note('PULL touch page follows and returns passed');
  await byId('owner-ad-521').getByText(bike.t,{exact:true}).waitFor();
  await onlyBike();
  await capture('my-ads-refreshed');
  await byId('my-ads-filters').click();
  await byId('filter-clear').click();
  await byId('owner-ad-501').waitFor();
  note('PULL My ads refreshed and retained filters passed');
} catch(e) {failed('OWNER FILTER CHECK '+String(e).slice(0,300));await capture('filter-error');}
finally {await member.unroute(ownerList);}
const helpPath=url=>url.pathname==='/wp-json/umc/v1/me/help';
let releaseSend;
const supportGate=new Promise(resolve=>{releaseSend=resolve;});
try {
  const requests=[];
  await member.route(helpPath,async r=>{
    if(r.request().method()==='POST') {
      requests.push(r.request().postDataJSON());
      await supportGate;
      return r.fulfill({json:{msg:'Support request received'}});
    }
    return r.fulfill({json:{rows:requests.map((a,i)=>({id:i+1,msg:'[My account] '+a.message,sl:'Sent',when:'Just now'}))}});
  });
  await openOwner();
  await byId('my-ads-support').click();
  await opened(member);
  const message=byId('support-message'),send=byId('support-send');
  await send.waitFor();
  await topPage(member).getByText('My account',{exact:true}).click();
  await message.fill('Short');
  if(await send.isEnabled()){
    await send.click();
    await topPage(member).getByText(/10 characters/i).first().waitFor();
  }
  if(requests.length) throw Error('Invalid support message submitted');
  const body='Can you help me check my account?';
  await message.fill(body);
  await pullFor(topPage(member).getByText('Ask for help',{exact:true}),'me/help');
  if(await message.inputValue()!==body) throw Error('Refreshing lost the support draft');
  await capture('support-compose');
  await Promise.all([
    member.waitForRequest(req=>req.method()==='POST' && helpPath(new URL(req.url()))),
    send.click()
  ]);
  await send.getByText('Send request',{exact:true}).waitFor();
  if(await send.isEnabled() || await send.getByTestId('skeleton').count())
    throw Error('Pending send became enabled or displayed a skeleton');
  // Simulate a second activation while the first request is paused.
  await send.dispatchEvent('click');
  await capture('support-sending');
  if(requests.length!==1) throw Error('Support request was submitted twice');
  note('BUTTON pending send label and duplicate prevention passed');
  releaseSend();
  await topPage(member).getByText('[My account] '+body,{exact:true}).waitFor();
  if(requests.length!==1 || requests[0].topic!=='account' || requests[0].message!==body || await message.inputValue())
    throw Error('Support request data, reset or submission count incorrect');
  await capture('support-result');
  note('SUPPORT topic, validation, mock send and history passed');
} catch(e) {failed('SUPPORT CHECK '+String(e).slice(0,300));await capture('support-error');}
finally {releaseSend();await member.unroute(helpPath);}
try {
  await member.reload();
  await pullFor(member.getByText('Live listings',{exact:true}).first(),'banners');
  note('PULL Home fresh banners passed');
  favouriteIds=[77];
  await tab('Saved');
  const savedCard=member.getByText('Saved fixture 77',{exact:true}).first();
  await savedCard.waitFor();
  favouriteIds=[78];
  await pullFor(savedCard,'me/saved','POST');
  await member.getByText('Saved fixture 78',{exact:true}).first().waitFor();
  if(await member.getByTestId('swipe-page').count()) throw Error('Refreshing opened a saved ad');
  note('PULL Saved replaced ads without opening a card passed');
} catch(e){failed('HOME SAVED PULL CHECK '+String(e).slice(0,300));await capture('home-saved-error');}
const listingsPath=url=>url.pathname==='/wp-json/umc/v1/listings';
try {
  let items=[];
  await member.route(listingsPath,r=>r.fulfill({json:{items,total:items.length,pages:1}}));
  await member.reload();
  await tab('All listings');
  await member.getByText('No ads found',{exact:true}).last().waitFor();
  items=[{id:599,t:'Listing added externally',p:'Rs 500'}];
  await pullFor(member.getByText('Page 1 of 1',{exact:true}).last(),'listings');
  await byId('listing-row').getByText(items[0].t,{exact:true}).waitFor();
  note('PULL All listings fresh data passed');
} catch(e) {failed('LISTINGS PULL CHECK '+String(e).slice(0,300));await capture('listings-pull-error');}
finally {await member.unroute(listingsPath);}
try {
  await checkLoading('me',async()=>{
    await member.goto('http://localhost:8000/sajiloway-app/?cold-account');
    await tab('Post');
  },member.getByTestId('account-skeleton').last(),member.getByTestId('posting-steps'),'cold-account-loading');
  note('ACCOUNT cold start skeleton passed');
} catch(e) {failed('COLD ACCOUNT CHECK '+String(e).slice(0,260));await capture('cold-account-error');}
// The Settings counters use all ads (including pending), saved IDs and unread
// messages. Change the mock website data while the same card stays on screen.
try {
  let counts={all:5,publish:2,pending:3,unread:4};
  let saved=[71,72,73];
  let badgeReads=0;
  await member.route(url=>/^\/wp-json\/umc\/v1\/me(?:\/(?:saved|badges))?$/.test(url.pathname),r=>{
    const path=new URL(r.request().url()).pathname;
    if(path.endsWith('/saved')) return r.fulfill({json:{ids:saved,cards:saved.map(id=>({id,t:'Saved '+id}))}});
    if(path.endsWith('/badges')) {
      badgeReads++;
      const {unread,...ads}=counts;
      return r.fulfill({json:{unread,ads,comments:0}});
    }
    return r.fulfill({json:{...fixture,counts}});
  });
  const expectCounts=(ads,saved,unread,timeout)=>member.waitForFunction(expected=>
    Object.entries(expected).every(([key,value])=>{
      const counter=document.querySelector('[data-testid="account-count-'+key+'"]');
      return counter?.getClientRects().length && counter.textContent.trim()===String(value);
    }),{ads,saved,unread},{timeout});
  await member.goto('http://localhost:8000/sajiloway-app/?settings-counts');
  await tab('Settings');
  await expectCounts(5,3,4,3500);
  note('SETTINGS all ads, saved and unread counters passed');
  const before=badgeReads;
  counts={all:7,publish:2,pending:5,unread:0};
  saved=[72];
  await expectCounts(7,1,0,8500);
  if(badgeReads<=before) throw Error('No badge refresh while Settings was open');
  note('SETTINGS live counters passed');
  await capture('settings-counts');
  counts={all:8,publish:3,pending:5,unread:1};
  saved=[72,74];
  await pullFor(member.getByTestId('account-card').getByText('Preview member',{exact:true}),'me');
  await expectCounts(8,2,1,2000);
  note('PULL Settings counters refreshed before next poll passed');
} catch(e) {failed('SETTINGS COUNTERS CHECK '+String(e).slice(0,260));await capture('settings-counts-error');}

// Diagonal card flicks, vertical Home scroll and reopening a sheet with changed data.
try {
  const items=[{id:76,t:'First bike'},{id:77,t:'Second bike'}];
  let reads=0;
  await member.route(listingsPath,r=>r.fulfill({json:{items,total:2}}));
  await member.route(url=>url.pathname==='/wp-json/umc/v1/items/77',r=>
    r.fulfill({json:{id:77,title:'Bike revision '+(++reads),price:reads===1?null:{value:'Rs 1200'},photos:[],seller:{name:'Test seller'}}}));
  await member.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('sw_d_')).forEach(k=>localStorage.removeItem(k)));
  await member.reload();
  const deck=byId('live-deck'), front=byId('live-front');
  await front.getByText('First bike',{exact:true}).waitFor();
  await deck.evaluate(el=>el.scrollIntoView({block:'center'}));
  const y=(await deck.boundingBox()).y;
  await drag(touchPull,320,y+200,-180,52);
  const second=front.getByRole('button',{name:'Second bike',exact:true});
  await second.waitFor();
  await capture('live-deck-swipe');
  if(Math.abs((await deck.boundingBox()).y-y)>2 || reads) throw Error('Swipe moved Home or opened an ad');
  await drag(touchPull,185,y+260,15,-140);
  await member.waitForTimeout(300);
  if((await deck.boundingBox()).y>y-60 || !await second.isVisible()) throw Error('Vertical drag did not scroll Home');
  for (let revision=1;revision<=2;revision++) {
    await second.tap();
    const title=member.getByText('Bike revision '+revision,{exact:true});
    await title.waitFor();
    // Let the opening transition settle before measuring the resting position.
    await member.waitForTimeout(400);
    const start=(await title.boundingBox()).y;
    if (revision===1) {
      await drag(touchPull,210,370,2,26);
      await checkTravel(title,start,0);
      await drag(touchPull,210,370,2,135,()=>checkTravel(title,start,60),'touchCancel');
      await checkTravel(title,start,0);
      await drag(touchPull,210,370,2,135,()=>checkTravel(title,start,60));
    } else {
      await drag(touchPull,210,420,3,-120);
      await member.waitForTimeout(400);
      if ((await title.boundingBox()).y>start-100) throw Error('Ad did not expand on swipe up');
      await btn('Close').tap();
    }
    await title.waitFor({state:'detached'});
    if(reads!==revision || await byId('pull-refresh').count()) throw Error('Pull refreshed the ad sheet');
  }
  note('AD short pull, cancellation, swipe down to close and swipe up to expand passed');
  note('LIVE DECK horizontal swipe, vertical scroll and fresh ad opens without pull passed');
} catch(e) {failed('LIVE DECK CHECK '+String(e).slice(0,260));await capture('live-deck-error');}
await sandbox.close();

// A dedicated anonymous session enters the real sign-in form. All API requests
// here are mocked locally, including the mock session and device registration.
const mobilePreview={viewport:{width:390,height:844},isMobile:true,hasTouch:true};
const welcome=await browser.newPage({...mobilePreview,colorScheme:'dark'});
welcome.on('pageerror',e=>failed('WELCOME ERROR '+String(e).slice(0,150)));
welcome.setDefaultTimeout(4000);
try {
  await welcome.route('**/*',mockApi);
  await welcome.addInitScript(()=>localStorage.setItem('sw_lang','"en"'));
  await welcome.goto('http://localhost:8000/sajiloway-app/');
  const button=name=>welcome.getByRole('button',{name,exact:true});
  const toggle=welcome.getByTestId('welcome-theme');
  const thumb=welcome.getByTestId('welcome-theme-thumb');
  const skip=welcome.getByTestId('welcome-skip');
  const goHome=welcome.getByTestId('go-home');
  const checkHomeButton=async mode=>{
    const color=await goHome.getByText('Go to homepage',{exact:true}).evaluate(el=>getComputedStyle(el).color);
    const bg=await goHome.evaluate(el=>getComputedStyle(el).backgroundColor);
    if(color!=='rgb(0, 0, 0)' || bg!=='rgb(255, 221, 0)' || (await goHome.boundingBox()).height!==40)
      throw Error('Go to homepage size or colors in '+mode+' mode: '+color+' on '+bg);
    await welcome.screenshot({path:out+'/go-home-'+mode+'.png'});
  };
  const animatedDirections=new Set();
  const progress=welcome.getByTestId('welcome-progress');
  const origin=await welcome.evaluate(()=>performance.timeOrigin);
  const steps=[
    ['Get started','सुरु गरौं'],['Allow location','स्थान अनुमति दिनुहोस्'],
    ['Turn on notifications','सूचनाहरू खोल्नुहोस्'],['Go to homepage','होमपेजमा जानुहोस्']
  ];
  for(const [step,[en,ne]] of steps.entries()){
    await button(en).waitFor();
    const width=step===1 ? 320 : 390;
    await welcome.setViewportSize({width,height:width===320 ? 640 : 844});
    await welcome.waitForTimeout(350);
    const lang=button('नेपाली');
    const [languageBox,modeBox]=await Promise.all([lang.boundingBox(),toggle.boundingBox()]);
    const dots=await progress.evaluate(el=>Array.from(el.children,c=>c.getBoundingClientRect().toJSON()));
    const controls=[languageBox,modeBox,...dots];
    if(await skip.count()!==(step===0?1:0)) throw Error('Skip placement on step '+(step+1));
    controls.push(await (step ? button('Back') : button('Skip')).boundingBox());
    if(step===3) await checkHomeButton('light');
    const overlaps=(a,b)=>a.x<b.x+b.width && b.x<a.x+a.width && a.y<b.y+b.height && b.y<a.y+a.height;
    if(!dots.length || languageBox.x>=modeBox.x || controls.some((a,i)=>
      a.x<0 || a.x+a.width>width || controls.slice(i+1).some(b=>overlaps(a,b))))
      throw Error('Welcome control order or overlap on step '+(step+1));
    const role=await toggle.getAttribute('role'), checked=await toggle.getAttribute('aria-checked');
    if(role!=='switch' || checked!==String(step%2===0))
      throw Error('Unexpected welcome mode on step '+(step+1)+' role='+role+' checked='+checked);
    if(await toggle.evaluate(el=>[...el.querySelectorAll('*')].some(child=>{
      const inner=child.getBoundingClientRect(), outer=el.getBoundingClientRect();
      return inner.width>0 && (inner.left<outer.left-1 || inner.right>outer.right+1);
    }))) throw Error('Welcome theme icon clipped on step '+(step+1));
    await lang.click();
    await button(ne).waitFor();
    if(step===0) await button('छोड्नुहोस्').waitFor();
    const direction=step%2===0 ? -1 : 1;
    // Measure against the track, independent of page and viewport motion.
    const start=await thumb.evaluate(el=>el.getBoundingClientRect().x-el.parentElement.getBoundingClientRect().x);
    // Sample through the click, allowing two frames at the final position.
    const [travel]=await Promise.all([
      thumb.evaluate((el,{start,direction})=>new Promise(resolve=>{
        const frames=[],deadline=performance.now()+1600;
        let settled=0;
        const sample=()=>{
          const distance=direction*(el.getBoundingClientRect().x-el.parentElement.getBoundingClientRect().x-start);
          frames.push(distance);
          settled=Math.abs(distance-36)<0.5 ? settled+1 : 0;
          if(settled>=2 || performance.now()>deadline) resolve(frames);
          else requestAnimationFrame(sample);
        };
        sample();
      }),{start,direction}),
      toggle.click()
    ]);
    if(Math.abs(travel.at(-1)-36)>=0.5) throw Error('Welcome switch did not move 36px on step '+(step+1));
    if(travel.some(x=>x>0.5 && x<35.5)) animatedDirections.add(direction);
    await welcome.waitForFunction(dark=>
      document.querySelector('[data-testid="welcome-theme"]')?.getAttribute('aria-checked')===String(dark) &&
      JSON.parse(localStorage.getItem('sw_theme'))===(dark?'dark':'light'),step%2===1);
    if(step===1){
      // expo-image swaps the SVG after the palette changes. Capture the final
      // frame, including the dark-mode pin and back arrow at phone width.
      await welcome.waitForTimeout(350);
      await welcome.screenshot({path:out+'/welcome-narrow-ne-dark.png'});
    }
    await button('English').click();
    await button(en).waitFor();
    if(step===0) await welcome.screenshot({path:out+'/welcome-en-light.png'});
    if(step<3) await button(step===0 ? en : 'Not now').click();
  }
  if(await welcome.evaluate(()=>performance.timeOrigin)!==origin) throw Error('Welcome reloaded');
  if(animatedDirections.size!==2) throw Error('Missing intermediate frame in welcome switch animation');
  note('WELCOME language and theme switches on all four steps, 320 and 390 layout passed');
  await welcome.waitForTimeout(350);
  await checkHomeButton('dark');
  await goHome.click();
  await welcome.getByText('Guest',{exact:true}).first().waitFor();
  await welcome.waitForTimeout(3300);
  if(await welcome.getByTestId('settings-login').count() || await welcome.getByTestId('login-page').count())
    throw Error('Ordinary homepage entry unexpectedly opened login');
  note('WELCOME yellow highlight slid both ways, compact yellow homepage button in both themes, no delayed login');
  if(await welcome.evaluate(()=>localStorage.getItem('sw_theme'))!=='"dark"') throw Error('Guest theme lost');
  // A saved choice must survive a change to the underlying device theme.
  await welcome.emulateMedia({colorScheme:'light'});
  await welcome.reload();
  await welcome.getByRole('tab',{name:'Settings',exact:true}).click();
  const darkChoice=welcome.getByText('Dark',{exact:true});
  await darkChoice.waitFor();
  await welcome.waitForTimeout(350);
  await welcome.screenshot({path:out+'/welcome-saved-mode.png'});
  const chosen=await darkChoice.evaluate(el=>getComputedStyle(el.parentElement).backgroundColor);
  if(chosen!=='rgb(24, 24, 23)') throw Error('Saved dark mode not selected in Settings after restart: '+chosen);
  note('WELCOME guest entry and saved dark appearance after restart passed');
} catch(e) {
  failed('WELCOME CHECK '+String(e).slice(0,260));
  await welcome.screenshot({path:out+'/welcome-error.png'});
} finally { await welcome.close(); }

// Only the first step's Skip should schedule a one-off login prompt on Home.
const skipped=await browser.newPage({...mobilePreview,colorScheme:'light'});
skipped.on('pageerror',e=>failed('SKIP ERROR '+String(e).slice(0,150)));
skipped.setDefaultTimeout(5000);
try {
  await skipped.route('**/*',mockApi);
  await skipped.addInitScript(()=>localStorage.setItem('sw_lang','"en"'));
  await skipped.goto('http://localhost:8000/sajiloway-app/');
  const skip=skipped.getByTestId('welcome-skip');
  const guest=skipped.getByText('Guest',{exact:true}).first();
  const popup=skipped.getByTestId('settings-login');
  await skip.waitFor();
  const start=Date.now();
  await skip.click();
  await guest.waitFor();
  if(await popup.count()) throw Error('Skip opened login before Home');
  await popup.waitFor();
  const elapsed=Date.now()-start;
  if(elapsed<2850 || elapsed>5000) throw Error('Unexpected Skip delay '+elapsed+'ms');
  await popup.getByPlaceholder('Email or phone',{exact:true}).waitFor();
  await popup.getByPlaceholder('Password',{exact:true}).waitFor();
  await skipped.waitForTimeout(250);
  await skipped.screenshot({path:out+'/skip-login.png'});
  await skipped.getByLabel('Close',{exact:true}).last().click();
  await popup.waitFor({state:'detached'});
  await guest.waitFor();
  await skipped.waitForTimeout(3250);
  if(await popup.count()) throw Error('Skipped login opened twice');
  note('WELCOME Skip reached Home, login popup after '+elapsed+'ms, dismissed once and stayed closed');
} catch(e){
  failed('WELCOME SKIP CHECK '+String(e).slice(0,300));
  await skipped.screenshot({path:out+'/skip-error.png'});
} finally { await skipped.close(); }

const transition=await browser.newPage({...mobilePreview,colorScheme:'light'});
transition.setDefaultTimeout(5000);
transition.on('pageerror',e=>failed('SESSION ERROR '+String(e).slice(0,160)));
try {
  let signed=false, accountRead=false, credentialedFeed=false;
  const calls=[];
  const before=[{id:100,t:'Earlier listing',p:'Rs 100'}];
  const after=Array.from({length:21},(_,i)=>({
    id:110+i,t:i===20?'Trail bike':'Listing '+(i+1),p:'Rs '+(200+i),
    cn:i===20?'Bicycles':'Electronics',l:i===20?'Bhaktapur':'Kathmandu',w:'Today'
  }));
  await transition.route('**/*',r=>{
    const req=r.request(), url=new URL(req.url());
    const path=url.pathname, params=url.searchParams, headers=req.headers();
    if(path==='/wp-json/umc/v1/app/signin' && req.method()==='POST') {
      signed=true;
      return r.fulfill({json:{token:'local-mock-session',me:fixture}});
    }
    if(path==='/wp-json/umc/v1/me' && headers.authorization==='Bearer local-mock-session') accountRead=true;
    if(path==='/wp-json/umc/v1/locations')
      return r.fulfill({json:[{id:1,name:'Nepal',parent:0},{id:22,name:'Bhaktapur',parent:1}]});
    if(path==='/wp-json/umc/v1/listings' && req.method()==='GET' && params.get('per_page')==='20') {
      if(headers.authorization || headers['x-umc-token']) credentialedFeed=true;
      const q=params.get('q')||'', loc=params.get('loc')||'';
      const pageNo=Number(params.get('page')||1);
      const offset=Number(params.get('offset')||(pageNo-1)*20);
      calls.push({signed,pageNo,offset,q,loc});
      const list=(signed?after:before).filter(a=>a.t.toLowerCase().includes(q.toLowerCase()) && (!loc || a.l==='Bhaktapur'));
      return r.fulfill({json:{items:list.slice(offset,offset+20),total:list.length,pages:Math.ceil(list.length/20)}});
    }
    return mockApi(r);
  });
  await transition.addInitScript(()=>{
    localStorage.setItem('sw_onboarded','true');
    localStorage.setItem('sw_lang','"en"');
  });
  await transition.goto('http://localhost:8000/sajiloway-app/');
  const change=name=>transition.getByRole('tab',{name,exact:true}).click();
  const rows=transition.getByTestId('listing-row');
  const byName=name=>rows.getByText(name,{exact:true});
  const test=id=>transition.getByTestId(id);
  await change('All listings');
  await byName('Earlier listing').waitFor();
  const start=await transition.evaluate(()=>performance.timeOrigin);
  await change('Settings');
  await transition.getByRole('button',{name:'Log in',exact:true}).click();
  const form=test('settings-login');
  await form.getByPlaceholder('Email or phone',{exact:true}).fill('member@example.invalid');
  await form.getByPlaceholder('Password',{exact:true}).fill('mock-form-value');
  await form.getByRole('button',{name:'Sign in',exact:true}).click();
  await form.waitFor({state:'detached'});
  await test('account-card').waitFor();
  await change('All listings');
  await byName('Listing 20').waitFor();
  if(!signed || !accountRead || await byName('Earlier listing').count()) throw Error('Guest listings persisted after sign-in');
  await test('listings-near').waitFor();
  await transition.waitForTimeout(250);
  await transition.screenshot({path:out+'/signed-listings.png'});
  if(await transition.evaluate(()=>performance.timeOrigin)!==start) throw Error('Sign-in reloaded the page');
  // Reaching the footer can auto-load the next page before the button is pressed.
  const loadMore=transition.getByRole('button',{name:'Load more ads',exact:true});
  await byName('Listing 20').evaluate(el=>el.scrollIntoView({block:'center'}));
  await transition.waitForTimeout(350);
  if(!calls.some(c=>c.signed && c.pageNo===2)) await loadMore.click();
  await byName('Trail bike').waitFor();
  if(!calls.some(c=>c.signed && c.pageNo===2 && c.offset===20) ||
     await rows.locator(':scope > [role=button]').count()!==21)
    throw Error('Incorrect signed-in pagination');
  note('SESSION All listings refreshed after sign-in without reload and loaded page two');
  await test('listings-search').evaluate(el=>el.scrollIntoView({block:'center'}));
  await test('listings-search').fill('bike');
  await test('listings-submit').click();
  await byName('Listing 1').waitFor({state:'detached'});
  await byName('Trail bike').waitFor();
  await test('listings-location').click();
  await transition.getByPlaceholder('Search places…').waitFor();
  await Promise.all([
    transition.waitForResponse(r=>{
      const url=new URL(r.url());
      return url.pathname==='/wp-json/umc/v1/listings' && url.searchParams.get('loc')==='22';
    }),
    transition.getByText('Bhaktapur',{exact:true}).last().click()
  ]);
  await test('listings-location').getByText('Bhaktapur',{exact:true}).waitFor();
  await byName('Trail bike').waitFor();
  if(!calls.some(c=>c.signed && c.q==='bike' && c.loc==='22' && c.pageNo===1))
    throw Error('Search and place did not combine');
  if(credentialedFeed) throw Error('Account token attached to public listings');
  note('SESSION public listings, signed-in search and location selection passed');
} catch(e) {
  failed('SESSION LISTINGS CHECK '+String(e).slice(0,340));
  await transition.screenshot({path:out+'/signed-listings-error.png'});
} finally { await transition.close(); }

// A normal desktop pointer must work without touch emulation.
const desktop=await browser.newPage({viewport:{width:1080,height:810},hasTouch:false,isMobile:false});
desktop.setDefaultTimeout(3500);
desktop.on('pageerror',e=>failed('SWIPE desktop ERROR '+String(e).slice(0,150)));
await desktop.route('**/*',mockApi);
await desktop.addInitScript(()=>localStorage.setItem('sw_onboarded','true'));
try {
  await desktop.goto('http://localhost:8000/sajiloway-app/');
  await desktop.getByRole('tab',{name:'Settings',exact:true}).click();
  await desktop.getByText('About us',{exact:true}).first().click();
  await opened(desktop);
  const backBox=await topPage(desktop).getByRole('button',{name:'Back',exact:true}).first().boundingBox();
  const x=backBox.x+backBox.width/2, y=backBox.y+backBox.height/2;
  await desktop.mouse.move(x,y);
  await desktop.mouse.down();
  await desktop.mouse.move(x+18,y+1,{steps:3});
  await desktop.mouse.up();
  await desktop.waitForTimeout(240);
  const cancelled=await topPage(desktop).boundingBox({timeout:550}).catch(()=>null);
  if(!cancelled || Math.abs(cancelled.x)>2) throw Error('Cancelled drag triggered Back');
  note('SWIPE cancelled mouse drag over Back passed');
  await desktop.mouse.move(225,360);
  await desktop.mouse.down();
  await desktop.mouse.move(520,373,{steps:12});
  await desktop.waitForTimeout(45);
  const pos=await topPage(desktop).boundingBox();
  note('SWIPE mouse x '+pos?.x);
  await desktop.mouse.up();
  if (!pos || pos.x<40) throw Error('Page did not follow mouse while dragging');
  await backToTab(desktop,'Settings');
  note('SWIPE desktop drag passed');
  await desktop.getByRole('tab',{name:'Post',exact:true}).click();
  await desktop.getByRole('button',{name:'Log in',exact:true}).last().click();
  await desktop.getByTestId('login-page').waitFor();
  await opened(desktop);
  await desktop.mouse.move(11,216);
  await desktop.mouse.down();
  await desktop.mouse.move(86,221,{steps:4});
  await desktop.mouse.up();
  await backToTab(desktop,'Post');
  note('SWIPE desktop login flick passed');
  await desktop.getByRole('button',{name:'Log in',exact:true}).last().click();
  await opened(desktop);
  await desktop.mouse.move(150,204);
  for(let i=0;i<5;i++) await desktop.mouse.wheel(-28,1);
  await backToTab(desktop,'Post');
  note('SWIPE trackpad passed');
  await desktop.getByRole('tab',{name:'Settings',exact:true}).click();
  // A retained tab can show its previous frame just before focus re-enables pulling.
  const accountHeading=desktop.locator('[id^="sw-pull-"]').getByText('Your SajiloWay account',{exact:true}).last();
  await accountHeading.waitFor();
  // Settings remembers how far down we went to open About. Pulling there
  // should leave the refresh gesture inactive until we are back at the top.
  await accountHeading.evaluate(el=>{el.closest('[id^="sw-pull-"]').scrollTop=160;});
  await desktop.waitForTimeout(160);
  await desktop.mouse.move(100,205);
  await desktop.mouse.down();
  await desktop.mouse.move(102,327,{steps:8});
  if (await desktop.getByTestId('pull-refresh').count()) throw Error('Refresh started below top');
  await desktop.mouse.up();
  await accountHeading.evaluate(el=>{el.closest('[id^="sw-pull-"]').scrollTop=0;});
  await desktop.waitForTimeout(250);
  const heading=await accountHeading.boundingBox();
  if (heading.y<64) throw Error('Settings heading above visible content');
  await desktop.mouse.move(heading.x+20,heading.y+8);
  await desktop.mouse.down();
  await desktop.mouse.move(heading.x+21,heading.y+150,{steps:8});
  const refreshIcon = desktop.getByTestId('pull-refresh');
  await refreshIcon.getByTestId('wing-loader').waitFor();
  const transparent = await refreshIcon.evaluate(node => {
    const style = getComputedStyle(node);
    return style.backgroundColor === 'rgba(0, 0, 0, 0)' && style.boxShadow === 'none';
  });
  if (!transparent) throw Error('Refresh logo has a backing disc or shadow');
  await checkTravel(accountHeading,heading.y,18);
  await Promise.all([
    desktop.waitForRequest(r=>new URL(r.url()).pathname==='/wp-json/umc/v1/app/config'),
    desktop.mouse.up()
  ]);
  await desktop.getByTestId('pull-refresh').waitFor({state:'detached'});
  await checkTravel(accountHeading,heading.y,0);
  note('PULL desktop mouse, page movement, return and indicator passed');
} catch(e){
  failed('SWIPE desktop CHECK '+String(e).slice(0,260));
  await desktop.screenshot({path:out+'/desktop-swipe-error.png'});
} finally { await desktop.close(); }

// Compare the same controls in a compact viewport with fixture data. Nothing
// in this journey submits to an account or contacts a real video provider.
const parity = await browser.newPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
parity.setDefaultTimeout(5500);
parity.on('pageerror', error => failed('CONTROL ERROR ' + error.message));
try {
  const tutorials = { en: 'https://player.mux.com/fixtureEN', ne: 'https://player.mux.com/fixtureNE' };
  await parity.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'player.mux.com') return route.fulfill({ contentType: 'text/html', body: 'Video' });
    if (url.pathname.endsWith('/app/config')) {
      const src = tutorials[url.searchParams.get('umc_l')] || tutorials.en;
      return route.fulfill({ json: { home: { video: { url: src, embed: src } } } });
    }
    return mockApi(route);
  });
  await parity.addInitScript(data => {
    if (window !== window.top) return;
    localStorage.setItem('sw_onboarded', 'true');
    localStorage.setItem('sws_token', 'mock-only');
    localStorage.setItem('sw_me', JSON.stringify(data));
    localStorage.setItem('sw_lang', '"en"');
  }, fixture);
  await parity.goto('http://localhost:8000/sajiloway-app/');
  const action = name => parity.getByRole('button', { name, exact: true }).last();
  const openTab = name => parity.getByRole('tab', { name, exact: true }).click();
  const heading = async name => {
    const el = parity.getByRole('heading').getByText(name, { exact: true }).last();
    await el.waitFor();
    await parity.waitForTimeout(250);
    if (!await el.evaluate(node => {
      const box = node.getBoundingClientRect();
      return box.width > 25 && box.height > 8 && box.left >= 0 && box.right <= innerWidth + 1 &&
        box.top >= 0 && box.bottom < 100 && node.scrollWidth <= node.clientWidth + 1;
    })) throw Error('Missing, clipped or misplaced header ' + name);
  };
  const play = async (label, lang) => {
    await action(label).click();
    const video = parity.locator('iframe[src="' + tutorials[lang] + '"]');
    await video.waitFor();
    await action(lang === 'ne' ? 'बन्द गर्नुहोस्' : 'Close').click();
    await video.waitFor({ state: 'detached' });
    await parity.waitForTimeout(300);
  };
  await play('How SajiloWay works', 'en');
  await action('नेपाली').click();
  await play('SajiloWay कसरी चल्छ', 'ne');
  await action('English').click();
  await openTab('All listings');
  await heading('All listings');
  if (!await parity.getByRole('tablist').evaluate(node => {
    const box = node.getBoundingClientRect();
    return box.left >= 0 && box.right <= 321 && document.documentElement.scrollWidth <= 321;
  })) throw Error('Tab bar overflows the compact viewport');
  await play('Play tutorial', 'en');
  await action('Filters').click();
  for (const label of ['Any', 'New', 'Used', 'Featured only', 'Clear all', 'Show results']) await action(label).waitFor();
  await parity.waitForTimeout(350);
  const lastOption = await action('Featured only').boundingBox();
  const closeFilters = await action('Close').boundingBox();
  if (!lastOption || !closeFilters || lastOption.y + lastOption.height > closeFilters.y)
    throw Error('Fixed filter actions obstruct the last choice');
  for (const label of ['Clear all', 'Show results']) {
    const hit = await action(label).boundingBox();
    if (!hit || hit.height < 40 || hit.y + hit.height > 569) throw Error('Filter button outside safe bounds ' + label);
    if (!await parity.getByText(label, { exact: true }).last().evaluate(node => {
      const box = node.getBoundingClientRect();
      return box.left >= 0 && box.right <= 321 && box.bottom <= 569 && node.scrollWidth <= node.clientWidth + 1;
    })) throw Error('Clipped filter action ' + label);
  }
  await action('Used').click();
  await action('Featured only').click();
  await action('Show results').click();
  await action('Filters · 2').click();
  await action('Clear all').click();
  await action('Show results').click();
  await action('Filters').waitFor();
  await action('Newest').click();
  for (const label of ['Newest', 'Price: Low to High', 'Price: High to Low', 'Name: A to Z', 'Name: Z to A']) {
    await parity.getByText(label, { exact: true }).last().waitFor();
  }
  await parity.getByText('Name: Z to A', { exact: true }).last().click();
  await action('Name: Z to A').waitFor();
  await openTab('Saved');
  await heading('Saved ads');
  await openTab('Settings');
  await heading('Settings');
  for (const name of ['Language', 'Appearance', 'Haptics', 'Notifications', 'Privacy policy', 'Terms of service',
    'About us', 'Contact us', 'FAQ', 'Advertise', 'Devices signed in', 'Profile', 'Messages', 'Sign out']) {
    await parity.getByText(name, { exact: true }).last().waitFor();
  }
  await parity.getByText('My ads', { exact: true }).last().click();
  await heading('My ads');
  await parity.getByTestId('my-ads-filters').click();
  await action('Custom range').click();
  await action('Close').click();
  note('Compact headings, language, both video entry points, filters, five sorts and Settings options passed');
} catch (error) {
  failed('CONTROL CHECK ' + String(error).slice(0, 350));
  await parity.screenshot({ path: out + '/controls-error.png' });
} finally {
  await parity.close();
}

// Exercise the public map, the ad's nested sheets and local browsing history
// together. The isolated page only accepts fixture data, including all writes.
const discover = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
discover.setDefaultTimeout(6500);
discover.on('pageerror', error => failed('AD FEATURES ERROR ' + error.message));
try {
  const url = 'https://sajiloway.com/ad/preview-bike/';
  const card = { id: 77, t: 'Map test bike', l: 'Kathmandu', p: 'Rs 2,100', url };
  const comments = [{ id: 1, body: 'Can I see this bike?', name: 'Sample buyer' }];
  const posted = 'Yes, this afternoon.';
  let writes = 0;
  await discover.route('**/*', async route => {
    const req = route.request();
    const address = new URL(req.url());
    if (address.hostname === 'basemaps.cartocdn.com' || address.hostname === 'tile.openstreetmap.org') return route.fulfill({
      contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
    });
    const path = address.pathname.split('/wp-json/umc/v1/')[1];
    const json = data => route.fulfill({ json: data });
    if (path === 'app/config') return json({ map: { on: true,
      tiles: 'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=fixture' } });
    if (path === 'map/points') return json({ p: [[77,27.69,85.34,3]], c: [[3,'Bikes',1]] });
    if (path === 'map/cards') return json({ rows: [card] });
    if (path === 'items/77') return json({ id: 77, title: card.t, url, photos: [], price: { value: card.p }, meta: [{ icon: 'pin', text: 'Kathmandu' }] });
    if (path === 'items/77/comments') return json({ rows: comments, count: comments.length, in: true });
    if (path === 'me/comments' && req.method() === 'POST') {
      const { listing_id, body } = req.postDataJSON();
      if (listing_id !== 77 || body !== posted) return route.abort();
      writes++;
      comments.push({ id: 2, name: 'Preview member', body, mine: true });
      return json({ row: comments[1], count: comments.length });
    }
    if (path === 'cards') return json({ items: address.searchParams.get('ids') === '77' ? [card] : [] });
    return mockApi(route);
  });
  await discover.addInitScript(data => {
    if (window.top !== window) return;
    localStorage.setItem('sw_onboarded', 'true');
    localStorage.setItem('sws_token', 'mock-only');
    localStorage.setItem('sw_me', JSON.stringify(data));
    localStorage.setItem('sw_lang', '"en"');
  }, fixture);
  const action = name => discover.getByRole('button', { name, exact: true }).last();
  const id = name => discover.getByTestId(name).last();
  const text = name => discover.getByText(name, { exact: true }).last();
  const checkCredits = async () => {
    const map = id('ad-map');
    const info = map.getByRole('button', { name: 'Map credits', exact: true });
    if (await info.getAttribute('aria-expanded') !== 'false') throw Error('Map credits did not start folded');
    const panel = map.getByTestId('map-credits');
    if (await panel.count()) throw Error('Floating credits must start hidden');
    // Both taps must reach the same map, even inside the ad detail sheet.
    for (const expanded of [true, false]) {
      await info.tap();
      if (await info.getAttribute('aria-expanded') !== String(expanded)) throw Error('Unexpected map credits state');
      await panel.waitFor({ state: expanded ? 'visible' : 'detached' });
      await map.getByTestId('map-credit-edge').waitFor({ state: expanded ? 'detached' : 'visible' });
      await map.getByText(/© CARTO/).waitFor();
      await map.getByText(/© OpenStreetMap contributors/).waitFor();
    }
  };
  await discover.goto('http://localhost:8000/sajiloway-app/');
  await discover.getByRole('tab', { name: 'All listings', exact: true }).click();
  await action('List view').click();
  await action('Grid view').click();
  await id('listings-map').click();
  await text('Ads on the map').waitFor();
  await id('ad-map').locator('img[src^="https://basemaps.cartocdn.com/rastertiles/voyager/"][src$="?key=fixture"]').first().waitFor();
  await checkCredits();
  await action('Bikes (1)').click();
  await action('Zoom in').click();
  await action('Show all of Nepal').click();
  await action('View ad').click();
  await text(card.t).waitFor();
  await action('View ad').click();
  await id('ad-qr').click();
  await id('ad-share-qr').waitFor();
  await action('Copy link').waitFor();
  await action('Close').click();
  await id('ad-share-qr').waitFor({ state: 'detached' });
  await id('ad-comments').click();
  await text(comments[0].body).waitFor();
  await id('comment-body').fill(posted);
  await id('comment-post').click();
  await text(posted).waitFor();
  if (writes !== 1) throw Error('Duplicate comment post');
  await action('Close').click();
  await id('comment-body').waitFor({ state: 'detached' });
  await action('Open in Google Maps').waitFor();
  await checkCredits();
  await action('Close').click();
  await id('ad-comments').waitFor({ state: 'detached' });
  await action('Back').click();
  await text('Ads on the map').waitFor({ state: 'detached' });
  await id('recent-ads').getByText(card.t, { exact: true }).waitFor();
  await id('recent-ads').getByText('Clear', { exact: true }).click();
  await id('recent-ads').getByText('Ads you open will appear here.', { exact: true }).waitFor();
  note('Map selection, QR, public comments and recent ads including Clear passed with fixtures');
} catch (error) {
  failed('AD FEATURES CHECK ' + String(error).slice(0, 460));
  await discover.screenshot({ path: out + '/features-error.png' });
} finally {
  await discover.close();
}

// Run a private mobile campaign without serving or clicking a real advertiser's link.
const campaign = await browser.newPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
try {
  const image = 'https://campaign.example.invalid/mobile.png';
  campaign.setDefaultTimeout(8000);
  campaign.on('pageerror', e => failed('CAMPAIGN PAGE ERROR ' + String(e).slice(0, 180)));
  await campaign.route('**/*', r => {
    const url = new URL(r.request().url());
    if (url.href === image) return r.fulfill({ path: out + '/1-welcome.png', contentType:'image/png' });
    if (url.pathname.endsWith('/app/config')) return r.fulfill({ json: { menu_version: 2,
      tabs: ['home','listings','post','saved','settings'].map(key=>({ key,on:true,label:key === 'listings' ? 'Market' : key,icon:key })) } });
    if (url.pathname.endsWith('/banners')) return r.fulfill({ json: {
      placements: {roadblock:{items:[{id:17,type:'banner',img:image,advertiser:'Private test'}]}},
      roadblock_rules:{ enabled:true, places:['listings','home'],every_hours:0.5,delay_seconds:1,close_after_seconds:2,auto_close_seconds:0 },
    }});
    return mockApi(r);
  });
  await campaign.addInitScript(()=>localStorage.setItem('sw_onboarded','true'));
  await campaign.goto('http://localhost:8000/sajiloway-app/');
  const ad = campaign.getByText('Advertisement',{exact:true});
  await ad.waitFor();
  await campaign.getByRole('button',{name:/Close in/}).waitFor();
  const picture = await campaign.getByLabel(/Private test/).first().boundingBox();
  if (!picture || picture.width <= 0 || picture.y < 0 || picture.height + picture.y > 568) throw Error('Small-screen campaign clipped');
  await campaign.screenshot({ path:out+'/campaign.png' });
  await campaign.getByRole('button',{name:'Close',exact:true}).click();
  await ad.waitFor({state:'detached'});
  await campaign.getByRole('tab',{name:'Market'}).click();
  await campaign.waitForTimeout(1500);
  if (await ad.count() || !(await campaign.evaluate(()=>Number(localStorage.getItem('sw_roadblock_last')) > 0))) throw Error('Cooldown did not persist');
  note('WordPress custom tab, phone campaign, countdown, close and visit cooldown passed');
} catch (error) {
  failed('CAMPAIGN CHECK ' + String(error).slice(0, 440));
  await campaign.screenshot({path:out+'/campaign-error.png'});
} finally {
  await campaign.close();
}

await browser.close();
fs.writeFileSync(`${out}/report.txt`, log.join('\n') + '\n');
console.log(log.join('\n'));
if (failures) throw Error(failures + ' browser checks failed. See report.txt for details.');
