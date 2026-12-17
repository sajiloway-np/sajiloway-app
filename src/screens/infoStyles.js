// SajiloWay UMC 1.9.61 info.css, help.css and templates/advertise.php.
export default String.raw`
/* SajiloWay – About, Contact, Terms of Service, Privacy Policy. Edit in SajiloWay → Website → Edit page code → About us */
.ip{--k:#141414;--g:#6f6e68;--y:#ffdd00;--y2:#fff3c4;--y3:#fffaf0;--l:#ecebe6;--bg:#f6f5f1;--gr:#e9f4ec;font-family:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--k);line-height:1.5;-webkit-font-smoothing:antialiased;text-align:left}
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
.ip-ic{display:grid;place-items:center;width:46px;height:46px;border-radius:14px;flex:none;background:var(--bg);transition:transform .2s}
.ip-ic.b{background:var(--y2)}.ip-ic.c{background:var(--gr)}.ip-ic.d{background:var(--k);color:#fff}
button.ip-si{cursor:pointer;transition:background .2s}
button.ip-si:hover .ip-ic{transform:translateY(-2px) rotate(-4deg)}
button.ip-si.on{background:var(--y3)}
button.ip-si.on .ip-ic{background:var(--y)}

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

/* contact */
.ip-tips{display:flex;flex-direction:column;gap:10px;margin-top:26px}
.ip-tip{display:flex;gap:14px;padding:16px 18px;border-radius:16px;background:#fff;border:1px solid var(--l)}
.ip-tip i{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--bg);font-style:normal;font-size:12px;font-weight:700;color:var(--g);flex:none}
.ip-tip b{display:block;font-size:14.5px;font-weight:600}
.ip-tip small{font-size:13px;color:var(--g)}
.ip-note{margin-top:18px;padding:18px 20px;border-radius:16px;background:var(--y3);border-left:4px solid var(--y)}
.ip-note b{font-size:14.5px;font-weight:700}
.ip-note p{margin-top:4px;font-size:13.5px;color:#5c5a4e;line-height:1.6}
.ip-note a{font-weight:600;border-bottom:1.5px solid currentColor}
.ip-biz{margin-top:18px;padding:20px;border-radius:18px;background:var(--bg);border:1px solid var(--l)}
.ip-biz h3{font-size:14px;font-weight:700;margin-bottom:10px}
.ip-biz dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 16px;margin:0;font-size:13.5px}
.ip-biz dt{color:var(--g)}
.ip-biz dd{margin:0;font-weight:500;overflow-wrap:anywhere}
.ip-biz a{border-bottom:1px solid currentColor}
.ip-form{border-radius:26px;background:var(--bg);border:1px solid var(--l);overflow:hidden;box-shadow:0 30px 60px -40px rgba(20,20,10,.45)}
.ip-form-h{padding:28px 30px;background:var(--k);color:#fff}
.ip-form-h small{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--y)}
.ip-form-h h2{margin:8px 0 4px;font-size:26px;font-weight:700;letter-spacing:-.02em}
.ip-form-h p{font-size:13px;color:#b9b8b1}
.ip-form form{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:28px 30px 30px}
.ip-f{display:flex;flex-direction:column;gap:7px;min-width:0}
.ip-f.full{grid-column:1/-1}
.ip-f>span{font-size:13px;font-weight:600}
.ip-f>span em{font-style:normal;color:#c4362c}
.ip .ip-f input,.ip .ip-f select,.ip .ip-f textarea{width:100%;min-height:50px;margin:0;padding:12px 16px;border:1px solid #deddd6;border-radius:14px;background:#fff;box-shadow:none;font:inherit;font-size:15px;color:var(--k);outline:0;transition:border-color .2s,box-shadow .2s;-webkit-appearance:none;appearance:none}
.ip .ip-f select{padding-right:40px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23141414' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") right 14px center/16px no-repeat;cursor:pointer}
.ip .ip-f textarea{min-height:150px;resize:vertical;line-height:1.55}
.ip .ip-f input:focus,.ip .ip-f select:focus,.ip .ip-f textarea:focus{border-color:var(--k);box-shadow:0 0 0 3px rgba(255,221,0,.45)}
.ip-f small{font-size:12px;color:var(--g)}
.ip-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}
.ip-er{grid-column:1/-1;padding:12px 16px;border-radius:12px;background:#fdecea;color:#8f2a22;font-size:13.5px}
.ip-send{grid-column:1/-1;height:54px;border:0;border-radius:999px;background:var(--y);color:var(--k);font:inherit;font-size:15px;font-weight:700;cursor:pointer;transition:background .2s,transform .2s}
.ip-send:hover{background:#f5d400}
.ip-send:active{transform:scale(.99)}
.ip-send[disabled]{opacity:.6;cursor:wait}
.ip-ok{padding:48px 30px;text-align:center}
.ip-ok i{display:grid;place-items:center;width:64px;height:64px;margin:0 auto 16px;border-radius:50%;background:var(--y);font-style:normal}
.ip-ok b{display:block;font-size:22px;letter-spacing:-.02em}
.ip-ok p{margin-top:6px;font-size:14.5px;color:var(--g)}
.ip-include{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}

/* legal pages */
.ip-legal{display:grid;grid-template-columns:260px minmax(0,1fr);gap:56px;align-items:start;padding-top:56px;padding-bottom:88px}
.ip-toc{position:sticky;top:calc(var(--umc-h-sticky,24px) + 8px);display:flex;flex-direction:column;gap:12px}
.ip-toc nav{border-radius:20px;background:#fff;border:1px solid var(--l);overflow:hidden}
.ip-toc-h{padding:16px 18px;background:var(--bg);border-bottom:1px solid var(--l)}
.ip-toc-h b{display:block;font-size:14px;font-weight:700}
.ip-toc-h small{font-size:12px;color:var(--g)}
.ip-toc ol{padding:8px;max-height:60vh;overflow:auto}
.ip-toc nav a{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;font-size:13px;font-weight:500;color:#4a4943;transition:background .15s,color .15s}
.ip-toc nav a::before{content:"";width:6px;height:6px;border-radius:50%;background:#cfcec7;flex:none;transition:background .15s,transform .15s}
.ip-toc nav a:hover{background:var(--bg);color:var(--k)}
.ip-toc nav a.on{background:var(--y3);color:var(--k);font-weight:600}
.ip-toc nav a.on::before{background:var(--y);transform:scale(1.4)}
.ip-ask{padding:16px 18px;border-radius:18px;background:var(--gr);font-size:13px}
.ip-ask b{display:block;font-size:13.5px;font-weight:700;margin-bottom:2px}
.ip-ask a{font-weight:600;border-bottom:1px solid currentColor;overflow-wrap:anywhere}
.ip-doc{min-width:0;max-width:820px}
.ip-callout{padding:18px 22px;border-radius:16px;background:var(--y3);border-left:4px solid var(--y);font-size:14.5px;color:#4a4430;line-height:1.65}
.ip-s{padding:36px 0;border-bottom:1px solid var(--l);scroll-margin-top:calc(var(--umc-h-sticky,24px) + 16px)}
.ip-s:last-of-type{border-bottom:0}
.ip-s>small{display:inline-flex;align-items:center;gap:10px;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--g)}
.ip-s>small::before{content:"";width:22px;height:3px;border-radius:3px;background:var(--y)}
.ip-s h2{margin:10px 0 14px;font-size:clamp(24px,2.6vw,30px);font-weight:700;letter-spacing:-.03em;line-height:1.15}
.ip-s p{font-size:15px;color:#4f4e48;line-height:1.75}
.ip-s p+p,.ip-s p+ul,.ip-s ul+p{margin-top:14px}
.ip-s p a,.ip-s li a{font-weight:600;border-bottom:1px solid currentColor;color:var(--k)}
.ip-checks{display:flex;flex-direction:column;gap:8px;margin-top:14px}
.ip-checks li{position:relative;padding:13px 16px 13px 46px;border-radius:14px;background:var(--bg);border:1px solid var(--l);font-size:14px;color:#4f4e48;line-height:1.6}
.ip-checks li::before{content:"";position:absolute;left:16px;top:16px;width:18px;height:18px;border-radius:50%;background:var(--k) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23ffd94a' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 12.5l4 4 8-9'/%3E%3C/svg%3E") center/12px no-repeat}
.ip-checks li b{color:var(--k);font-weight:600}
.ip-checks.no li::before{background:#c4362c url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='3.2' stroke-linecap='round'%3E%3Cpath d='M7 7l10 10M17 7L7 17'/%3E%3C/svg%3E") center/11px no-repeat}
.ip-end{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-top:40px;padding:30px;border-radius:24px;background:var(--k);color:#fff}
.ip-end small{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--y)}
.ip-end b{display:block;margin:6px 0 4px;font-size:24px;letter-spacing:-.02em}
.ip-end p{font-size:13.5px;color:#b9b8b1}
.ip-end-b{display:flex;flex-wrap:wrap;gap:10px;flex:none}
.ip-end .ip-btn:not(.y){background:transparent;color:#fff;border-color:#ffffff40}

@media (max-width:1024px){
.ip-hero-in{grid-template-columns:1fr;gap:28px;padding-top:56px;padding-bottom:56px}
.ip-strip-in{grid-template-columns:1fr 1fr}
.ip-si:nth-child(3){border-left:0;padding-left:0}
.ip-si:nth-child(n+3){border-top:1px solid var(--l)}
.ip-split,.ip-head,.ip-yband-in{grid-template-columns:1fr;gap:28px}
.ip-steps{grid-template-columns:1fr 1fr}
.ip-legal{grid-template-columns:1fr;gap:24px}
.ip-toc{position:static}
.ip-toc ol{display:flex;flex-wrap:wrap;gap:4px;max-height:none}
.ip-toc nav a{padding:6px 10px;background:var(--bg)}
.ip-toc nav a::before{display:none}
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
.ip-form form{grid-template-columns:1fr;padding:22px 18px 24px}
.ip-form-h{padding:22px 18px}
.ip-legal{padding-top:32px}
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
.ip .ip-legal{padding-bottom:56px}
}
.ip-toc nav a:focus:not(:focus-visible){outline:none}
/* Phones: the top of the page matches the Help & FAQs page (1.9.15) */
@media (max-width:760px){
.ip .ip-hero-in{gap:24px;padding-top:40px;padding-bottom:40px}
.ip .ip-hero h1{margin:16px 0 14px;font-size:44px;line-height:1;letter-spacing:-.045em}
.ip .ip-hero p{font-size:15.5px;line-height:1.5}
.ip .ip-hero-in>:nth-child(2){padding:24px;border-radius:24px}
}
/* Enquiry type: the SajiloWay dropdown, sized like the other fields */
.ip .ip-f .sa-sel-b{min-height:50px;padding:12px 14px 12px 16px;border-color:#deddd6;background:#fff;font-size:15px}
.ip .ip-f .sa-sel.open .sa-sel-b,.ip .ip-f .sa-sel-b:focus-visible{border-color:var(--k);box-shadow:0 0 0 3px rgba(255,221,0,.45)}

/* Contact: even gaps between the intro, the tips and the cards (1.9.27) */
.ip .ip-tips{margin-top:22px}
.ip .ip-tips+.ip-note,.ip .ip-note+.ip-biz{margin-top:16px}
/* SajiloWay – Help & FAQs. Edit in SajiloWay → Website → Edit page code → Help & FAQs */
.hp{--k:#141414;--g:#6f6e68;--y:#ffdd00;--y2:#fff3c4;--l:#ecebe6;--bg:#f6f5f1;font-family:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--k);line-height:1.5;-webkit-font-smoothing:antialiased;text-align:left}
.hp *,.hp *::before,.hp *::after{box-sizing:border-box}
.hp a{color:inherit;text-decoration:none}
.hp svg{display:block;flex:none}
.hp h1,.hp h2,.hp p{margin:0}
.hp-w{max-width:var(--sw-w,1240px);margin:0 auto;padding:0 24px}
.hp-eb{display:inline-flex;align-items:center;gap:10px;font-size:11.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--g)}
.hp-eb::before{content:"";width:28px;height:3px;border-radius:3px;background:var(--y)}
/* hero */
.hp-hero{position:relative;overflow:hidden;background:radial-gradient(520px 320px at 92% 0,var(--y2) 0,transparent 70%),linear-gradient(180deg,#f7f6f1,#fbfaf7)}
.hp-hero::after{content:"";position:absolute;right:16%;bottom:-180px;width:380px;height:380px;border-radius:50%;background:rgba(255,221,0,.16)}
.hp-hero-in{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1fr) 360px;align-items:center;gap:40px;padding-top:72px;padding-bottom:72px}
.hp-hero h1{margin:16px 0 14px;font-size:clamp(44px,6.4vw,80px);font-weight:700;letter-spacing:-.045em;line-height:1}
.hp-hero p{max-width:620px;font-size:17px;color:var(--g)}
.hp-find{display:flex;flex-direction:column;gap:12px;padding:24px;border-radius:24px;background:var(--k);color:#fff;box-shadow:0 30px 60px -30px rgba(20,20,10,.6)}
.hp-find label{font-size:11.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#cfcec7}
.hp-find-f{display:flex;align-items:center;height:52px;padding-left:16px;border-radius:14px;background:#fff;overflow:hidden}
.hp .hp-find-f input{flex:1;min-width:0;height:100%;margin:0;padding:0 8px 0 0;border:0!important;background:none!important;box-shadow:none!important;outline:0;font:inherit;font-size:15px;color:var(--k)}
.hp .hp-find-f input::placeholder{font-size:12.5px;color:#8f8e87;opacity:1}
.hp-find-b{display:grid;place-items:center;width:52px;height:52px;background:var(--y);color:var(--k)}
.hp-find small{font-size:12.5px;color:#a9a8a1}
/* shortcut cards */
.hp-cards{background:#fff;border-top:1px solid var(--l);border-bottom:1px solid var(--l)}
.hp-cards-in{display:grid;grid-template-columns:repeat(4,1fr)}
.hp-card{display:flex;align-items:center;gap:14px;padding:26px 22px;border-left:1px solid var(--l);transition:background .15s}
.hp-card:first-child{border-left:0;padding-left:0}
.hp-card>span:last-child{display:flex;flex-direction:column;gap:2px;min-width:0}
.hp-card b{font-size:15px;font-weight:600}
.hp-card small{font-size:13px;color:var(--g)}
.hp-ci{display:grid;place-items:center;width:46px;height:46px;border-radius:14px;flex:none;transition:transform .2s}
.hp-card:hover .hp-ci{transform:translateY(-2px) rotate(-4deg)}
.hp-ci-a{background:var(--bg)}.hp-ci-b{background:var(--y2)}.hp-ci-c{background:#e9f4ec}.hp-ci-d{background:var(--k);color:#fff}
/* questions */
.hp-main{display:grid;grid-template-columns:280px minmax(0,1fr);gap:48px;align-items:start;padding-top:64px;padding-bottom:88px}
.hp-side{position:sticky;top:var(--umc-h-sticky,24px);display:flex;flex-direction:column;gap:16px}
.hp-quick{padding:22px;border-radius:22px;background:var(--bg);border:1px solid var(--l)}
.hp-quick h2{font-size:20px;font-weight:600;letter-spacing:-.02em}
.hp-quick p{margin:4px 0 16px;font-size:13.5px;color:var(--g)}
.hp-quick a{display:flex;align-items:center;justify-content:space-between;gap:10px;height:44px;padding:0 14px;margin-top:8px;border-radius:12px;background:#fff;border:1px solid var(--l);font-size:14px;font-weight:500;transition:border-color .15s,transform .15s}
.hp-quick a svg{color:var(--g);transition:transform .15s}
.hp-quick a:hover{border-color:var(--k)}
.hp-quick a:hover svg{transform:translateX(3px);color:var(--k)}
.hp-still{padding:20px 22px;border-radius:22px;background:var(--y2)}
.hp-still b{font-size:15px}
.hp-still p{margin:6px 0 14px;font-size:13.5px;color:#5c5a4e}
.hp-still a{display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600;border-bottom:2px solid var(--k);padding-bottom:2px}
.hp-faq-h{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,360px);align-items:end;gap:24px;margin-bottom:24px}
.hp-faq-h h2{margin-top:10px;font-size:clamp(28px,3.4vw,40px);font-weight:700;letter-spacing:-.035em;line-height:1.08}
.hp-faq-h p{font-size:14px;color:var(--g)}
.hp-list{display:flex;flex-direction:column;gap:12px}
.hp-q{border-radius:20px;background:#fff;border:1px solid var(--l);transition:border-color .2s,box-shadow .2s}
.hp-q:hover{border-color:#d6d5cf}
.hp-q[open]{border-color:var(--k);box-shadow:0 18px 40px -26px rgba(20,20,10,.4)}
.hp-q summary{display:flex;align-items:center;gap:16px;padding:18px 20px;list-style:none;cursor:pointer}
.hp-q summary::-webkit-details-marker{display:none}
.hp-n{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--bg);font-size:12.5px;font-weight:600;color:var(--g);flex:none;transition:background .2s,color .2s}
.hp-q[open] .hp-n{background:var(--k);color:#fff}
.hp-qt{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.hp-qt small{font-size:10.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--g)}
.hp-qt b{font-size:16px;font-weight:600;line-height:1.35}
.hp-pl{position:relative;width:34px;height:34px;border-radius:50%;background:var(--y2);flex:none;transition:background .2s,transform .3s cubic-bezier(.3,1.4,.5,1)}
.hp-pl::before,.hp-pl::after{content:"";position:absolute;left:50%;top:50%;width:14px;height:2px;border-radius:2px;background:var(--k);transform:translate(-50%,-50%)}
.hp-pl::after{transform:translate(-50%,-50%) rotate(90deg)}
.hp-q summary:hover .hp-pl{background:var(--y)}
.hp-q[open] .hp-pl{background:var(--y);transform:rotate(135deg)}
.hp-a{padding:0 24px 22px 76px;font-size:15px;color:#3f3e39;animation:hp-in .25s ease}
.hp-a p{margin:0 0 10px}.hp-a p:last-child{margin:0}
.hp-a a{text-decoration:underline;text-underline-offset:3px}
@keyframes hp-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.hp-none{padding:28px;border-radius:20px;background:var(--bg);text-align:center;font-size:15px}
.hp-none a{text-decoration:underline;text-underline-offset:3px;margin-left:6px}
.hp mark{background:var(--y2);color:inherit;border-radius:4px;padding:0 2px}
/* safety */
.hp-safe{background:var(--k);color:#fff}
.hp-safe-in{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:48px;align-items:center;padding-top:72px;padding-bottom:72px}
.hp-safe .hp-eb{color:#cfcec7}
.hp .hp-safe h2{color:#fff;margin:14px 0 14px;font-size:clamp(30px,4vw,48px);font-weight:600;letter-spacing:-.035em;line-height:1.08}
.hp-safe p{font-size:15px;color:#b9b8b1}
.hp-safe ul{display:flex;flex-direction:column;gap:12px;margin:0;padding:0;list-style:none}
.hp-safe li{position:relative;padding:18px 20px 18px 46px;border-radius:16px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.03);font-size:14.5px;color:#e8e7e0}
.hp-safe li::before{content:"";position:absolute;left:20px;top:24px;width:9px;height:9px;border-radius:50%;background:var(--y);box-shadow:0 0 0 4px rgba(255,221,0,.18)}
/* call to action – the same yellow card as on the home page */
.hp-cta{background:#fff;padding:72px 24px 80px}
.hp-cta-in{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;padding:36px 44px;border-radius:24px;background:var(--y)}
.hp-w.hp-cta-in{max-width:calc(var(--sw-w,1240px) - 48px)}
.hp .hp-cta b{display:block;font-size:26px;font-weight:700;letter-spacing:-.02em;line-height:1.2;color:var(--k)}
.hp-cta p{margin-top:4px;font-size:14px;color:#2b2a22}
.hp-cta-b{display:flex;gap:10px}
.hp-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:14px 24px;border-radius:12px;background:#fff;border:1px solid var(--l);font-size:14px;font-weight:700;color:var(--k);transition:background .2s,transform .2s,border-color .2s}
.hp-btn:hover{transform:translateY(-2px);border-color:var(--k)}
.hp-btn.hp-k{background:var(--k);border-color:var(--k);color:#fff}
.hp-btn.hp-k:hover{background:#2a2a2a}
@media (max-width:1024px){
  .hp-cards-in{grid-template-columns:1fr 1fr}
  .hp-card{padding:20px 18px}
  .hp-card:nth-child(odd){border-left:0;padding-left:0}
  .hp-card:nth-child(n+3){border-top:1px solid var(--l)}
  .hp-main{grid-template-columns:1fr;gap:32px}
  .hp-side{position:static;order:2}
}
@media (max-width:760px){
  .hp-w{padding:0 16px}
  .hp-hero-in{grid-template-columns:1fr;gap:24px;padding-top:40px;padding-bottom:40px}
  .hp-hero p{font-size:15.5px}
  .hp-cards-in{grid-template-columns:1fr}
  .hp-card,.hp-card:nth-child(odd){padding:16px 0;border-left:0}
  .hp-card+.hp-card{border-top:1px solid var(--l)}
  .hp-main{padding-top:40px;padding-bottom:56px}
  .hp-faq-h{grid-template-columns:1fr;gap:10px}
  .hp-q summary{gap:12px;padding:16px}
  .hp-n{width:34px;height:34px}
  .hp-qt b{font-size:15px}
  .hp-a{padding:0 18px 18px 18px}
  .hp-safe-in{grid-template-columns:1fr;gap:28px;padding-top:48px;padding-bottom:48px}
  .hp-cta{padding:40px 16px 56px}
  .hp-cta-in{flex-direction:column;align-items:stretch;padding:24px 20px;border-radius:20px}
  .hp .hp-cta b{font-size:clamp(18px,5.4vw,22px)}
  .hp-cta-b{flex-direction:column}
  .hp-btn{width:100%}
}
.sadv{--y:#ffdd00;--yd:#e6c700;--k:#0a0a0a;--ink:#1c1c1c;--mu:#6a6a6a;--ln:#e7e7e4;--gr:#f4f4f1;font-family:Inter,"Segoe UI",-apple-system,BlinkMacSystemFont,Roboto,Arial,sans-serif;color:var(--ink);line-height:1.55;-webkit-font-smoothing:antialiased;max-width:var(--sw-w,1240px);margin:0 auto;padding:24px 24px 80px;box-sizing:border-box}
.sadv *,.sadv *:before,.sadv *:after{box-sizing:border-box}
.sadv h1,.sadv h2,.sadv h3{color:var(--k);letter-spacing:-.03em;margin:0}
.sadv .hero{background:var(--y);border-radius:32px;padding:clamp(28px,5vw,64px);display:grid;grid-template-columns:1.2fr .8fr;gap:32px;align-items:center;overflow:hidden;position:relative}
.sadv .eb{display:inline-block;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;background:var(--k);color:#fff;border-radius:999px;padding:6px 14px;margin-bottom:18px}
.sadv h1{font-size:clamp(34px,5.4vw,64px);line-height:1.02;font-weight:800}
.sadv .hero p{font-size:clamp(15px,1.6vw,18px);max-width:520px;margin:18px 0 26px;color:#2a2a2a}
.sadv .bts{display:flex;flex-wrap:wrap;gap:10px}
.sadv .bt{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:14px 22px;white-space:nowrap;text-align:center;border-radius:14px;font-weight:700;font-size:15px;text-decoration:none;transition:transform .2s,background .2s}
.sadv .bt:hover{transform:translateY(-2px)}
.sadv .bt.dk{background:var(--k);color:#fff}.sadv .bt.wh{background:#fff;color:var(--k)}
.sadv section{margin-top:clamp(48px,7vw,88px)}
.sadv .hd{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,480px);align-items:center;gap:20px;margin-bottom:24px}
.sadv h2{font-size:clamp(26px,3.6vw,42px);font-weight:800;line-height:1.08}
.sadv .hd p{color:#3a3a3a;margin:0;justify-self:end;background:var(--gr);border:1px solid var(--ln);border-radius:18px;padding:14px 18px 14px 44px;font-size:14.5px;line-height:1.55;position:relative;box-sizing:border-box;width:100%}
.sadv .hd p:before{content:"";position:absolute;left:18px;top:19px;width:12px;height:12px;border-radius:50%;background:var(--y);box-shadow:0 0 0 4px rgba(255,221,0,.25)}
@media(max-width:820px){.sadv .hd{grid-template-columns:1fr;gap:14px}.sadv .hd p{justify-self:stretch}}
.sadv .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}
.sadv .pc{background:#fff;border:1px solid var(--ln);border-radius:24px;padding:16px;display:flex;flex-direction:column;transition:transform .3s,box-shadow .3s}
.sadv .pc:hover{transform:translateY(-4px);box-shadow:0 18px 40px rgba(20,20,20,.1)}
.sadv .pc .ex{background:var(--gr);border-radius:16px;padding:12px;margin-bottom:16px}
.sadv .pc .ex svg{display:block;width:100%;height:auto}
.sadv .pc h3{font-size:18px;font-weight:700;line-height:1.3}
.sadv .pc p{color:var(--mu);font-size:14px;margin:6px 0 14px;flex:1}
.sadv .pc .sz{font-size:12px;color:var(--mu);margin:-6px 0 14px}
.sadv .pr{display:flex;align-items:baseline;justify-content:space-between;gap:10px;border-top:1px solid var(--ln);padding-top:14px}
.sadv .pr b{font-size:22px;font-weight:800;letter-spacing:-.02em;color:var(--k)}
.sadv .pr small{color:var(--mu);font-size:13px}
.sadv .steps{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.sadv .st{background:var(--gr);border-radius:24px;padding:26px}
.sadv .st i{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--y);font-style:normal;font-weight:800;margin-bottom:16px}
.sadv .st h3{font-size:18px;margin-bottom:6px}.sadv .st p{color:var(--mu);margin:0;font-size:14.5px}
.sadv .cta{background:var(--k);color:#fff;border-radius:32px;padding:clamp(28px,5vw,56px);display:flex;justify-content:space-between;align-items:center;gap:24px;flex-wrap:wrap}
.sadv .cta h2{color:#fff}.sadv .cta p{color:#bdbdbd;margin:8px 0 0}
.sadv .cta .bt.y{background:var(--y);color:var(--k)}
/* hero: page sketch + floating featured ads, slow drift, livelier on hover */
.sadv .hero .art{position:relative;background:none;box-shadow:none;transform:none;padding:0;min-height:300px;perspective:900px}
.sadv .art-main{background:#fff;border-radius:24px;padding:14px;box-shadow:0 24px 60px rgba(0,0,0,.14);transform:rotate(2deg);transition:transform .6s cubic-bezier(.2,.7,.2,1),box-shadow .6s;animation:sa-drift 7s ease-in-out infinite}
.sadv .art-main svg{display:block;width:100%;height:auto}
.sadv .fc{position:absolute;width:148px;background:#fff;border-radius:16px;padding:8px 8px 10px;box-shadow:0 16px 36px rgba(0,0,0,.16);display:flex;flex-direction:column;gap:2px;transition:transform .6s cubic-bezier(.2,.7,.2,1),box-shadow .6s;font-size:12px}
.sadv .fc .fph{display:block;height:74px;border-radius:11px;position:relative;margin-bottom:6px}
.sadv .fc .fph em{position:absolute;left:6px;top:6px;font-style:normal;font-size:8.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;background:var(--y);color:var(--k);border-radius:5px;padding:3px 6px}
.sadv .fc b{font-size:12px;font-weight:700;color:var(--k);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sadv .fc small{font-size:10.5px;color:var(--mu)}
.sadv .fc i{font-style:normal;font-weight:800;font-size:13px;color:var(--k);margin-top:2px}
.sadv .fc0{left:-26px;bottom:-18px;transform:rotate(-6deg);animation:sa-float0 6s ease-in-out infinite}
.sadv .fc1{right:-14px;top:-26px;transform:rotate(5deg);animation:sa-float1 7.5s ease-in-out infinite}
.sadv .fc2{right:22px;bottom:-34px;transform:rotate(-2deg);animation:sa-float2 8.5s ease-in-out infinite}
@keyframes sa-drift{0%,100%{translate:0 0}50%{translate:0 -8px}}
@keyframes sa-float0{0%,100%{translate:0 0}50%{translate:6px -12px}}
@keyframes sa-float1{0%,100%{translate:0 0}50%{translate:-8px 10px}}
@keyframes sa-float2{0%,100%{translate:0 0}50%{translate:4px -9px}}
.sadv .art:hover .art-main{transform:rotate(0deg) scale(1.03);box-shadow:0 34px 80px rgba(0,0,0,.2)}
.sadv .art:hover .fc0{transform:rotate(-9deg) translate(-14px,10px) scale(1.06);box-shadow:0 24px 50px rgba(0,0,0,.22)}
.sadv .art:hover .fc1{transform:rotate(8deg) translate(12px,-12px) scale(1.06);box-shadow:0 24px 50px rgba(0,0,0,.22)}
.sadv .art:hover .fc2{transform:rotate(-4deg) translate(10px,16px) scale(1.06);box-shadow:0 24px 50px rgba(0,0,0,.22)}
@media (prefers-reduced-motion:reduce){.sadv .art-main,.sadv .fc{animation:none}}
/* card buttons */
.sadv .acts{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}
.sadv .bt.sm{padding:10px 16px;font-size:13.5px;border-radius:12px;border:0;cursor:pointer;font-family:inherit}
.sadv .bt.y{background:var(--y);color:var(--k)}.sadv .bt.y:hover{background:var(--yd)}
.sadv .bt.ol{background:#fff;color:var(--k);box-shadow:inset 0 0 0 1.5px var(--ln)}.sadv .bt.ol:hover{box-shadow:inset 0 0 0 1.5px var(--k)}
.sadv button.bt{border:0;cursor:pointer;font-family:inherit}
.sadv .pr b:empty{display:none}
/* pop-ups */
.sadv-md{position:fixed;inset:0;z-index:99990;background:rgba(15,15,12,.5);display:flex;align-items:center;justify-content:center;padding:18px;opacity:0;pointer-events:none;transition:opacity .18s;font-family:Inter,"Segoe UI",-apple-system,Roboto,Arial,sans-serif;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.sadv-md.on{opacity:1;pointer-events:auto}
.sadv-md .box{background:#fff;border-radius:28px;width:min(520px,100%);max-height:calc(100vh - 36px);overflow:auto;padding:28px;position:relative;transform:translateY(10px) scale(.98);transition:transform .2s;scrollbar-width:none;color:#1c1c1c}
.sadv-md .box::-webkit-scrollbar{display:none}
.sadv-md.on .box{transform:none}
.sadv-md.wide .box{width:min(860px,100%)}
.sadv-md h3{margin:0 0 6px;font-size:24px;font-weight:800;letter-spacing:-.02em;color:#0a0a0a}
.sadv-md .sub{color:#6a6a6a;margin:0 0 18px;font-size:14.5px}
.sadv-md .x{position:absolute;right:16px;top:16px;width:40px;height:40px;min-width:0;min-height:0;padding:0!important;margin:0;border-radius:50%;border:0;background:#f4f4f1;cursor:pointer;display:grid!important;place-items:center;line-height:0;color:#0a0a0a;box-shadow:none;outline:0;transition:background .2s,transform .2s;z-index:2}
.sadv-md .x svg{width:16px;height:16px;display:block;pointer-events:none}
.sadv-md .x:hover{background:#ffdd00;transform:rotate(90deg)}
.sadv-md .x:focus-visible{box-shadow:0 0 0 3px rgba(255,221,0,.6)}
.sadv-md .acts{display:flex;gap:8px;flex-wrap:wrap}
.sadv-md .bt{display:inline-flex;align-items:center;gap:8px;padding:12px 20px;border-radius:12px;border:0;cursor:pointer;font:700 14px/1.2 inherit;font-family:inherit;background:#ffdd00;color:#0a0a0a;transition:transform .2s,background .2s}
.sadv-md .bt:hover{transform:translateY(-2px);background:#f2cf00}
.sadv-md label{display:block;margin-bottom:12px}
.sadv-md label span{display:block;font-size:13px;font-weight:600;margin-bottom:6px}
.sadv-md input,.sadv-md textarea,.sadv-md select{width:100%;box-sizing:border-box;border:1px solid transparent;background:#f4f4f1;border-radius:14px;padding:12px 15px!important;font:inherit;font-size:15px;line-height:1.5!important;height:auto!important;min-height:50px;margin:0;color:#1c1c1c;outline:0;caret-color:#f2bf00;transition:border-color .2s,box-shadow .2s,background .2s;resize:none;scrollbar-width:none}
.sadv-md select{-webkit-appearance:none;appearance:none;padding-right:42px!important;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%230a0a0a' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 16px center;cursor:pointer;text-overflow:ellipsis}
.sadv-md textarea{min-height:110px}
.sadv-md .sa-sel-b{min-height:50px;padding:12px 16px 12px 15px;border:1px solid transparent;background:#f4f4f1;font-size:15px;line-height:1.5}
.sadv-md .sa-sel.open .sa-sel-b,.sadv-md .sa-sel-b:focus-visible{background:#fff;border-color:#f2bf00;box-shadow:0 0 0 3px rgba(255,221,0,.5)}
.sadv-md .sa-sel-b svg{color:#0a0a0a}
.sadv-md input:focus,.sadv-md textarea:focus,.sadv-md select:focus{border-color:#f2bf00;background:#fff;box-shadow:0 0 0 3px rgba(255,221,0,.5)}
.sadv-md .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.sadv-md .send{width:100%;padding:15px;line-height:1.3;height:auto;border:0;border-radius:14px;background:#0a0a0a;color:#fff;font:700 15px inherit;font-family:inherit;cursor:pointer;margin-top:4px}
.sadv-md .send[disabled]{opacity:.6}
.sadv-md .send,.sadv-md .bt,.sadv button.bt{font-size:15px!important;line-height:1.3!important;height:auto!important;min-height:0;text-transform:none;letter-spacing:0}
.sadv .bt.sm,.sadv-md .bt{font-size:13.5px!important}
.sadv-md .er{color:#c0392b;font-size:13.5px;margin:4px 0 8px}
.sadv-md .ok{text-align:center;padding:10px 0}
.sadv-md .ok i{display:grid;place-items:center;width:64px;height:64px;border-radius:50%;background:#ffdd00;margin:0 auto 14px;font-style:normal;font-size:28px}
.sadv-md .hp{position:absolute;left:-9999px}
/* live preview: a page that scrolls to the spot, which then glows */
.pvw{background:#eceae4;border-radius:20px;padding:14px;position:relative}
.pvw .bar{display:flex;gap:6px;align-items:center;margin-bottom:10px}
.pvw .bar i{width:10px;height:10px;border-radius:50%;background:#d6d4cc}
.pvw .bar em{flex:1;margin-left:8px;height:22px;border-radius:11px;background:#fff;font-style:normal;font-size:11px;color:#8a8a84;display:flex;align-items:center;padding:0 12px}
.pvw .scr{background:#f6f6f4;border-radius:14px;height:min(52vh,420px);overflow:hidden;position:relative}
.pvw .pg{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}
.pvw .pg svg{display:block;width:100%;height:auto}
.pvw .pg svg [fill="#ffdd00"],.pvw .pg svg [stroke="#ffdd00"]{animation:pv-glow 1.4s ease-in-out infinite}
.pvw .scr .tag{position:absolute;left:0;top:0;opacity:0;white-space:nowrap;pointer-events:none;background:#0a0a0a;color:#fff;border-radius:999px;padding:8px 14px;font-size:12.5px;font-weight:700;display:flex;gap:8px;align-items:center;box-shadow:0 10px 26px rgba(0,0,0,.25);}
.pvw .tag b{width:10px;height:10px;border-radius:50%;background:#ffdd00;display:inline-block;animation:pv-dot 1.4s ease-in-out infinite}
@keyframes pv-glow{0%,100%{opacity:1}50%{opacity:.45}}
@keyframes pv-dot{0%,100%{box-shadow:0 0 0 0 rgba(255,221,0,.7)}50%{box-shadow:0 0 0 8px rgba(255,221,0,0)}}
@media(max-width:560px){.pvw .scr{height:min(44vh,300px)}.sadv-md .two{grid-template-columns:1fr}.sadv-md .box{padding:22px;border-radius:22px}.sadv .fc{width:118px}.sadv .fc .fph{height:58px}.sadv .fc0{left:-6px}.sadv .fc1{right:-4px}}
@media(max-width:860px){.sadv .hero{grid-template-columns:1fr}.sadv .hero .art{max-width:440px;margin:20px auto 30px;width:100%}.sadv .steps{grid-template-columns:1fr}}
@media(max-width:560px){.sadv{padding:14px 14px 60px}.sadv .hero{border-radius:24px}.sadv .grid{grid-template-columns:1fr}.sadv .bts{flex-direction:column;align-items:stretch}.sadv .bts .bt{width:100%}.sadv .cta .bts{width:100%}}
.sw-info {--umc-h-sticky:72px;color:#141414;background:#fff;overflow-wrap:anywhere}
.sw-info [hidden]{display:none!important}
.sw-info :is(button,select,input,textarea){font-family:inherit}
.sw-info :is(a,button,summary){cursor:pointer}
.sw-info :is(.ip,.hp,.sadv,.sadv-md){font-family:SWInfo,Inter,-apple-system,"Segoe UI",Arial,sans-serif}
.sw-info [id]{scroll-margin-top:78px}
.sw-info :is(.ip-btn,.hp-btn,.bt){white-space:normal;max-width:100%;text-align:center}
.sw-info[lang=ne] :is(h1,h2,h3,b,.ip-eb,.hp-eb){line-height:1.35;letter-spacing:normal}
.sw-info .sadv-md{box-sizing:border-box;top:66px}
.sw-info .sadv-md .box{box-sizing:border-box;max-height:calc(100dvh - 106px)}
.sw-info .pvw .pg{position:static;width:100%}
.sw-info .pvw .scr{height:auto;max-height:48vh;overflow:auto}
.sw-info .ip-form,.sw-info .hp-faq,.sw-info .ip-doc,.sw-info .ip-f,.sw-info .hp-find{min-width:0}
.sw-info .ip-form select{min-width:0}
@media(max-width:400px){.sw-info .ip-btn,.sw-info .hp-btn{padding:0 14px}}
`;
