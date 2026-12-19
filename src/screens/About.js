import { usePullRefresh } from '../ui/usePullRefresh';
import React from 'react';
import { Platform, ScrollView, View, Text } from 'react-native';
import Pressable from '../ui/Pressable';
import { StatusBar } from 'expo-status-bar';
import { useApp } from '../state';
import { useCategories } from '../data';
import { t } from '../i18n';
import { goTab } from '../nav';
import TopBar, { TopBtn, useTopGap } from '../ui/TopBar';
import { T, useBottomGap } from '../ui';
import { PageHero, PageLabel } from './InfoHero';
import { footer, footerIn } from './infoNativeStyles';

// Copy and responsive rules from UMC 1.9.61 templates/about.php and info.css.
// Only the app's existing category/location cache is needed at runtime.
const web = Platform.OS === 'web';
const h = React.createElement;
const ink = '#141414', muted = '#6f6e68', yellow = '#ffdd00', paper = '#f6f5f1';
const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 10 };
const card = { padding: 24, borderRadius: 20, backgroundColor: 'white', borderWidth: 1, borderColor: '#ecebe6' };
const section = { paddingVertical: 56 };
const native = {
  'ip-w': { paddingHorizontal: 16, gap: 28 },
  'ip-hero-in': { gap: 24, paddingVertical: 40 },
  'ip-hero-b': { ...row, marginTop: 26 },
  'ip-hcard': { padding: 24, backgroundColor: ink, borderRadius: 24 },
  'ip-strip-in': { gap: 0 },
  'ip-si': { paddingVertical: 18, borderBottomWidth: 1, borderColor: '#ecebe6' },
  'ip-sec': section, alt: { backgroundColor: paper },
  'ip-tiles': { gap: 12, marginTop: 26 },
  'ip-prose': { gap: 16 }, 'ip-grid2': { gap: 14 }, 'ip-card': card,
  'ip-dark': { backgroundColor: ink }, 'ip-head': { gap: 24 },
  'ip-steps': { gap: 14 }, 'ip-step': { ...card, backgroundColor: '#1e1e1c', borderColor: '#2c2c29' },
  'ip-yband': { backgroundColor: yellow, paddingVertical: 64 }, 'ip-ynote': card,
  'ip-locs': { ...row }, 'ip-cta': { ...card, gap: 24 }, 'ip-cta-b': row,
  'ip-final': footer, 'ip-final-in': footerIn, 'ip-final-actions': { gap: 10 },
};
const css = `
@font-face{font-family:AboutInter;src:url("./info/inter-latin.woff") format("woff");font-weight:400 800;font-display:swap}
.ip{--k:#141414;--g:#6f6e68;--y:#ffdd00;--y2:#fff3c4;--y3:#fffaf0;--l:#ecebe6;--bg:#f6f5f1;--gr:#e9f4ec;font-family:AboutInter,"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--k);line-height:1.5;-webkit-font-smoothing:antialiased;text-align:left}
.ip *,.ip *::before,.ip *::after{box-sizing:border-box}
.ip a{color:inherit;text-decoration:none}
.ip svg{display:block;flex:none}
.ip h1,.ip h2,.ip h3,.ip p,.ip ul,.ip ol{margin:0}
.ip h1,.ip h2,.ip h3,.ip h4{color:inherit}
.ip ul,.ip ol{padding:0;list-style:none}
.ip b,.ip strong{font-weight:600}
.ip-w{max-width:var(--sw-w,1240px);margin:0 auto;padding:0 24px}
.ip-eb{display:inline-flex;align-items:center;gap:10px;font-size:11.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--g)}
.ip-eb::before{content:"";width:28px;height:3px;border-radius:3px;background:var(--y)}
.ip-h2{margin-top:12px;font-size:clamp(30px,3.8vw,46px);font-weight:700;letter-spacing:-.035em;line-height:1.06}
.ip-lead{font-size:15px;color:var(--g);line-height:1.65}
.ip-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:48px;padding:0 22px;border-radius:999px;background:#fff;border:1px solid var(--l);font-size:14.5px;font-weight:600;white-space:nowrap;cursor:pointer;transition:transform .2s,background .2s,border-color .2s}
.ip-btn:hover{transform:translateY(-2px);border-color:var(--k)}
.ip-btn.k{background:var(--k);border-color:var(--k);color:#fff}
.ip-btn.y{background:var(--y);border-color:var(--y);color:var(--k)}
.ip-btn.y:hover{background:#f5d400}
.ip-btn svg{transition:transform .2s}
.ip-btn:hover svg{transform:translateX(3px)}

/* hero */
.ip-hero{position:relative;overflow:hidden;background:radial-gradient(520px 320px at 92% 0,var(--y2) 0,transparent 70%),linear-gradient(180deg,#f7f6f1,#fbfaf7)}
.ip-hero::after{content:"";position:absolute;right:18%;bottom:-200px;width:400px;height:400px;border-radius:50%;background:rgba(255,221,0,.16)}
.ip-hero-in{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1fr) 380px;align-items:center;gap:48px;padding-top:76px;padding-bottom:76px}
.ip-hero h1{margin:16px 0 16px;font-size:clamp(44px,6.6vw,84px);font-weight:700;letter-spacing:-.045em;line-height:.98}
.ip-hero p{max-width:640px;font-size:17px;color:var(--g);line-height:1.6}
.ip-hero-b{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px}
.ip-hcard{padding:26px;border-radius:24px;background:var(--k);color:#fff;box-shadow:0 30px 60px -30px rgba(20,20,10,.6)}
.ip-hcard small{display:block;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#a9a8a1}
.ip-hcard b{display:block;margin:10px 0 8px;font-size:20px;font-weight:700;letter-spacing:-.02em;color:var(--y)}
.ip-hcard p{font-size:13.5px;color:#cfcec7;line-height:1.6}
.ip-hcard .ip-btn{margin-top:18px;height:42px;background:transparent;color:#fff;border-color:#ffffff40}
.ip-hcard .ip-btn:hover{border-color:var(--y);color:var(--y)}

/* strip of four */
.ip-strip{background:#fff;border-top:1px solid var(--l);border-bottom:1px solid var(--l)}
.ip-strip-in{display:grid;grid-template-columns:repeat(4,1fr)}
.ip-si{display:flex;align-items:flex-start;gap:14px;padding:26px 22px;border-left:1px solid var(--l);text-align:left;background:none;border-top:0;border-right:0;border-bottom:0;font:inherit;color:inherit;cursor:default}
.ip-si:first-child{border-left:0;padding-left:0}
.ip-si>span:last-child{display:flex;flex-direction:column;gap:3px;min-width:0}
.ip-si b{font-size:15px;font-weight:600}
.ip-si small{font-size:13px;color:var(--g);line-height:1.5}
.ip-si em{font-style:normal;font-size:11.5px;font-weight:600;letter-spacing:.1em;color:var(--g)}
/* sections */
.ip-sec{padding:80px 0}
.ip-sec.alt{background:var(--bg)}
.ip-split{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:56px;align-items:start}
.ip-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,420px);align-items:end;gap:32px;margin-bottom:32px}
.ip-prose p{font-size:15px;color:var(--g);line-height:1.75}
.ip-prose p+p{margin-top:16px}
.ip-prose strong{color:var(--k);font-weight:600}

/* about */
.ip-tiles{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:28px}
.ip-tile{display:flex;flex-direction:column;gap:4px;padding:20px;border-radius:18px;background:var(--bg);border:1px solid var(--l);transition:transform .2s,border-color .2s}
.ip-tile:hover{transform:translateY(-3px);border-color:var(--k)}
.ip-tile:nth-child(2){background:var(--y2);border-color:#f6e7a8}.ip-tile:nth-child(3){background:var(--gr);border-color:#d6eadb}.ip-tile:nth-child(4){background:var(--k);border-color:var(--k);color:#fff}
.ip-tile b{font-size:15px;font-weight:600}
.ip-tile small{font-size:12.5px;opacity:.72;line-height:1.5}
.ip-grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.ip-card{padding:24px;border-radius:20px;background:#fff;border:1px solid var(--l);transition:transform .2s,box-shadow .2s}
.ip-card:hover{transform:translateY(-3px);box-shadow:0 18px 40px -26px rgba(20,20,10,.35)}
.ip-card small{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#2f8a4c}
.ip-card b{display:block;margin:10px 0 6px;font-size:16px;font-weight:600}
.ip-card p{font-size:13.5px;color:var(--g);line-height:1.6}
.ip-dark{background:var(--k);color:#fff}
.ip-dark .ip-eb{color:#a9a8a1}
.ip-dark .ip-lead{color:#b9b8b1}
.ip-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.ip-step{position:relative;min-height:190px;padding:24px;border-radius:20px;background:#1e1e1c;border:1px solid #2c2c29;overflow:hidden;transition:transform .2s,border-color .2s}
.ip-step:hover{transform:translateY(-3px);border-color:var(--y)}
.ip-step:nth-child(2){background:linear-gradient(160deg,#2a2716,#1e1e1c)}.ip-step:nth-child(3){background:linear-gradient(160deg,#18261c,#1e1e1c)}
.ip-step small{font-size:11px;font-weight:700;letter-spacing:.14em;color:var(--y)}
.ip-step b{display:block;margin:18px 0 8px;font-size:17px;font-weight:600}
.ip-step p{font-size:13.5px;color:#b9b8b1;line-height:1.6}
.ip-yband{background:var(--y)}
.ip-yband-in{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:40px;align-items:center;padding-top:64px;padding-bottom:64px}
.ip-yband h2{font-size:clamp(28px,3.4vw,42px);font-weight:700;letter-spacing:-.035em;line-height:1.08}
.ip-yband p{margin-top:12px;font-size:14.5px;color:#4a4430;max-width:680px}
.ip-ynote{padding:22px;border-radius:20px;background:#fff}
.ip-ynote b{font-size:15px}
.ip-ynote p{margin-top:6px;font-size:13.5px;color:var(--g)}
.ip-locs{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.ip-loc{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 20px;border-radius:16px;background:var(--bg);border:1px solid var(--l);transition:transform .2s,border-color .2s}
.ip-loc:nth-child(3n+2){background:var(--y3);border-color:#f6e7a8}.ip-loc:nth-child(3n){background:#f3f9f4;border-color:#d6eadb}
.ip-loc:hover{transform:translateY(-2px);border-color:var(--k)}
.ip-loc span{display:flex;flex-direction:column;gap:2px;min-width:0}
.ip-loc b{font-size:15px;font-weight:600}
.ip-loc small{font-size:12px;color:var(--g)}
.ip-loc svg{color:var(--g);transition:transform .2s}
.ip-loc:hover svg{transform:translateX(3px);color:var(--k)}
.ip-cta{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:32px;border-radius:24px;background:#fff;border:1px solid var(--l)}
.ip-cta h2{font-size:clamp(24px,2.8vw,32px);font-weight:700;letter-spacing:-.03em}
.ip-cta p{margin-top:6px;font-size:14px;color:var(--g);max-width:620px}
.ip-cta-b{display:flex;flex-wrap:wrap;gap:10px;flex:none}
@media (max-width:1024px){
.ip-hero-in{grid-template-columns:1fr;gap:28px;padding-top:56px;padding-bottom:56px}
.ip-strip-in{grid-template-columns:1fr 1fr}
.ip-si:nth-child(3){border-left:0;padding-left:0}
.ip-si:nth-child(n+3){border-top:1px solid var(--l)}
.ip-split,.ip-head,.ip-yband-in{grid-template-columns:1fr;gap:28px}
.ip-steps{grid-template-columns:1fr 1fr}
}
@media (max-width:767px){
.ip-w{padding-left:16px;padding-right:16px}
.ip-hero h1{font-size:clamp(38px,11vw,52px)}
.ip-hero p{font-size:15.5px}
.ip-sec{padding:56px 0}
.ip-strip-in{grid-template-columns:1fr}
.ip-si,.ip-si:nth-child(3){border-left:0;padding:18px 0;border-top:1px solid var(--l)}
.ip-si:first-child{border-top:0}
.ip-tiles,.ip-grid2,.ip-include{grid-template-columns:1fr}
.ip-steps{grid-template-columns:1fr}
.ip-step{min-height:0}
.ip-locs{grid-template-columns:1fr 1fr}
.ip-loc{padding:14px}
.ip-cta,.ip-end{flex-direction:column;align-items:stretch}
.ip-cta-b .ip-btn,.ip-end .ip-btn{flex:1}
}
@media (prefers-reduced-motion:reduce){.ip *{transition:none!important}}
/* Closing call to action: the same yellow card as the Help page (1.9.14) */
.ip .ip-final{background:#fff;padding:72px 24px 80px}
.ip .ip-final-in{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;max-width:calc(var(--sw-w,1240px) - 48px);margin:0 auto;padding:36px 44px;border-radius:24px;background:var(--y);color:var(--k)}
.ip .ip-final b{display:block;font-size:26px;font-weight:700;letter-spacing:-.02em;line-height:1.2;color:var(--k)}
.ip .ip-final p{margin-top:4px;font-size:14px;color:#2b2a22}
.ip .ip-final .ip-eb{color:#3a3820}.ip .ip-final .ip-eb::before{background:var(--k)}
.ip .ip-final .ip-btn{height:auto;padding:14px 24px;border-radius:12px;background:#fff;border-color:#fff;color:var(--k);font-size:14px;font-weight:700}
.ip .ip-final .ip-btn:hover{border-color:var(--k)}
.ip .ip-final .ip-btn.k{background:var(--k);border-color:var(--k);color:#fff}
.ip .ip-final .ip-btn.k:hover{background:#2a2a2a}
@media (max-width:760px){
.ip .ip-final{padding:40px 16px 56px}
.ip .ip-final-in{flex-direction:column;align-items:stretch;padding:24px 20px;border-radius:20px}
.ip .ip-final b{font-size:clamp(18px,5.4vw,22px)}
.ip .ip-final .ip-cta-b{flex-direction:column}
.ip .ip-final .ip-btn{width:100%}
}
/* Phones: the top of the page matches the Help & FAQs page (1.9.15) */
@media (max-width:760px){
.ip .ip-hero-in{gap:24px;padding-top:40px;padding-bottom:40px}
.ip .ip-hero h1{margin:16px 0 14px;font-size:44px;line-height:1;letter-spacing:-.045em}
.ip .ip-hero p{font-size:15.5px;line-height:1.5}
.ip .ip-hero-in>:nth-child(2){padding:24px;border-radius:24px}
}
.ip{background:white;overflow-wrap:anywhere}
.ip .ip-split .ip-lead{margin-top:16px}
.ip .ip-ynote .ip-btn{margin-top:14px;height:42px}
.ip .ip-btn{box-sizing:border-box;max-width:100%;white-space:normal;text-align:center}
.ip .ip-cta-b .ip-btn{flex-basis:auto}
.ip .ip-loc span,.ip .ip-split>*{min-width:0}
.ip[lang=ne] :is(h1,h2,b,.ip-eb){line-height:1.35;letter-spacing:normal}
@media(max-width:380px){.ip .ip-btn{padding:0 14px}.ip .ip-cta{padding:20px}}
`;
// The category endpoint currently omits descriptions. Match known slugs only.
const descriptions = {
  'property-real-estate': ['Find flats, houses, land and commercial space for sale or…', 'बिक्री वा भाडाका लागि फ्ल्याट, घर, जग्गा र व्यावसायिक ठाउँ खोज्नुहोस्।'],
  'cars-vehicles': ['Browse used cars, jeeps, pickups and motorbikes across Nepal', 'नेपालभरका पुराना कार, जिप, पिकअप र मोटरसाइकल हेर्नुहोस्।'],
  'classifieds-buy-sell': ['Electronics, phones, furniture and household goods', 'इलेक्ट्रोनिक्स, फोन, फर्निचर र घरायसी सामान'],
  services: ['Find trusted local service providers', 'भरपर्दा स्थानीय सेवा प्रदायक खोज्नुहोस्।'],
};
const copy =
[
  ["Free to post", "निःशुल्क पोस्ट"],
  ["Standard ads cost nothing to post.", "साधारण विज्ञापन राख्न कुनै शुल्क लाग्दैन।"],
  ["Direct contact", "सिधा सम्पर्क"],
  ["Buyers call, chat or WhatsApp the seller directly.", "खरिदकर्ताले बिक्रेतालाई सिधै फोन, च्याट वा WhatsApp गर्छन्।"],
  ["Made for Nepal", "नेपालका लागि बनाइएको"],
  ["Ads organised by category, province and city.", "वर्ग, प्रदेश र सहरअनुसार मिलाइएका विज्ञापन।"],
  ["Optional Featured ads", "ऐच्छिक विशेष विज्ञापन"],
  ["Paid visibility only when you choose it.", "सशुल्क देखिने सुविधा, तपाईंले रोजेमा मात्र।"],
  ["Direct", "प्रत्यक्ष"],
  ["Buyer-to-seller conversations", "खरिदकर्ता र बिक्रेताबीच सिधा कुराकानी"],
  ["%s helps people find each other. Buyers and sellers agree the deal between themselves.", "%s ले मानिसहरूलाई एकअर्कासम्म पुर्‍याउँछ। सौदा खरिदकर्ता र बिक्रेता आफैँ मिलाउँछन्।"],
  ["Accessible", "सबैका लागि"],
  ["Standard ads stay free", "साधारण विज्ञापन सधैँ निःशुल्क"],
  ["Anyone can post an item without buying a promotion.", "प्रवर्द्धन नकिनी जो कोहीले सामान पोस्ट गर्न सक्छ।"],
  ["Local", "स्थानीय"],
  ["Find things near you", "नजिकैका सामान खोज्नुहोस्"],
  ["Browse by province, city and area to see what is close by.", "नजिक के छ हेर्न प्रदेश, सहर र क्षेत्रअनुसार खोज्नुहोस्।"],
  ["Fair", "निष्पक्ष"],
  ["Checked, honest ads", "जाँचिएका, इमानदार विज्ञापन"],
  ["Ads are reviewed against our rules, and you can report anything that looks wrong.", "विज्ञापनहरू हाम्रा नियमअनुसार जाँचिन्छन्, र गलत देखिएमा तपाईं रिपोर्ट गर्न सक्नुहुन्छ।"],
  ["Create an account", "खाता बनाउनुहोस्"],
  ["Sign up with your email and mobile number in under a minute.", "एक मिनेटभन्दा कम समयमा इमेल र मोबाइल नम्बरबाट साइन अप गर्नुहोस्।"],
  ["Post your ad", "विज्ञापन राख्नुहोस्"],
  ["Choose the category, add clear photos, the price and where it is.", "वर्ग छान्नुहोस्, सफा फोटो, मूल्य र ठाउँ थप्नुहोस्।"],
  ["Feature it if you want", "चाहेमा विशेष बनाउनुहोस्"],
  ["Standard ads are free. Featured placement is an optional paid extra.", "साधारण विज्ञापन निःशुल्क छन्। विशेष स्थान ऐच्छिक सशुल्क सुविधा हो।"],
  ["Chat and sell", "च्याट गर्नुहोस् र बेच्नुहोस्"],
  ["Answer buyers from your account and mark the ad as sold.", "आफ्नो खाताबाट खरिदकर्तालाई जवाफ दिनुहोस् र विज्ञापनलाई बिक्री भयो भनी चिनो लगाउनुहोस्।"],
  ["Nepal's classifieds marketplace", "नेपालको वर्गीकृत विज्ञापन बजार"],
  ["About %s", "%s बारे"],
  ["%s is a free-to-post classifieds marketplace that makes buying, selling and finding things across Nepal simple – from property and vehicles to phones, jobs, services and everyday goods. We connect buyers and sellers directly.", "%s निःशुल्क पोस्ट गर्न मिल्ने वर्गीकृत विज्ञापन बजार हो, जसले नेपालभर किनबेच र खोजलाई सजिलो बनाउँछ – घरजग्गा र सवारीसाधनदेखि फोन, जागिर, सेवा र दैनिक सामानसम्म। हामी खरिदकर्ता र बिक्रेतालाई सिधै जोड्छौँ।"],
  ["Post a free ad", "निःशुल्क विज्ञापन राख्नुहोस्"],
  ["Browse all ads", "सबै विज्ञापन हेर्नुहोस्"],
  ["What %s is built around", "%s को मूल आधार"],
  ["Free standard ads.", "निःशुल्क साधारण विज्ञापन।"],
  ["Anyone can post a standard ad without a listing fee. Featured promotion is there for sellers who want extra visibility.", "जो कोहीले कुनै शुल्क बिना साधारण विज्ञापन राख्न सक्छ। धेरै देखिन चाहने बिक्रेताका लागि विशेष प्रवर्द्धन उपलब्ध छ।"],
  ["The marketplace", "बजार"],
  ["A practical place to buy and sell across Nepal.", "नेपालभर किनबेच गर्ने व्यावहारिक ठाउँ।"],
  ["%s started with a simple idea: classified ads should make it easy for people to find one another, without turning every sale into a complicated process.", "%s एउटा सरल सोचबाट सुरु भयो: वर्गीकृत विज्ञापनले हरेक बिक्रीलाई झन्झटिलो नबनाई मानिसहरूलाई एकअर्कासम्म सजिलै पुर्‍याउनुपर्छ।"],
  ["A seller creates an account, posts an ad with photos and the details a buyer needs, and chooses where the item is. A buyer searches by keyword, category and location, opens the ad and contacts the seller by phone, WhatsApp, chat or message.", "बिक्रेताले खाता बनाउँछन्, फोटो र खरिदकर्तालाई चाहिने विवरणसहित विज्ञापन राख्छन्, र सामान कहाँ छ छान्छन्। खरिदकर्ताले शब्द, वर्ग र ठाउँअनुसार खोज्छन्, विज्ञापन खोल्छन् र फोन, WhatsApp, च्याट वा सन्देशबाट बिक्रेतालाई सम्पर्क गर्छन्।"],
  ["The website is built for phones first, and it works just as well on tablets and computers – whether you are selling a scooter in Kathmandu, renting a flat in Pokhara or looking for a job in Biratnagar.", "यो वेबसाइट पहिले फोनका लागि बनाइएको हो, र ट्याब्लेट तथा कम्प्युटरमा पनि उत्तिकै राम्रोसँग चल्छ – काठमाडौंमा स्कुटर बेच्दै हुनुहुन्छ, पोखरामा फ्ल्याट भाडामा दिँदै हुनुहुन्छ वा विराटनगरमा जागिर खोज्दै हुनुहुन्छ भने पनि।"],
  ["%s is the meeting point.", "%s भेट्ने ठाउँ हो।"],
  ["Buyers and sellers agree the deal themselves and stay responsible for checking the item, the price, payment, delivery and meeting safely.", "सौदा खरिदकर्ता र बिक्रेता आफैँ मिलाउँछन्, र सामान, मूल्य, भुक्तानी, डेलिभरी जाँच्ने तथा सुरक्षित रूपमा भेट्ने जिम्मेवारी उनीहरूकै हुन्छ।"],
  ["Our mission", "हाम्रो लक्ष्य"],
  ["Keep classifieds simple, direct and useful.", "वर्गीकृत विज्ञापनलाई सरल, सिधा र उपयोगी राख्नु।"],
  ["Buying, selling and finding things locally should be easy, honest and free to start. That idea is at the centre of everything we build.", "स्थानीय रूपमा किनबेच र खोज सजिलो, इमानदार र सुरु गर्न निःशुल्क हुनुपर्छ। हामीले बनाउने हरेक कुराको केन्द्रमा यही सोच छ।"],
  ["How %s works", "%s कसरी चल्छ"],
  ["From sign-up to a live ad.", "साइन अपदेखि लाइभ विज्ञापनसम्म।"],
  ["Register, post your ad, add Featured placement if you want it, then manage everything from your account.", "दर्ता गर्नुहोस्, विज्ञापन राख्नुहोस्, चाहेमा विशेष स्थान थप्नुहोस्, अनि सबै कुरा आफ्नो खाताबाट मिलाउनुहोस्।"],
  ["Step %s", "चरण %s"],
  ["Free ads first. Featured only when you choose it.", "पहिले निःशुल्क विज्ञापन। विशेष तपाईंले रोजेमा मात्र।"],
  ["Posting a standard ad is free. If you want more buyers to see your ad, you can pick a Featured placement – the price and duration are shown before you decide.", "साधारण विज्ञापन राख्न निःशुल्क छ। धेरै खरिदकर्ताले तपाईंको विज्ञापन हेरून् भन्ने चाहनुहुन्छ भने विशेष स्थान रोज्न सक्नुहुन्छ – निर्णय गर्नुअघि मूल्य र अवधि देखाइन्छ।"],
  ["Featured ads", "विशेष विज्ञापन"],
  ["Featured is an optional paid upgrade for visibility. It is separate from your free standard ad.", "विशेष भनेको बढी देखिनका लागि ऐच्छिक सशुल्क सुविधा हो। यो तपाईंको निःशुल्क साधारण विज्ञापनभन्दा छुट्टै हो।"],
  ["See placements & prices", "स्थान र मूल्य हेर्नुहोस्"],
  ["Across Nepal", "नेपालभर"],
  ["Browse %s by location.", "ठाउँअनुसार %s हेर्नुहोस्।"],
  ["Every province and its main cities have their own pages, so you can go from all of Nepal to what is near you.", "हरेक प्रदेश र त्यहाँका मुख्य सहरका आफ्नै पेज छन्, त्यसैले तपाईं पूरै नेपालबाट आफ्नो नजिकसम्म पुग्न सक्नुहुन्छ।"],
  ["Need help using %s?", "%s प्रयोग गर्न मद्दत चाहियो?"],
  ["Our Help & FAQs explain posting, photos, Featured ads, searching by location and common questions. For an account or technical problem, contact our team.", "हाम्रो सहायता र बारम्बार सोधिने प्रश्नमा विज्ञापन राख्ने, फोटो, विशेष विज्ञापन, ठाउँअनुसार खोज्ने र सामान्य प्रश्नबारे बताइएको छ। खाता वा प्राविधिक समस्याका लागि हाम्रो टोलीलाई सम्पर्क गर्नुहोस्।"],
  ["Help & FAQs", "सहायता र बारम्बार सोधिने प्रश्न"],
  ["Contact %s", "%s लाई सम्पर्क गर्नुहोस्"],
  ["Ready to use %s?", "%s प्रयोग गर्न तयार?"],
  ["Browse ads near you or post your own standard ad for free.", "नजिकका विज्ञापन हेर्नुहोस् वा आफ्नो सामान्य विज्ञापन निःशुल्क राख्नुहोस्।"],
  ["Post a free ad", "निःशुल्क विज्ञापन राख्नुहोस्"],
  ["Browse all ads", "सबै विज्ञापन हेर्नुहोस्"]
];

function block(tag, classes, ...children) {
  if (web) return h(tag, { className: classes }, ...children);
  if (classes === 'ip-hero') return h(PageHero, null, ...children);
  return h(View, { style: classes.split(' ').map(c => native[c]) }, ...children);
}
const box = (classes, ...children) => block('div', classes, ...children);
const wrap = (classes, ...children) => box('ip-w ' + classes, ...children);
const band = (classes, ...children) => block('section', classes, ...children);
function line(tag, value, size, color, weight = '400', extra = {}, classes = '') {
  if (web) return h(tag, { className: classes }, value);
  if (classes === 'ip-eb') return h(PageLabel, { dark: color !== muted, children: value });
  return h(T, { accessibilityRole: tag === 'h1' || tag === 'h2' ? 'header' : undefined,
    size, color, w: weight === '700' ? 'b' : weight === '600' ? 's' : 'r',
    style: { lineHeight: Math.ceil(size * 1.5), ...extra }, children: value });
}
function action(classes, onPress, style, ...children) {
  if (web) return h('a', { className: classes, href: '#', onClick: e => { e.preventDefault(); onPress(); } }, ...children);
  return h(Pressable, { accessibilityRole: 'link', onPress, style }, ...children);
}
function listings(params) {
  goTab('listings', { key: Date.now(), cat: '', loc: '', ...params });
}
function places(data) {
  const groups = new Map();
  for (const city of data.locs || []) {
    if (city.type !== 'city') continue;
    if (!groups.has(city.parent)) groups.set(city.parent, []);
    groups.get(city.parent).push(city);
  }
  const rows = Array.from(groups.values());
  return [...rows.map(g => g[0]), ...rows.map(g => g[1])].filter(Boolean).slice(0, 9);
}

export default function About({ navigation, active }) {
  const { lang, changeLang } = useApp();
  const data = useCategories();
  const top = useTopGap(8);
  const bottom = useBottomGap(10);
  const pull = usePullRefresh(() => data.reload(), top);
  const ne = lang === 'ne';
  const msg = (id, arg = 'SajiloWay') => copy[id][ne ? 1 : 0].replace('%s', arg);
  const p = (id, color = muted, size = 15, style) => line('p', msg(id), size, color, '400', style);
  const label = (value, color) => line('small', value, 11, color, '700', { letterSpacing: ne ? 0 : 1.4, textTransform: 'uppercase' });
  const bold = (id, color = ink, size = 16) => line('b', msg(id), size, color, '600', { marginTop: 10, marginBottom: 6 });
  const title = (id, size = 28, dark = false) => line('h2', msg(id), size, dark ? 'white' : ink, '700',
    { letterSpacing: ne ? 0 : -1, lineHeight: Math.ceil(size * (ne ? 1.4 : 1.1)), marginTop: 12 }, size === 30 ? 'ip-h2' : '');
  const heading = (id, dark = false) => box('',
    line('span', msg(id), 11.5, dark ? '#a9a8a1' : muted, '600',
      { textTransform: 'uppercase', letterSpacing: ne ? 0 : 1.5 }, 'ip-eb'), title(id + 1, 30, dark));
  const lead = (id, dark = false) => line('p', msg(id), 15, dark ? '#b9b8b1' : muted, '400', { marginTop: 12 }, 'ip-lead');
  const page = key => () => navigation.push('Info', { page: key });
  const button = (id, press, black = false, final = false) => action(black ? 'ip-btn k' : 'ip-btn', press,
    { ...card, borderRadius: final ? 12 : 24, paddingVertical: 12, paddingHorizontal: 14, minHeight: id === 54 ? 42 : 48,
      justifyContent: 'center', alignItems: 'center', backgroundColor: black ? ink : 'white', marginTop: id === 54 ? 14 : 0 },
    web ? msg(id) : line('span', msg(id), 14, black ? 'white' : ink, '600'),
    id === 54 && web ? ' →' : null);
  const buttons = cls => {
    const final = cls === 'ip-cta-b';
    return box(!web && final ? 'ip-final-actions' : cls, button(31, () => goTab('post'), true, final), button(32, () => listings({}), false, final));
  };
  const cats = (data.list || []).filter(c => !+c.parent).slice(0, 4);
  const cities = places(data);
  const tile = (c, i) => {
    const desc = String(c.desc || c.description || descriptions[c.slug]?.[ne ? 1 : 0] || '').split(/\s+/);
    return action('ip-tile', () => listings({ cat: c.id }),
      { ...card, borderRadius: 18, padding: 20, gap: 4, borderColor: ['#ecebe6', '#f6e7a8', '#d6eadb', ink][i], backgroundColor: [paper, '#fff3c4', '#e9f4ec', ink][i] },
      line('b', c.name, 15, i === 3 ? 'white' : ink, '600'),
      desc[0] ? line('small', desc.slice(0, 10).join(' ') + (desc.length > 10 ? '…' : ''), 12.5, i === 3 ? 'white' : muted) : null);
  };
  const cityTile = (city, i) => action('ip-loc', () => listings({ loc: city.id }),
    { ...card, borderRadius: 16, padding: 14, width: '48%', borderColor: ['#ecebe6', '#f6e7a8', '#d6eadb'][i % 3],
      backgroundColor: [paper, '#fffaf0', '#f3f9f4'][i % 3] },
    block('span', '', line('b', city.name, 15, ink, '600'), line('small', city.region || data.locById?.[city.parent]?.name || '', 12, muted)),
    web ? '→' : null);
  const body = [
    band('ip-hero', wrap('ip-hero-in',
      box('', line('span', msg(28), 11, muted, '600', { textTransform: 'uppercase', letterSpacing: ne ? 0 : 1.4 }, 'ip-eb'),
        line('h1', msg(29), 44, ink, '700', { marginTop: 16, marginBottom: 14, lineHeight: ne ? 60 : 44, letterSpacing: ne ? 0 : -2 }),
        p(30, muted, 15.5), buttons('ip-hero-b')),
      block('aside', 'ip-hcard', label(msg(33), '#a9a8a1'), bold(34, yellow, 20), p(35, '#cfcec7', 15.5)))),
    band('ip-strip', wrap('ip-strip-in', ...[0, 2, 4, 6].map((id, i) => box('ip-si',
      block('span', '', line('em', '0' + (i + 1), 12, muted), bold(id, ink, 15), line('small', msg(id + 1), 13, muted)))))),
    band('ip-sec', wrap('ip-split',
      box('', heading(36), cats.length ? box('ip-tiles', ...cats.map(tile)) : null),
      box('ip-prose', p(38), p(39), p(40), line('p', [h(web ? 'strong' : Text, web ? { key: 'intro' } : { key: 'intro', style: { color: ink, fontWeight: '600' } }, msg(41)), ' ' + msg(42)], 15, muted)))),
    band('ip-sec alt', wrap('ip-split',
      box('', heading(43), lead(45)), box('ip-grid2', ...[8, 11, 14, 17].map(id =>
        box('ip-card', label(msg(id), '#2f8a4c'), bold(id + 1), p(id + 2, muted, 13.5)))))),
    band('ip-sec ip-dark', wrap('', box('ip-head', heading(46, true), lead(48, true)),
      box('ip-steps', ...[20, 22, 24, 26].map((id, i) =>
        box('ip-step', label(msg(49, '0' + (i + 1)), yellow), bold(id, 'white', 18), p(id + 1, '#cfcec7', 13.5)))))),
    band('ip-yband', wrap('ip-yband-in', box('', title(50), p(51, '#4a4430', 14.5, { marginTop: 12 })),
      box('ip-ynote', bold(52), p(53, muted, 13.5), button(54, page('advertise'))))),
    cities.length ? band('ip-sec', wrap('', box('ip-head', heading(55), lead(57)), box('ip-locs', ...cities.map(cityTile)))) : null,
    band('ip-sec alt', wrap('', box('ip-cta', box('', title(58, 24), p(59)),
      box('ip-cta-b', button(60, page('help'), true), button(61, page('contact')))))),
    band('ip-final', box('ip-final-in', box('', bold(62, ink, 21), p(63, ink, 14)), buttons('ip-cta-b'))),
  ];
  return h(View, { style: { flex: 1, backgroundColor: 'white' } },
    active && !web ? h(StatusBar, { style: 'dark' }) : null,
    h(ScrollView, { ...pull.props, contentContainerStyle: { paddingTop: top, paddingBottom: bottom } },
      web ? h('style', null, css) : null,
      web ? h('div', { className: 'ip', id: 'umc-about', lang: ne ? 'ne' : 'en' }, ...body) : box('', ...body)),
    pull.indicator,
    h(TopBar, null,
      h(TopBtn, { name: 'back', label: t('Back'), onPress: () => navigation.goBack() }),
      h(View, { pointerEvents: 'none', style: { flex: 1 } }),
      h(TopBtn, {
        text: ne ? 'EN' : 'ने',
        label: ne ? 'English' : 'नेपाली',
        onPress: () => changeLang(ne ? 'en' : 'ne'),
      })));
}
