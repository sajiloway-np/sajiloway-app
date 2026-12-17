import {goTab} from '../nav';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { C } from '../theme';
import { t } from '../i18n';
import { currentSession, get, post, del } from '../api';
import { useApp } from '../state';
import { Button, T, toast } from '../ui';
import { Field, MemberPage, Panel, PlaceOrCategory, photos, upload } from '../ui/Member';

export default function Account({ navigation, route }) {
  const { me, token,lang } = useApp();
  const { section } = route.params;
  const title = section==='help' ? (lang==='ne'?'सहायता अनुरोध':'Support requests') : section === 'overview' ? (lang==='ne'?'मेरो खाता':'My account') : t(({ profile: 'Profile', ads: 'My ads', devices: 'Devices signed in', chat: 'Messages' })[section]);
  return <MemberPage navigation={navigation} title={title}>
    {token && me?.me && (section === 'overview' ? <Overview navigation={navigation}/> : section === 'profile'
      ? <Profile key={me.me.id} person={me.me} navigation={navigation} />
      : <Records key={me.me.id} navigation={navigation} params={route.params} />)}
  </MemberPage>;
}

function Overview({navigation}) {
  const {me, lang, saved, refreshMe} = useApp();
  const person = me.me, counts = me.counts || {};
  const ne = lang==='ne';
  const open = section => navigation.push('Account',{section});
  useEffect(()=>{ refreshMe(); },[refreshMe]);
  const links = [
    ['ads', t('My ads'),counts.all ?? counts.publish ?? 0],
    ['saved',t('Saved ads'),saved.length],
    ['chat',t('Messages'),counts.unread || 0],
    ['profile',t('Profile')], ['devices',t('Devices signed in')],
    ['help',ne?'सहायता अनुरोध':'Support requests']
  ];
  return <View testID="native-account" style={{gap:16}}>
    <View style={{backgroundColor:C.y,padding:20,borderRadius:24,gap:14}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
        {person.avatar ? <Image source={{uri:person.avatar}} style={{width:54,height:54,borderRadius:27}} contentFit="cover"/> : null}
        <View style={{flex:1}}>
          <T color="#141414" size={21} w="b">{person.name}</T>
          <T color="#353423" size={13}>{person.email || person.phone}</T>
        </View>
      </View>
      <Button kind="dk" title={t('Post a free ad')} icon="plus" onPress={()=>goTab('post')}/>
    </View>
    <Panel>
      {links.map(([key,label,count])=><Pressable key={key} accessibilityRole="button" accessibilityLabel={label}
        onPress={()=>key==='saved'?goTab('saved'):open(key)}
        style={{flexDirection:'row',alignItems:'center',minHeight:43,gap:12,borderBottomColor:C.line,borderBottomWidth:key==='help'?0:1}}>
        <T w="s" style={{flex:1}}>{label}</T>
        {count!==undefined && <T w="b" size={14}>{String(count)}</T>}
        <T color={C.g} size={20}>›</T>
      </Pressable>)}
    </Panel>
    <Panel title={ne?'विज्ञापन स्थिति':'Ad activity'}>
      {[[ne?'सक्रिय':'Live',counts.publish],[ne?'समीक्षामा':'Awaiting approval',counts.pending],[ne?'मस्यौदा':'Drafts',counts.draft],[ne?'बिक्री भयो':'Sold',counts.sold],[ne?'३० दिनका भ्यू':'Views in 30 days',counts.views]].map(([label,value])=>
        <View key={label} style={{flexDirection:'row',justifyContent:'space-between'}}><T color={C.g}>{label}</T><T w="b">{value || 0}</T></View>)}
    </Panel>
  </View>;
}

function Profile({ person, navigation }) {
  const { lang, refreshMe, token } = useApp();
  const [edits, set] = useState({});
  const [avatar, choose] = useState(null);
  const [busy, wait] = useState(false);
  const [error, fail] = useState('');
  const ne = lang === 'ne';
  const data = { ...person, ...edits };
  const change = key => v => set(prev => ({ ...prev, [key]: v }));
  const field = (key, label, props) => <Field label={label} value={data[key] || ''} onChangeText={change(key)} {...props} />;
  const save = async () => {
    if (busy) return;
    wait(true); fail('');
    try {
      const { name, phone, whatsapp, about, loc } = data;
      const body = { name, phone, whatsapp, about, loc };
      if (data.email!==person.email) { body.email=data.email; body.current=data.current; }
      if (avatar) body.avatar = (await upload(avatar)).id;
      if (!currentSession(token)) return;
      const result = await post('/me/profile', body);
      if (!currentSession(token)) return;
      if (!result?.me) throw new Error(t('Something went wrong. Please try again.'));
      refreshMe(true, result.me);
      toast(result.msg);
      navigation.goBack();
    } catch (e) { fail(e.message); }
    finally { wait(false); }
  };
  return <Panel>
    <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: C.y, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }}>
        {avatar || person.avatar ? <Image source={{ uri: avatar?.uri || person.avatar }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <T w="b" color="#141414">{person.initials}</T>}
      </View>
      <Button full={false} small kind="g" title={ne ? 'फोटो बदल्नुहोस्' : 'Change photo'} onPress={async () => {
        try { const [a] = await photos(); if (a) choose(a); } catch (e) { fail(e.message); }
      }} />
    </View>
        {field('email',ne?'इमेल':'Email',{autoCapitalize:'none',keyboardType:'email-address'})}
    {data.email!==person.email && field('current',ne?'हालको पासवर्ड':'Current password',{secureTextEntry:true})}
    {field('name', ne ? 'पूरा नाम' : 'Full name')}
    {field('phone', ne ? 'फोन' : 'Phone', { keyboardType: 'phone-pad' })}
    {field('whatsapp', 'WhatsApp', { keyboardType: 'phone-pad' })}
    <PlaceOrCategory value={data.loc} onChange={change('loc')} />
    {field('about', ne ? 'मेरो बारेमा' : 'About me', { multiline: true })}
    {!!error && <T color={C.red}>{error}</T>}
    <Button busy={busy} title={ne ? 'सुरक्षित गर्नुहोस्' : 'Save profile'} onPress={save} />
  </Panel>;
}

function Records({ navigation, params }) {
  const { section, thread, listing } = params;
  const { lang, me, refreshMe, adsVersion, adsChanged, token } = useApp();
  const ne = lang === 'ne';
  const [page, move] = useState(1);
  const [data, show] = useState(null);
  const [version, reload] = useState(0);
  const [body, write] = useState('');
  const [busy, wait] = useState(false);
  const [error, fail] = useState('');
  const [confirm, ask] = useState(null);
  const act = async () => {
    if (!confirm || busy || !currentSession(token)) return;
    wait(true); fail('');
    try {
      const result = await (confirm.remove ? del(confirm.url) : post(confirm.url,confirm.payload || {}));
      if(!currentSession(token)) return;
      if(section==='ads') adsChanged(result.row);
      if(section==='help') write('');
      toast(result.msg); ask(null); reload(n=>n+1);
    } catch(e) { fail(e.message); }
    finally {wait(false);}
  };
  const action = (label,url,remove=false,payload) => confirm?.url===url ?
    <View style={{gap:8}}>
      <T w="s">{label}?</T>
      <Button small title={ne?'पुष्टि गर्नुहोस्':'Confirm'} busy={busy} onPress={act}/>
      <Button small kind="g" title={t('Cancel')} disabled={busy} onPress={()=>ask(null)}/>
    </View> : <Button small kind="g" title={label} disabled={busy} onPress={()=>ask({url,remove,payload})}/>;
  const path = listing ? '/me/chats/ad/' + listing : thread ? '/me/chats/' + thread : '/me/' + (section === 'chat' ? 'chats' : section);
  useEffect(() => {
    let live = true;
    fail('');
    get(path, { page }).then(r => { if (live) show(r); }).catch(e => { if (live) fail(e.message); });
    return () => { live = false; };
  }, [path, page, version, lang,adsVersion]);
  const send = async () => {
    if (!body.trim() || busy) return;
    wait(true); fail('');
    try {
      const id = data.chat?.id || thread;
      await post('/me/chats' + (id ? '/' + id : ''), id ? { body } : { body, listing_id: listing });
      write(''); reload(v => v + 1); refreshMe(true);
    } catch (e) { fail(e.message); }
    finally { wait(false); }
  };
  const initial = section === 'ads' ? me.recent : section === 'chat' ? me.chats : [];
  const rows = data?.rows || (page === 1 ? initial : []) || [];
  return <>
    {section==='help' && <Panel title={ne?'सहायता लिनुहोस्':'Ask for help'}>
      <Field multiline label={ne?'सन्देश':'Message'} value={body} onChangeText={v=>{write(v);ask(null);}}/>
      {body.trim().length>=10 ? action(ne?'पठाउनुहोस्':'Send request','/me/help',false,{topic:'other',message:body.trim()}) : <T size={13} color={C.g}>{ne?'कम्तीमा १० अक्षर':'Enter at least 10 characters.'}</T>}
    </Panel>}
    {section === 'ads' && <Button title={t('Post a free ad')} icon="plus" onPress={() => navigation.push('PostAd')} />}
    {!!(thread || listing) ? <Panel title={params.title}>
      {data?.msgs?.map(m => <View key={m.id} style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', backgroundColor: m.mine ? C.ySoft : C.soft, maxWidth: '90%', borderRadius: 14, padding: 12 }}>
        <T>{m.body}</T><T size={11} color={C.g}>{m.day} · {m.time}</T>
      </View>)}
      {data?.own ? <T>{ne ? 'यो तपाईंको आफ्नै विज्ञापन हो।' : 'This is your own ad.'}</T> : <>
        <Field label={ne ? 'सन्देश' : 'Message'} value={body} onChangeText={write} multiline />
        <Button disabled={!data || !body.trim()} busy={busy} title={ne ? 'पठाउनुहोस्' : 'Send'} onPress={send} />
      </>}
    </Panel> : <>
      {rows.map(r => <Panel key={r.id}>
        {section==='help' ? <><T>{r.msg}</T><T size={12} color={C.g}>{r.sl} · {r.when}</T></> : section === 'devices' ? <>
          <T w="b">{r.name}{r.me ? (ne ? ' · यो उपकरण' : ' · This device') : ''}</T><T color={C.g}>{[r.place,r.since].filter(Boolean).join(' · ')}</T>
          {!r.me && action(t('Sign out'),'/me/devices/'+r.id,true)}
        </> : section === 'chat' ? <Pressable onPress={() => navigation.push('Account', { section, thread: r.id, title: r.other?.name })}>
          <T w="b">{r.other?.name} {r.unread ? '(' + r.unread + ')' : ''}</T><T lines={2}>{r.last}</T><T color={C.g} size={12}>{r.when}</T>
        </Pressable> : <>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {!!r.img && <Image source={{ uri:r.img }} style={{ width: 78, height: 72, borderRadius: 14 }} contentFit="cover" />}
            <View style={{ flex: 1, gap: 4 }}><T w="b">{r.t}</T><T>{r.p}</T><T size={12} color={C.g}>{r.sl} · {r.date}</T></View>
          </View>
          {!!r.reason && <T color={C.red}>{r.reason}</T>}
          {r.status === 'publish' && <Button small kind="g" title={ne ? 'विज्ञापन हेर्नुहोस्' : 'View ad'} onPress={() => navigation.push('Ad', { id: r.id })} />}
          {!r.sold && <Button small title={r.status==='draft' ? (ne ? 'जारी राख्नुहोस्' : 'Continue draft') : (ne?'सम्पादन':'Edit ad')} onPress={() => navigation.push('PostAd', { draft: r.id })} />}
          {r.status==='publish' && !r.sold && action(ne?'बिक्री भयो':'Mark as sold','/me/ads/'+r.id+'/sold')}
          {r.status==='publish' && action(ne?'अफलाइन राख्नुहोस्':'Take offline','/me/ads/'+r.id+'/offline')}
          {action(ne?'विज्ञापन हटाउनुहोस्':'Delete ad','/me/ads/'+r.id,true)}
        </>}
      </Panel>)}
      {data && !rows.length && <T center>{ne ? 'अहिले केही छैन।' : 'Nothing here yet.'}</T>}
      {page > 1 && <Button kind="g" title={t('Back')} onPress={() => { show(null); move(page-1); }} />}
      {(data?.more || page < data?.pages) && <Button title={ne ? 'अर्को' : 'Next'} onPress={() => { show(null); move(page+1); }} />}
    </>}
    {!!error && <T color={C.red}>{error}</T>}
    <Button small kind="g" title={ne ? 'ताजा गर्नुहोस्' : 'Refresh'} onPress={() => { reload(v => v + 1); refreshMe(true); }} />
  </>;
}
