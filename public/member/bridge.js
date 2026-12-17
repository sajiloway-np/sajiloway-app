// The isolated member UI never receives a bearer token or website cookie.
(() => {
  const channel = new MessageChannel(), port = channel.port1;
  const pending = new Map();
  let id = 0;
  window.memberRequest = data => new Promise((ok,fail) => {
    pending.set(++id,{ok,fail});
    port.postMessage({...data,id});
  });
  port.onmessage = ({data}) => {
    if ('active' in data) {
      window.memberActive = data.active;
      if (data.active && window.SA) window.dispatchEvent(new Event('member-refresh'));
    }
    if (data.font) {
      new FontFace('Inter',data.font,{weight:'400 800'}).load().then(f=>document.fonts.add(f)).catch(()=>{});
    }
    if (data.options && !window.SA) {
      const D = window.SA = data.options, I = D.i18n;
      document.documentElement.lang = data.lang;
      for (const [tab,label] of Object.entries({overview:I.overview,ads:I.myAds,post:I.postAd,chat:I.chat,saved:I.saved,help:I.help,profile:I.profile})) {
        const link = document.createElement('a');
        link.href='#'+tab; link.dataset.tab=tab; link.className='sa-pill'; link.textContent=label || tab;
        if (tab==='chat'||tab==='ads') {
          const badge=document.createElement('i');
          badge.hidden=true; badge.className='sa-badge'; badge.dataset.badge=tab==='ads'?'adsnote':'unread'; link.append(badge);
        }
        document.querySelector('.sa-nav').append(link);
      }
      if (window.UMC_NEAR) {
        window.UMC_NEAR.places = () => memberRequest({path:'map/places',method:'GET'}).then(r=>r.p);
        window.UMC_NEAR.where = () => memberRequest({locate:true});
      }
      const script=document.createElement('script');
      script.src='account.js'; document.body.append(script);
    }
    const task=pending.get(data.id);
    if (task) { pending.delete(data.id); if(data.error) task.fail(data.error); else task.ok(data.result); }
  };
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if (!a || a.getAttribute('href').startsWith('#') || e.defaultPrevented) return;
    e.preventDefault();
    memberRequest({link:a.href}).catch(()=>{});
  });
  window.parent.postMessage('sajilo-member-ready','*',[channel.port2]);
})();
