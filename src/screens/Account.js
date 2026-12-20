import MyAds from './MyAds';
import {goTab} from '../nav';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Pressable from '../ui/Pressable';
import { Image } from 'expo-image';
import { C } from '../theme';
import { t } from '../i18n';
import { currentSession, get, post, del } from '../api';
import { useApp, useAccountBadges } from '../state';
import { Button, Choices, Skel, T, toast } from '../ui';
import { Field, MemberPage, Panel, PlaceOrCategory, photos, upload } from '../ui/Member';
import { useNativeConfirmation } from '../ui/systemDialogs';

export default function Account({ navigation, route, active }) {
  const { me, token, lang } = useApp();
  const ne = lang === 'ne';
  const titles = {
    overview: ne ? 'मेरो खाता' : 'My account',
    profile: t('Profile'),
    ads: t('My ads'),
    devices: t('Devices signed in'),
    chat: t('Messages'),
    password: ne ? 'पासवर्ड बदल्नुहोस्' : 'Change password',
    comments: ne ? 'टिप्पणी' : 'Comments',
    help: ne ? 'सहायता अनुरोध' : 'Support requests',
  };
  const requested = route.params?.section;
  const section = Object.keys(titles).includes(requested) ? requested : 'overview';
  const title = titles[section];
  useAccountBadges(active && section === 'overview');
  if (token && me?.me) {
    if (section==='ads') return <MyAds key={me.me.id} navigation={navigation}/>;
    if (!['overview','password','profile'].includes(section))
      return <Records key={me.me.id} title={title} navigation={navigation} params={route.params}/>;
  }
  return <MemberPage navigation={navigation} title={title}>
    {token && me?.me && (section==='password' ? <Password key={me.me.id} person={me.me} navigation={navigation}/> : section === 'overview' ? <Overview navigation={navigation}/> : <Profile key={me.me.id} person={me.me} navigation={navigation} />)}
  </MemberPage>;
}

function Overview({navigation}) {
  const {me, lang, totals, refreshMe} = useApp();
  const person = me.me, counts = me.counts || {};
  const ne = lang==='ne';
  const open = section => navigation.push('Account',{section});
  useEffect(()=>{ refreshMe(); },[refreshMe]);
  const links = [
    ['ads', t('My ads'),totals.ads],
    ['saved',t('Saved ads'),totals.saved],
    ['chat',t('Messages'),totals.unread],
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
        accessibilityValue={count === undefined ? undefined : { text: String(count ?? '–') }}
        onPress={()=>key==='saved'?goTab('saved'):open(key)}
        style={{flexDirection:'row',alignItems:'center',minHeight:43,gap:12,borderBottomColor:C.line,borderBottomWidth:key==='help'?0:1}}>
        <T w="s" style={{flex:1}}>{label}</T>
        {count!==undefined && <T w="b" size={14}>{String(count ?? '–')}</T>}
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
    <Button kind="g" title={ne?'पासवर्ड बदल्नुहोस्':'Change password'} onPress={()=>navigation.push('Account',{section:'password'})}/>
  </Panel>;
}

function Password({person,navigation}) {
  const {token,lang,refreshMe} = useApp();
  const ne=lang==='ne';
  const [current,setCurrent]=useState('');
  const [password,setPassword]=useState('');
  const [repeat,setRepeat]=useState('');
  const [error,fail]=useState('');
  const [busy,wait]=useState(false);
  const needsCurrent=person.pwSet!==false;
  async function save() {
    if (busy || !currentSession(token)) return;
    if (needsCurrent && !current) return fail(ne?'हालको पासवर्ड राख्नुहोस्।':'Enter your current password.');
    if (password.length<8) return fail(ne?'कम्तीमा ८ अक्षर राख्नुहोस्।':'Use at least 8 characters.');
    if (password!==repeat) return fail(ne?'पासवर्ड मिलेन।':'Passwords do not match.');
    wait(true); fail('');
    try {
      const result=await post('/me/password',{current,password});
      if(!currentSession(token)) return;
      setCurrent(''); setPassword(''); setRepeat('');
      refreshMe(true);
      toast(result.msg);
      if(navigation.isFocused?.()!==false) navigation.goBack();
    } catch(e){ fail(e.message); }
    finally {wait(false);}
  }
  const secure={secureTextEntry:true,autoCapitalize:'none',autoCorrect:false};
  return <Panel>
    {needsCurrent && <Field {...secure} autoComplete="current-password" label={ne?'हालको पासवर्ड':'Current password'} value={current} onChangeText={setCurrent}/>}
    <Field {...secure} autoComplete="new-password" label={ne?'नयाँ पासवर्ड':'New password'} placeholder={ne?'कम्तीमा ८ अक्षर':'At least 8 characters'} value={password} onChangeText={setPassword}/>
    <Field {...secure} autoComplete="new-password" label={ne?'पासवर्ड फेरि राख्नुहोस्':'Confirm new password'} value={repeat} onChangeText={setRepeat}/>
    {!!error && <T accessibilityRole="alert" color={C.red}>{error}</T>}
    <Button busy={busy} title={ne?'सुरक्षित गर्नुहोस्':'Save password'} onPress={save}/>
  </Panel>;
}

function SupportForm({onSent}) {
  const {memberOptions, token, lang} = useApp();
  const ne = lang==='ne';
  const defaults = [
    ['ad',ne?'मेरो विज्ञापन / स्वीकृति':'My ad / approval'],
    ['account',ne?'मेरो खाता':'My account'],
    ['report',ne?'समस्या वा प्रयोगकर्ताको रिपोर्ट':'Report a problem or a user'],
    ['promote',ne?'विशेष विज्ञापन / प्रचार':'Featuring / advertising'],
    ['other',ne?'अन्य':'Something else']
  ];
  const topics = memberOptions?.helpTopics?.length ? memberOptions.helpTopics : defaults;
  const [choice,choose] = useState('ad');
  const topic = topics.some(([key])=>key===choice) ? choice : topics[0][0];
  const [message, type] = useState('');
  const [error,fail] = useState('');
  const [busy,wait] = useState(false);
  const sending = useRef(false);
  const length = Array.from(message.trim()).length;
  const valid = length>=10 && length<=3000;
  async function sendRequest() {
    if (!valid || sending.current || !currentSession(token)) return;
    sending.current=true;
    wait(true); fail('');
    try {
      const result = await post('/me/help',{topic,message:message.trim()});
      if (!currentSession(token)) return;
      if (!result?.msg) throw new Error(t('Something went wrong. Please try again.'));
      toast(result.msg);
      type('');
      onSent();
    } catch(e) { fail(e.message); }
    finally { sending.current=false; wait(false); }
  }
  return <Panel title={ne?'सहायता लिनुहोस्':'Ask for help'}>
    <T w="s" size={13}>{ne?'विषय':'Topic'}</T>
    <Choices value={topic} onChange={key => { if (!busy) choose(key); }}
      items={topics.map(([value, label]) => ({ value, label }))} />
    <Field required testID="support-message" multiline editable={!busy} maxLength={3000}
      label={ne?'सन्देश':'Message'} value={message} onChangeText={v=>{type(v);fail('');}}/>
    <View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}>
      <T size={12} color={length>0 && !valid?C.red:C.g}>{ne?'कम्तीमा १० अक्षर':'At least 10 characters'}</T>
      <T size={12} color={C.g}>{length} / 3000</T>
    </View>
    {!!error && <T color={C.red} accessibilityRole="alert">{error}</T>}
    <Button testID="support-send" title={ne?'अनुरोध पठाउनुहोस्':'Send request'} busy={busy}
      disabled={!valid} onPress={sendRequest}/>
  </Panel>;
}

function RecordsSkeleton({ conversation }) {
  return <View testID="account-skeleton" accessibilityState={{busy:true}} style={{gap:16}}>
    {conversation ? <Panel>
      {[54,68,44,64].map((w,i)=><Skel key={w} h={54} r={14} w={`${w}%`} style={{alignSelf:i%2?'flex-end':'flex-start'}}/>)}
    </Panel> : [0,1,2].map(i=><Panel key={i}>
      <View style={{flexDirection:'row',gap:12,alignItems:'center'}}>
        <View style={{flex:1,gap:10}}>
          <Skel w={i%2?'58%':'72%'} h={16}/><Skel w="45%" h={13}/><Skel w="62%" h={11}/>
        </View>
      </View>
    </Panel>)}
  </View>;
}

function Records({ navigation, params, title }) {
  const { section, thread, listing } = params;
  const { lang, me, refreshMe, refreshBadges, updateCounts, refreshOptions, token } = useApp();
  const ne = lang === 'ne';
  const [page, move] = useState(1);
  const [result, show] = useState(null);
  const [settled, complete] = useState(null);
  const [version, reload] = useState(0);
  const [body, write] = useState('');
  const [busy, wait] = useState(false);
  const path = section==='comments' ? '/items/'+params.ad+'/comments' : listing ? '/me/chats/ad/' + listing : thread ? '/me/chats/' + thread : '/me/' + (section === 'chat' ? 'chats' : section);
  const key = JSON.stringify([path,page,lang]);
  const data = result?.key === key ? result.value : null;
  const requestKey = version + key;
  const loading = settled?.key !== requestKey;
  const error = !loading && settled.error;
  const fail = message => complete({key:requestKey, error:message});
  const [confirm, ask] = useState(null);
  const act = async () => {
    if (!confirm || busy || !currentSession(token)) return;
    wait(true); fail('');
    try {
      const result = await (confirm.remove ? del(confirm.url) : post(confirm.url,confirm.payload || {}));
      if(!currentSession(token)) return;
      if(section==='comments') write('');
      toast(result.msg); ask(null); reload(n=>n+1);
    } catch(e) { fail(e.message); }
    finally {wait(false);}
  };
  const nativeConfirm = useNativeConfirmation(confirm, act, () => ask(null));
  const action = (label,url,remove=false,payload) => !nativeConfirm && confirm?.url===url ?
    <View style={{gap:8}}>
      <T w="s">{label}?</T>
      <Button small title={ne?'पुष्टि गर्नुहोस्':'Confirm'} busy={busy} onPress={act}/>
      <Button small kind="g" title={t('Cancel')} disabled={busy} onPress={()=>ask(null)}/>
    </View> : <Button small kind="g" title={label} disabled={busy} onPress={()=>ask({
      url, remove, payload, question:label+'?', destructive:remove || payload?.do==='delete'
    })}/>;
  const read = useRef(null);
  const readRecords = useCallback(async () => {
    read.current?.abort();
    const request = read.current = new AbortController();
    try {
      const r = await get(path,{page},{fresh:true,signal:request.signal});
      if (request.signal.aborted || !currentSession(token)) return;
      if (!r) throw new Error(t('Something went wrong. Please try again.'));
      show({key, value:r});
      if (section==='chat') {
        if (Number.isInteger(r.unread)) updateCounts({unread:r.unread});
        else if (listing) refreshBadges();
      }
      complete({key:requestKey});
    } catch(e) {
      if (!request.signal.aborted) complete({key:requestKey, error:e.message});
    }
  }, [key,requestKey,path,page,section,listing,token,updateCounts,refreshBadges]);
  useEffect(() => {
    readRecords();
    return () => read.current?.abort();
  }, [readRecords]);
  const load = () => {
    complete(null);
    return readRecords();
  };
  const refresh = () => Promise.all([load(),refreshMe(true),section==='help' && refreshOptions()]);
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
  const initial = section === 'chat' ? me.chats : [];
  const rows = data?.rows || (page === 1 ? initial : []) || [];
  const conversation = !!(thread || listing);
  const placeholder = !data && !error && (conversation || !rows.length);
  return <MemberPage navigation={navigation} title={title} onRefresh={refresh}>
    {section==='help' && <>
      <SupportForm onSent={load}/>
      <T w="s" size={16}>{ne?'अघिल्ला अनुरोधहरू':'Request history'}</T>
    </>}
    {placeholder ? <RecordsSkeleton conversation={conversation} /> : conversation ? <Panel title={params.title}>
      {data?.msgs?.map(m => <View key={m.id} style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', backgroundColor: m.mine ? C.ySoft : C.soft, maxWidth: '90%', borderRadius: 14, padding: 12 }}>
        <T>{m.body}</T><T size={11} color={C.g}>{m.day} · {m.time}</T>
      </View>)}
      {data?.own ? <T>{ne ? 'यो तपाईंको आफ्नै विज्ञापन हो।' : 'This is your own ad.'}</T> : <>
        <Field label={ne ? 'सन्देश' : 'Message'} value={body} onChangeText={write} multiline />
        <Button disabled={!data || !body.trim()} busy={busy} title={ne ? 'पठाउनुहोस्' : 'Send'} onPress={send} />
      </>}
    </Panel> : <>
      {rows.map(r => <Panel key={r.id}>
        {section==='comments' ? <>
          <T w="b">{r.name}</T><T>{r.body}</T><T color={C.g} size={12}>{r.when}</T>
          {(r.mine||data?.owner) && action(ne?'टिप्पणी हटाउनुहोस्':'Delete comment','/me/comments/'+r.id,false,{do:'delete'})}
        </> : section==='help' ? <><T>{r.msg}</T><T size={12} color={C.g}>{r.sl} · {r.when}</T></> : section === 'devices' ? <>
          <T w="b">{r.name}{r.me ? (ne ? ' · यो उपकरण' : ' · This device') : ''}</T><T color={C.g}>{[r.place,r.since].filter(Boolean).join(' · ')}</T>
          {!r.me && action(t('Sign out'),'/me/devices/'+r.id,true)}
        </> : section === 'chat' ? <Pressable accessibilityRole="button" onPress={() => navigation.push('Account', { section, thread: r.id, title: r.other?.name })}>
          <T w="b">{r.other?.name} {r.unread ? '(' + r.unread + ')' : ''}</T><T lines={2}>{r.last}</T><T color={C.g} size={12}>{r.when}</T>
        </Pressable> : null}
      </Panel>)}
      {section==='comments' && data && <Panel>
        <Field multiline label={ne?'सार्वजनिक जवाफ':'Public reply'} maxLength={1000} value={body} onChangeText={v=>{ask(null);write(v);}}/>
        {body.trim().length>=2 && action(ne?'प्रकाशित गर्नुहोस्':'Post comment','/me/comments',false,{listing_id:params.ad,body:body.trim()})}
      </Panel>}
      {data && !loading && !rows.length && <T center>{ne ? 'अहिले केही छैन।' : 'Nothing here yet.'}</T>}
      {page > 1 && <Button back kind="g" title={t('Back')} onPress={() => { show(null); move(page-1); }} />}
      {(data?.more || page < data?.pages) && <Button title={ne ? 'अर्को' : 'Next'} onPress={() => { show(null); move(page+1); }} />}
    </>}
    {!!error && <T color={C.red}>{error}</T>}
    {!!error && <Button small kind="g" title={ne?'पुनः प्रयास':'Retry'} onPress={load}/>}
  </MemberPage>;
}
