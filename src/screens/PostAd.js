import { useCategories } from '../data';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Pressable from '../ui/Pressable';
import { Image } from 'expo-image';
import { get, post, currentSession } from '../api';
import { useApp } from '../state';
import { C } from '../theme';
import { t } from '../i18n';
import { Button, Glass, Icon, Skel, T } from '../ui';
import { MemberPage, Field, Options, Panel, PlaceOrCategory, photos, upload } from '../ui/Member';
import DateField from '../ui/DateField';

// Blur only the individual controls so the gap between them stays clear.
/** @param {import('../ui').ButtonProps} props */
function PostingButton({ kind, ...props }) {
  const fill = { g: C.soft, dk: C.dk, y: C.y }[kind];
  return (
    <Glass intensity={40} tint={kind === 'dk' ? 'dark' : undefined}
      style={{ borderRadius: 22, overflow: 'hidden', flexShrink: 1, backgroundColor: 'transparent' }}>
      <Button small kind={kind} {...props} style={{
        minWidth: 96, paddingHorizontal: 14, backgroundColor: fill + 'd9',
        borderWidth: 1, borderColor: kind === 'g' ? C.k + '1a' : 'rgba(255,255,255,.24)',
      }} />
    </Glass>
  );
}

function PostingSkeleton() {
  return <View testID="posting-skeleton" accessibilityState={{ busy: true }} style={{ gap: 12 }}>
    <Skel w="56%" h={22} />
    <Skel w="90%" h={14} />
    <Skel w="78%" h={14} />
    <Skel w="40%" h={14} />
  </View>;
}

export default function PostAd({ navigation, route }) {
  const { me, token } = useApp();
  const [categoryAttempt, retryCategories] = useState(0);
  const back = route.name !== 'tab_post';
  const id = route.params?.draft;
  if (!token || !me?.me) return <MemberPage title={t('Post an ad')} navigation={navigation} back={back}/>;
  return <Editor key={[me.me.id,id,categoryAttempt].join(':')} user={me.me} navigation={navigation}
    id={id} back={back} onRetryCategories={() => retryCategories(n => n+1)}/>;
}

function Editor({ user, navigation, id, back, onRetryCategories }) {
  const scroll = useRef(null);
  const contentRef = useRef(null);
  const targets = useRef({});
  const inputs = useRef({});
  const [invalid, mark] = useState(null);
  useEffect(() => {
    if (!invalid) return;
    const key = invalid.key;
    const frame = requestAnimationFrame(() => {
      inputs.current[key]?.focus();
      targets.current[key]?.measureLayout(contentRef.current, (x,y) => scroll.current?.scrollTo({y:Math.max(0,y-8),animated:false}),()=>{});
    });
    return () => cancelAnimationFrame(frame);
  },[invalid]);
  function issue(at,key,message) {
    setStep(at);
    fail('');
    mark({key,message});
  }
  function target(key, child) {
    return <View collapsable={false} ref={el=>{ targets.current[key]=el; }} style={{gap:6}}>
      {child}
      {invalid?.key===key && <T size={14} color={C.red} accessibilityRole="alert">{invalid.message}</T>}
    </View>;
  }
  const { lang, adsChanged, token, memberOptions, refreshOptions, refreshMe, config } = useApp();
  const showMapLink = (config?.map?.on ?? true) && (config?.map?.link_post ?? memberOptions?.mapLink ?? true);
  const ne = lang === 'ne';
  const l = (en, np) => ne ? np : en;
  const empty = { listing_type: 'sale', price_type: 'fixed', location: user.loc || '' };
  const [form, set] = useState(empty);
  const [attrs, details] = useState({});
  const [attributes, schemaSet] = useState(null);
  const [images, pictures] = useState([]);
  const [busy, wait] = useState('');
  const [error, fail] = useState('');
  const [done, finish] = useState(null);
  const [ready, start] = useState(!id);
  const [schemaRetry, retrySchema] = useState(0);
  const [attempt, retry] = useState(0);
  const [parent, setParent] = useState(0);
  const [step, setStep] = useState(0);
  const [accepted, accept] = useState(false);
  const [promoted, setPromoted] = useState(false);
  const categories = useCategories();
  const labels = ne ? ['वर्ग','विवरण','मूल्य','फोटो','समीक्षा'] : ['Category','Details','Price','Photos','Review'];
  const limit = Number(memberOptions?.photos) || 20;
  const options = (key, defaults) => memberOptions?.opts?.[key]?.length ? Object.fromEntries(memberOptions.opts[key]) : defaults;
  const locked = useRef(false);
  const change = k => v => {
    if(invalid?.key===k) mark(null);
    set(old => ({ ...old, [k]: v }));
  };
  const field = (k,label,props) => target(k,<Field required={['title','content','price'].includes(k)} inputRef={el=>{inputs.current[k]=el;}} label={label} value={String(form[k] ?? '')} onChangeText={change(k)} {...props} />);
  useEffect(() => {
    if (!id) return;
    let live = true;
    get('/me/ads/' + id).then(d => {
      if (!live) return;
      if (!d?.fields) throw new Error(t('Something went wrong. Please try again.'));
      set({ ...d.fields, title: d.title, content: d.content });
      setPromoted(!!(d.row?.promo || d.row?.f || d.row?.so)); details(d.attrs || {}); pictures(d.images || []); start(true);
    }).catch(e => { if (live) fail(e.message); });
    return () => { live = false; };
  }, [id, attempt]);
  const schemaRead = useRef(null);
  // Keep the last valid attributes during a pull-to-refresh, but never show
  // fields from a different category, language or retry.
  const schemaKey = JSON.stringify([form.category, lang, schemaRetry]);
  const schema = attributes?.key === schemaKey ? attributes.value : null;
  const loadAttributes = useCallback(async (refresh = false, keepCurrent = false) => {
    schemaRead.current?.abort();
    if (!form.category) return;
    const request = schemaRead.current = new AbortController();
    try {
      const r = await get('/me/attrs', {cat:form.category}, {signal:request.signal, fresh:refresh});
      if (request.signal.aborted) return;
      if (!Array.isArray(r?.a)) throw new Error(t('Something went wrong. Please try again.'));
      if (r.t?.length) set(old => r.t.includes(old.listing_type) ? old : { ...old, listing_type: r.t[0] });
      schemaSet({key:schemaKey, value:r});
    } catch(e) {
      if (request.signal.aborted) return;
      if (keepCurrent) throw e;
      schemaSet({key:schemaKey, value:{error:e.message}});
    }
  }, [form.category, schemaKey]);
  useEffect(() => {
    loadAttributes();
    return () => schemaRead.current?.abort();
  }, [loadAttributes]);
  const types = { sale:l('For sale','बिक्री'), rent:l('For rent','भाडा'), wanted:l('Wanted','चाहियो'), service:l('Service','सेवा'), hiring:l('Hiring','कर्मचारी चाहियो'), seeking:l('Looking for work','काम खोज्दै'), course:l('Course','कोर्स'), event:l('Event','कार्यक्रम'), offer:l('Offer','अफर'), other:l('Other','अन्य') };
  const priced = !['free','contact','on_request'].includes(form.price_type);
  const visible = (schema?.a || []).filter(a => !a.w || a.w.in.includes(attrs[a.w.k]));
  const choices=(categories.list || []).filter(c=>+c.parent===parent);
  function selectCategory(v) {
    fail('');
    if(v!==form.category){ change('category')(v); details({}); schemaSet(null); }
    setParent(0);
  }
  function go(next) {
    fail('');
    mark(null);
    setStep(next);
    scroll.current?.scrollTo({y:0,animated:false});
  }
  function advance() {
    if (!form.category) return issue(0,'category',l('Choose a category.', 'वर्ग छान्नुहोस्।'));
    if (!schema || schema.error) return fail(schema?.error || l('Loading details…','विवरण लोड हुँदैछ…'));
    if (step === 1) {
      if ((form.title || '').trim().length < 4) return issue(1,'title',l('Enter at least 4 characters for the title.', 'शीर्षक कम्तीमा ४ अक्षरको हुनुपर्छ।'));
      if ((form.content || '').trim().length < 10) return issue(1,'content',l('Write at least 10 characters in the description.', 'विवरण कम्तीमा १० अक्षरको हुनुपर्छ।'));
    }
    if (step === 2) {
      if (priced && !/^\d+(\.\d+)?$/.test(String(form.price ?? '').trim())) return issue(2,'price',l('Enter a valid price.', 'सही मूल्य राख्नुहोस्।'));
      if (!Number(form.location)) return issue(2,'location',l('Choose a location.', 'स्थान छान्नुहोस्।'));
    }
    if (step === 3 && !images.length && !form.social_url?.trim()) return issue(3,'photos',l('Add at least one photo.', 'कम्तीमा एउटा फोटो थप्नुहोस्।'));
    go(step+1);
  }
  async function save(draft) {
    if (locked.current) return;
    if (!draft && memberOptions?.terms && !accepted) return issue(4,'terms',l('Accept the terms to continue.', 'अगाडि बढ्न सर्तहरू स्वीकार गर्नुहोस्।'));
    const title = (form.title || '').trim(), content = (form.content || '').trim();
    if (!form.category || title.length < 4) return issue(1,'title',l('Choose a category and enter a title of at least 4 characters.', 'वर्ग छानी कम्तीमा ४ अक्षरको शीर्षक राख्नुहोस्।'));
    if (!draft && content.length < 10) return issue(1,'content',l('Write at least 10 characters in the description.', 'विवरण कम्तीमा १० अक्षरको हुनुपर्छ।'));
    if (!draft && !images.length && !form.social_url?.trim()) return issue(3,'photos',l('Add at least one photo.', 'कम्तीमा एउटा फोटो थप्नुहोस्।'));
    if (!draft && priced && !/^\d+(\.\d+)?$/.test(String(form.price ?? '').trim())) return issue(2,'price',l('Enter a valid price.', 'सही मूल्य राख्नुहोस्।'));
    if (!draft && !user.phone) return issue(4,'phone',l('Add your phone number in Profile first.', 'पहिले प्रोफाइलमा फोन नम्बर थप्नुहोस्।'));
    locked.current = true;
    fail(''); wait(draft ? 'draft' : 'submit');
    try {
      const ids = [];
      for (const image of images) {
        if (!currentSession(token)) return;
        const saved = image.id ? image : await upload(image);
        if (!image.id) pictures(old => old.map(x => x === image ? saved : x));
        ids.push(saved.id);
      }
      if (!currentSession(token)) return;
      const { title: unusedTitle, content: unusedContent, ...adFields } = form;
      if (!showMapLink) Reflect.deleteProperty(adFields, 'map_url');
      const fields = priced ? adFields : { ...adFields, price: '', price_unit: '', price_discount: '' };
      const values = {};
      visible.forEach(a => { values[a.k] = a.v ?? a.lt?.[form.listing_type] ?? attrs[a.k] ?? ''; });
      const result = await post('/me/ads' + (id ? '/' + id : ''), {
        title, content, fields, images: ids, attrs: values, status: draft ? 'draft' : 'pending',
      });
      if (!currentSession(token)) return;
      if (!result?.id) throw new Error(t('Something went wrong. Please try again.'));
      finish(result); scroll.current?.scrollTo({ y: 0, animated: false }); adsChanged(result.row);
    } catch (e) {
      if (/Google Maps/i.test(e.message)) issue(2,'map_url',e.message);
      else if (/Facebook|TikTok|Instagram/i.test(e.message) && memberOptions?.social) issue(0,'social_url',e.message);
      else fail(e.message);
    }
    finally { locked.current = false; wait(''); }
  }
  const refreshEditor = async () => {
    // Keep entered text, selected images, step and pending validation intact.
    if (!ready && id) { fail(''); retry(n => n+1); }
    await Promise.all([refreshMe(true), refreshOptions(), categories.reload(), loadAttributes(true, !!schema && !schema.error)]);
  };
  const page = {navigation,back,scroll,onRefresh:refreshEditor,title:id ? l('Edit ad','विज्ञापन सम्पादन') : t('Post an ad')};
  if (!ready) return <MemberPage {...page}>
    <Panel>
      {error ? <>
        <T color={C.red} accessibilityRole="alert">{error}</T>
        <Button title={l('Retry','पुनः प्रयास')} onPress={() => { fail(''); retry(n => n + 1); }} />
      </> : <PostingSkeleton />}
    </Panel>
  </MemberPage>;
  if (done) return <MemberPage {...page}><Panel title={done.row?.t || form.title}>
    <T>{done.msg}</T>
    <Button title={t('My ads')} onPress={() => navigation.push('Account', { section:'ads' })} />
    {!id && <Button kind="g" title={l('Post another ad','अर्को विज्ञापन राख्नुहोस्')} onPress={() => { set(empty); pictures([]); details({}); finish(null); schemaSet(null); accept(false); go(0); }} />}
  </Panel></MemberPage>;
  const loadingSchema = !!form.category && !schema;
  const needsCategories = step === 0 && !form.category && !categories.list?.length;
  const steps = (
    <View testID="posting-steps" style={{flexDirection:'row',flex:1}}>
      {labels.map((label,i)=><Pressable key={i} disabled={i>=step || !!busy} accessibilityRole="button"
        accessibilityLabel={(i+1)+' '+label} accessibilityState={{selected:i===step}} onPress={()=>go(i)}
        style={{flex:1,alignItems:'center',gap:6}}>
        <View style={{height:36,width:36,borderRadius:18,alignItems:'center',justifyContent:'center',
          backgroundColor:i<=step?C.y:C.card,borderWidth:i===step?4:1,borderColor:i===step?'#181818':C.line}}>
          <T w="b" size={14} color={i<=step?'#141414':C.g}>{i<step?'✓':i+1}</T>
        </View>
        <T size={11} w={i===step?'b':'m'} color={i===step?C.k:C.g}>{label}</T>
      </Pressable>)}
    </View>
  );
  const controls = (
    <View pointerEvents="box-none" style={{ gap: 6 }}>
      {!!error && (
        <Glass intensity={40} style={{ backgroundColor: C.card + 'ed', borderRadius: 14, padding: 8 }}>
          <T center size={13} color={C.red} accessibilityRole="alert">{error}</T>
        </Glass>
      )}
      <View testID="posting-actions" pointerEvents="box-none"
        style={{ flexDirection: 'row', gap: 10, justifyContent: 'space-between' }}>
        {step > 0 ? (
          <PostingButton kind="g" disabled={!!busy} title={l('Previous','अघिल्लो')} onPress={() => go(step-1)} />
        ) : <View />}
        {step < 4 ? (
          <PostingButton kind="dk" title={l('Next','अर्को')} disabled={!!busy || needsCategories || loadingSchema || !!schema?.error} onPress={advance} />
        ) : (
          <PostingButton kind="y" title={l('Submit for review','समीक्षाका लागि पठाउनुहोस्')}
            busy={busy==='submit'} disabled={!!busy || !schema || !!schema.error} onPress={() => save(false)} />
        )}
      </View>
    </View>
  );
  return <MemberPage {...page} steps={steps} controls={controls}>
    <View ref={contentRef} collapsable={false} pointerEvents={busy ? 'none' : 'auto'} style={{gap:14}}>
    {step===0 && <Panel title={l('Pick a category','वर्ग छान्नुहोस्')}>
      {!categories.list ? <T size={14} color={C.g}>{t('Loading…')}</T> : needsCategories ? <>
        <T color={C.red} accessibilityRole="alert">{l('Could not load categories.','वर्गहरू लोड गर्न सकिएन।')}</T>
        <Button title={l('Retry','पुनः प्रयास')} onPress={onRetryCategories} />
      </> : target('category',<PlaceOrCategory required category value={form.category} onChange={selectCategory}/>)}
      {!form.category && <>
      {!!parent && <Button kind="g" small title={t('All categories')} onPress={()=>setParent(0)}/>}
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
        {choices.map(c=><Pressable key={c.id} accessibilityRole="button" accessibilityLabel={c.name} onPress={()=>{
          if(categories.children(c.id).length){setParent(+c.id);change('category')('');details({});schemaSet(null);}
          else selectCategory(c.id);
        }} style={{width:'48%',minHeight:80,borderRadius:16,justifyContent:'center',gap:8,padding:12,backgroundColor:+form.category===+c.id?C.ySoft:C.soft}}>
          <Icon name={c.icon || 'ads'} size={23} color={C.k}/>
          <T size={14} w="s">{c.name}</T>
        </Pressable>)}
      </View>
      </>}
      {!needsCategories && memberOptions?.social && <>{field('social_url',l('Social post link (optional)','सामाजिक सञ्जालको लिंक (ऐच्छिक)'),{autoCapitalize:'none'})}</>}
    </Panel>}
    {step===1 && <Panel title={l('Ad details','विज्ञापनको विवरण')}>
      <Options label={l('Ad type','विज्ञापन प्रकार')} items={schema?.t?.length ? Object.fromEntries(schema.t.map(k => [k, types[k] || k])) : types} value={form.listing_type} onChange={change('listing_type')} />
      {field('title',l('Ad title','शीर्षक'),{ placeholder:schema?.h?.t })}
      {field('content',l('Description','विवरण'),{ multiline:true, placeholder:schema?.h?.d })}
      <Options label={l('Condition','अवस्था')} items={options('cond',{'':l('Not applicable','लागू हुँदैन'),New:l('New','नयाँ'),Used:l('Used','प्रयोग भएको')})} value={form.condition || ''} onChange={change('condition')} />
      {visible.filter(a => !a.v && !a.lt?.[form.listing_type]).map(a => {
        const label = a.l + (a.u ? ' (' + a.u + ')' : '');
        const update = v => details(old => ({ ...old,[a.k]:v }));
        if (a.o?.length) return <Options clearable key={a.k} label={label} items={Object.fromEntries(a.o.map(o => [o,o]))} value={attrs[a.k]} onChange={v => update(attrs[a.k] === v ? '' : v)} />;
        const props = { label, value: String(attrs[a.k] ?? ''), onChangeText: update };
        if (a.type === 'date' || a.type === 'time') return <DateField key={a.k} fields={[props]} mode={a.type}/>;
        return <Field key={a.k} {...props} keyboardType={a.type === 'number' ? 'decimal-pad' : 'default'} placeholder="" />;
      })}
    </Panel>}
    {step===2 && <>
    <Panel title={l('Price and details','मूल्य र विवरण')}>
      <Options label={l('Price type','मूल्य प्रकार')} value={form.price_type} onChange={change('price_type')} items={options('ptypes',{fixed:l('Fixed','निश्चित'),negotiable:l('Negotiable','मोलमोलाइ'),starting:l('Starting from','सुरु'),free:l('Free','निःशुल्क'),contact:l('Contact for price','मूल्यका लागि सम्पर्क')})} />
      {priced && field('price',l('Price (Rs)','मूल्य (रु)'),{ keyboardType:'decimal-pad' })}
      {priced && field('price_discount',l('Discounted price','छुट मूल्य'),{keyboardType:'decimal-pad'})}
      {field('video_url',l('Video link','भिडियो लिंक'),{autoCapitalize:'none'})}
      {field('ext_url',l('Website link','वेबसाइट लिंक'),{autoCapitalize:'none'})}
      {priced && <Options label={l('Price unit','मूल्य एकाइ')} value={form.price_unit || ''} onChange={change('price_unit')} items={options('units',{'':l('Total','जम्मा'),month:l('Monthly','मासिक'),year:l('Yearly','वार्षिक'),day:l('Daily','दैनिक'),hour:l('Hourly','प्रति घण्टा'),sqft:l('Per sq ft','प्रति वर्ग फुट'),aana:l('Per aana','प्रति आना')})} />}
    </Panel>
    <Panel title={t('Location')}>
      {target('location',<PlaceOrCategory required value={form.location} onChange={change('location')} />)}
      {field('address',l('Area or address','क्षेत्र वा ठेगाना'))}
      {!!showMapLink && field('map_url',l('Google Maps link (optional)','गुगल म्याप लिंक (ऐच्छिक)'),{autoCapitalize:'none'})}
    </Panel>
    </>}
    {step===3 && <>
    <Panel title={l('Photos','फोटोहरू')+(form.social_url?.trim()?'':' *')}>
      {target('photos',null)}
      <T size={13} color={C.g}>{l('Tap a photo to make it the cover. Photos upload when you save or submit.', 'मुख्य फोटो छान्न थिच्नुहोस्। सुरक्षित वा पेश गर्दा फोटो अपलोड हुन्छ।')}</T>
      <View style={{ flexDirection:'row', gap: 8, flexWrap:'wrap' }}>{images.map((a,i) =>
        <View key={a.id || a.uri || i}>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: i === 0 }}
            accessibilityLabel={l('Use photo '+(i+1)+' as cover', 'फोटो '+(i+1)+' लाई मुख्य फोटो बनाउनुहोस्')}
            style={{borderRadius:15}} onPress={() => pictures([a,...images.filter(x => x !== a)])}>
            <Image source={{ uri: a.url || a.uri }} contentFit="cover" style={{ width: 82, height: 82, borderRadius: 15, borderWidth: i ? 0 : 3, borderColor:C.y }} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={l('Remove photo','फोटो हटाउनुहोस्')} onPress={() => pictures(images.filter((_,j) => j !== i))}
            style={{ position:'absolute', top: 2, right: 2, borderRadius: 14, backgroundColor:'#141414', width: 26, height: 26, alignItems:'center' }}><T color="#fff" size={18}>×</T></Pressable>
        </View>)}</View>
      {images.length < limit && <Button kind="g" icon="plus" title={l('Add photos','फोटो थप्नुहोस्')} onPress={async () => {
        try { const added = await photos(limit - images.length); if(added.length) mark(null); pictures(old => [...old, ...added]); } catch (e) { fail(e.message); }
      }} />}
    </Panel>
    </>}
    {step===4 && <>
      <Panel title={l('Review your ad','विज्ञापन समीक्षा गर्नुहोस्')}>
        {!!images.length && <Image source={{uri:images[0].url || images[0].uri}} style={{height:190,borderRadius:16}} contentFit="contain" />}
        <T color={C.g}>{[categories.byId?.[form.category]?.name,categories.locById?.[form.location]?.name,form.address].filter(Boolean).join(' · ')}</T>
        <T w="b" size={21}>{form.title}</T>
        <T w="b">{priced ? 'Rs '+form.price+(form.price_unit?' / '+form.price_unit:'') : form.price_type==='free'?l('Free','निःशुल्क'):l('Contact for price','मूल्यका लागि सम्पर्क')}</T>
        <T>{form.content}</T>
      {target('phone',<T size={13} color={C.g}>{user.name} · {user.phone || l('Phone *','फोन *')}</T>)}
      <Button kind="g" small title={t('Profile')} onPress={() => navigation.push('Account',{section:'profile'})} />
      </Panel>
      {!promoted && !!memberOptions?.feature?.length && <Panel title={l('Feature this ad (optional)','विज्ञापन प्रवर्द्धन (ऐच्छिक)')}>
        {memberOptions.feature.map(o=><Pressable key={o.key}
          accessibilityRole="checkbox" accessibilityState={{checked:form.feature===o.key}} onPress={()=>change('feature')(form.feature===o.key?'':o.key)}
          style={{padding:12,borderRadius:14,backgroundColor:form.feature===o.key?C.ySoft:C.soft}}>
          <T w="b">{form.feature===o.key?'✓ ':''}{o.title}</T>
          <T size={13}>{[o.where,o.priceText,o.daysText].filter(Boolean).join(' · ')}</T>
        </Pressable>)}
      </Panel>}
      <Panel>
      <T size={14}>{l('Standard ads are free. SajiloWay reviews each ad before it goes live.', 'साधारण विज्ञापन निःशुल्क छ। प्रकाशित गर्नुअघि सजिलोवेले समीक्षा गर्छ।')}</T>
      {!!memberOptions?.terms && <>
        <Button kind="g" small title={t('Terms of service')} onPress={()=>navigation.push('Info',{page:'terms'})}/>
        <Pressable accessibilityRole="checkbox" accessibilityState={{checked:accepted}} onPress={()=>{mark(null);accept(!accepted);}} style={{flexDirection:'row',alignItems:'center',gap:10}}>
          <View style={{width:24,height:24,alignItems:'center',borderRadius:7,borderWidth:1,borderColor:C.line2,backgroundColor:accepted?C.y:C.card}}><T color="#141414">{accepted?'✓':''}</T></View>
          <T style={{flex:1}}>{l('I accept the terms of service.', 'म सेवाका सर्तहरू स्वीकार गर्छु।')} *</T>
        </Pressable>
        {target('terms',null)}
      </>}
      </Panel>
    </>}
    {!!schema?.error && <Panel>
      <T color={C.red} accessibilityRole="alert">{schema.error}</T>
      <Button kind="g" title={l('Retry loading details','विवरण फेरि लोड गर्नुहोस्')} onPress={() => { fail(''); retrySchema(n => n + 1); }} />
    </Panel>}
    {step>0 && <Button kind="g" title={l('Save draft','मस्यौदा सुरक्षित गर्नुहोस्')} busy={busy==='draft'} disabled={!!busy || !schema || !!schema.error} onPress={()=>save(true)} />}
    </View>
  </MemberPage>;
}
