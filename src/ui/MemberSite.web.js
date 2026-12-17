import React, {useEffect, useRef, useState} from 'react';
import {View, ActivityIndicator} from 'react-native';
import {useApp} from '../state';
import {currentSession, request} from '../api';
import {follow} from '../links';
import {t} from '../i18n';
import TopBar, {TopBtn, useTopGap} from './TopBar';
import {useBottomGap, T} from './index';

export default function MemberSite({children,navigation,section,active=true,back=true,title}) {
  const app=useApp();
  const {token,lang,memberOptions}=app;
  const latest=useRef(app);
  latest.current=app;
  const frame=useRef(null), port=useRef(null);
  const top=useTopGap(0), bottom=useBottomGap(0);
  const [failed,fail]=useState(false);
  const ready=!!memberOptions?.i18n && !!token;
  const url='./member/index.html#'+section;
  useEffect(()=>{
    if (!ready) return;
    let open=true;
    const timer=setTimeout(()=>{ if (!port.current) fail(true); },8000);
    function receive(e) {
      if (e.source!==frame.current?.contentWindow || e.origin!=='null' || e.data!=='sajilo-member-ready' || !e.ports[0] || port.current) return;
      const channel=port.current=e.ports[0];
      channel.onmessage=async event=>{
        if (!open || !currentSession(token)) return;
        const {path,method,multipart,body,id,locate,link,signout}=event.data;
        try {
          if (link) {
            if (/^(https?:|tel:|mailto:)/i.test(link)) follow(navigation,link);
            channel.postMessage({id}); return;
          }
          if (signout) { latest.current.signOut(); return; }
          if (locate) {
            navigator.geolocation.getCurrentPosition(p=>channel.postMessage({id,result:[p.coords.latitude,p.coords.longitude]}),
              err=>channel.postMessage({id,error:err.code===1?'denied':'fail'}),{timeout:15000});
            return;
          }
          if (!['GET','POST','DELETE'].includes(method) || !/^(me(\/[a-z0-9_-]+)*|map\/places)(\?[^#]*)?$/i.test(path)) throw Error('Invalid request');
          const payload=multipart ? new FormData() : body;
          if (multipart) for (const [name,value] of body) payload.append(name,value);
          const result=await request(method,'/'+path,{body:payload,timeout:multipart?90000:25000});
          if (!currentSession(token)) return;
          if (method!=='GET') {
            if (/^me\/ads(\/|$)/.test(path)) latest.current.adsChanged(result.row);
            if (path==='me/profile') latest.current.refreshMe(true,result.me);
            if (path==='me/saved') latest.current.syncSaved();
          }
          if (open) channel.postMessage({id,result});
        } catch(err) { if (open) channel.postMessage({id,error:err.message}); }
      };
      const options={...memberOptions, me:latest.current.me?.me || memberOptions.me,boot:{}};
      channel.postMessage({options,lang,active});
      fetch('./info/inter-latin.woff').then(r=>r.arrayBuffer()).then(font=>{
        if(open) channel.postMessage({font},[font]);
      }).catch(()=>{});
    }
    window.addEventListener('message',receive);
    frame.current.src=url;
    return ()=>{ open=false; clearTimeout(timer); window.removeEventListener('message',receive); port.current?.close(); port.current=null; };
  },[ready,token,lang,url]);
  useEffect(()=>{ port.current?.postMessage({active}); },[active]);
  if (!token || failed || memberOptions===false) return children;
  return <View style={{flex:1,paddingTop:top,paddingBottom:back?0:bottom,backgroundColor:'#f6f5f1'}}>
    <TopBar>
      {back && <TopBtn name="back" label={t('Back')} onPress={()=>navigation.goBack()} />}
      <T w="b" size={18} color="#141414">{title}</T>
    </TopBar>
    {ready ? <iframe title={title} ref={frame} sandbox="allow-scripts allow-forms allow-modals" style={{flex:1,width:'100%',border:0}} /> : <ActivityIndicator color="#141414" />}
  </View>;
}
