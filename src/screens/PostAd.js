import MemberSite from '../ui/MemberSite';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { get, post, currentSession } from '../api';
import { useApp } from '../state';
import { C } from '../theme';
import { t } from '../i18n';
import { Button, T } from '../ui';
import { MemberPage, Field, Options, Panel, PlaceOrCategory, photos, upload } from '../ui/Member';

export default function PostAd({ navigation, route, active }) {
  const { me, token } = useApp();
  const scroll = useRef(null);
  return <MemberSite section={route.params?.draft ? 'post/'+route.params.draft : 'post'} title={t('Post an ad')} back={route.name !== 'tab_post'} navigation={navigation} active={active}>
    <MemberPage title={t('Post an ad')} navigation={navigation} back={route.name !== 'tab_post'} scroll={scroll}>
    {token && me?.me && <Editor key={me.me.id} user={me.me} navigation={navigation} id={route.params?.draft} scroll={scroll} />}
  </MemberPage></MemberSite>;
}

function Editor({ user, navigation, id, scroll }) {
  const { lang, adsChanged, token } = useApp();
  const ne = lang === 'ne';
  const l = (en, np) => ne ? np : en;
  const empty = { listing_type: 'sale', price_type: 'fixed', location: user.loc || '' };
  const [form, set] = useState(empty);
  const [attrs, details] = useState({});
  const [schema, schemaSet] = useState(null);
  const [images, pictures] = useState([]);
  const [busy, wait] = useState('');
  const [error, fail] = useState('');
  const [done, finish] = useState(null);
  const [ready, start] = useState(!id);
  const [attempt, retry] = useState(0);
  const locked = useRef(false);
  const change = k => v => set(old => ({ ...old, [k]: v }));
  const field = (k,label,props) => <Field label={label} value={String(form[k] ?? '')} onChangeText={change(k)} {...props} />;
  useEffect(() => {
    if (!id) return;
    let live = true;
    get('/me/ads/' + id).then(d => {
      if (!live) return;
      if (!d?.fields) throw new Error(t('Something went wrong. Please try again.'));
      set({ ...d.fields, title: d.title, content: d.content });
      details(d.attrs || {}); pictures(d.images || []); start(true);
    }).catch(e => { if (live) fail(e.message); });
    return () => { live = false; };
  }, [id, attempt]);
  useEffect(() => {
    let live = true;
    schemaSet(null);
    if (!form.category) return;
    get('/me/attrs', { cat: form.category }).then(r => {
      if (!live) return;
      if (r.t?.length) set(old => r.t.includes(old.listing_type) ? old : { ...old, listing_type: r.t[0] });
      schemaSet(r);
    }).catch(e => { if (live) schemaSet({ error: e.message }); });
    return () => { live = false; };
  }, [form.category, lang, attempt]);
  const types = { sale:l('For sale','बिक्री'), rent:l('For rent','भाडा'), wanted:l('Wanted','चाहियो'), service:l('Service','सेवा'), hiring:l('Hiring','कर्मचारी चाहियो'), seeking:l('Looking for work','काम खोज्दै'), course:l('Course','कोर्स'), event:l('Event','कार्यक्रम'), offer:l('Offer','अफर'), other:l('Other','अन्य') };
  const priced = !['free','contact','on_request'].includes(form.price_type);
  const visible = (schema?.a || []).filter(a => !a.w || a.w.in.includes(attrs[a.w.k]));
  async function save(draft) {
    if (locked.current) return;
    const title = (form.title || '').trim(), content = (form.content || '').trim();
    if (!form.category || title.length < 4) return fail(l('Choose a category and enter a title of at least 4 characters.', 'वर्ग छानी कम्तीमा ४ अक्षरको शीर्षक राख्नुहोस्।'));
    if (!draft && content.length < 10) return fail(l('Write at least 10 characters in the description.', 'विवरण कम्तीमा १० अक्षरको हुनुपर्छ।'));
    if (!draft && !images.length && !form.social_url) return fail(l('Add at least one photo.', 'कम्तीमा एउटा फोटो थप्नुहोस्।'));
    if (!draft && priced && !/^\d+(\.\d+)?$/.test(String(form.price ?? '').trim())) return fail(l('Enter a valid price.', 'सही मूल्य राख्नुहोस्।'));
    if (!draft && !user.phone) return fail(l('Add your phone number in Profile first.', 'पहिले प्रोफाइलमा फोन नम्बर थप्नुहोस्।'));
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
      const { title: unusedTitle, content: unusedContent, ...fields } = form;
      if (!priced) { fields.price = ''; fields.price_unit = ''; }
      const values = {};
      visible.forEach(a => { values[a.k] = a.v ?? a.lt?.[form.listing_type] ?? attrs[a.k] ?? ''; });
      const result = await post('/me/ads' + (id ? '/' + id : ''), {
        title, content, fields, images: ids, attrs: values, status: draft ? 'draft' : 'pending',
      });
      if (!currentSession(token)) return;
      if (!result?.id) throw new Error(t('Something went wrong. Please try again.'));
      finish(result); scroll.current?.scrollTo({ y: 0, animated: false }); adsChanged(result.row);
    } catch (e) { fail(e.message); }
    finally { locked.current = false; wait(''); }
  }
  if (!ready) return <Panel><T>{error || '…'}</T>{!!error && <Button title={l('Retry','पुनः प्रयास')} onPress={() => retry(n => n + 1)} />}</Panel>;
  if (done) return <Panel title={done.row?.t || form.title}>
    <T>{done.msg}</T>
    <Button title={t('My ads')} onPress={() => navigation.push('Account', { section:'ads' })} />
    {!id && <Button kind="g" title={l('Post another ad','अर्को विज्ञापन राख्नुहोस्')} onPress={() => { set(empty); pictures([]); details({}); finish(null); }} />}
  </Panel>;
  return <View pointerEvents={busy ? 'none' : 'auto'} style={{ gap: 14 }}>
    <Panel title={l('What are you listing?', 'के विज्ञापन गर्दै हुनुहुन्छ?')}>
      <PlaceOrCategory category value={form.category} onChange={v => { change('category')(v); details({}); schemaSet(null); }} />
      {!!schema?.error && <Button kind="g" title={l('Retry loading details','विवरण फेरि लोड गर्नुहोस्')} onPress={() => retry(n => n + 1)} />}
      <Options label={l('Ad type','विज्ञापन प्रकार')} items={schema?.t?.length ? Object.fromEntries(schema.t.map(k => [k, types[k] || k])) : types} value={form.listing_type} onChange={change('listing_type')} />
      {field('title',l('Ad title','शीर्षक'),{ placeholder:schema?.h?.t })}
      {field('content',l('Description','विवरण'),{ multiline:true, placeholder:schema?.h?.d })}
    </Panel>
    <Panel title={l('Photos','फोटोहरू')}>
      <T size={13} color={C.g}>{l('Tap a photo to make it the cover. Photos upload when you save or submit.', 'मुख्य फोटो छान्न थिच्नुहोस्। सुरक्षित वा पेश गर्दा फोटो अपलोड हुन्छ।')}</T>
      <View style={{ flexDirection:'row', gap: 8, flexWrap:'wrap' }}>{images.map((a,i) =>
        <View key={a.id || a.uri || i}>
          <Pressable onPress={() => pictures([a,...images.filter(x => x !== a)])}>
            <Image source={{ uri: a.url || a.uri }} contentFit="cover" style={{ width: 82, height: 82, borderRadius: 15, borderWidth: i ? 0 : 3, borderColor:C.y }} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={l('Remove photo','फोटो हटाउनुहोस्')} onPress={() => pictures(images.filter((_,j) => j !== i))}
            style={{ position:'absolute', top: 2, right: 2, borderRadius: 14, backgroundColor:'#141414', width: 26, height: 26, alignItems:'center' }}><T color="#fff" size={18}>×</T></Pressable>
        </View>)}</View>
      {images.length < 20 && <Button kind="g" icon="plus" title={l('Add photos','फोटो थप्नुहोस्')} onPress={async () => {
        try { const added = await photos(20 - images.length); pictures(old => [...old, ...added]); } catch (e) { fail(e.message); }
      }} />}
    </Panel>
    <Panel title={l('Price and details','मूल्य र विवरण')}>
      <Options label={l('Price type','मूल्य प्रकार')} value={form.price_type} onChange={change('price_type')} items={{fixed:l('Fixed','निश्चित'),negotiable:l('Negotiable','मोलमोलाइ'),starting:l('Starting from','सुरु'),free:l('Free','निःशुल्क'),contact:l('Contact for price','मूल्यका लागि सम्पर्क')}} />
      {priced && field('price',l('Price (Rs)','मूल्य (रु)'),{ keyboardType:'decimal-pad' })}
      {priced && field('price_discount',l('Discounted price','छुट मूल्य'),{keyboardType:'decimal-pad'})}
      {field('video_url',l('Video link','भिडियो लिंक'),{autoCapitalize:'none'})}
      {field('ext_url',l('Website link','वेबसाइट लिंक'),{autoCapitalize:'none'})}
      {priced && <Options label={l('Price unit','मूल्य एकाइ')} value={form.price_unit || ''} onChange={change('price_unit')} items={{'':l('Total','जम्मा'),month:l('Monthly','मासिक'),year:l('Yearly','वार्षिक'),day:l('Daily','दैनिक'),hour:l('Hourly','प्रति घण्टा'),sqft:l('Per sq ft','प्रति वर्ग फुट'),aana:l('Per aana','प्रति आना')}} />}
      <Options label={l('Condition','अवस्था')} items={{'':l('Not applicable','लागू हुँदैन'),New:l('New','नयाँ'),Used:l('Used','प्रयोग भएको')}} value={form.condition || ''} onChange={change('condition')} />
      {visible.filter(a => !a.v && !a.lt?.[form.listing_type]).map(a => {
        const label = a.l + (a.u ? ' (' + a.u + ')' : '');
        const update = v => details(old => ({ ...old,[a.k]:v }));
        return a.o?.length ? <Options key={a.k} label={label} items={Object.fromEntries(a.o.map(o => [o,o]))} value={attrs[a.k]} onChange={v => update(attrs[a.k] === v ? '' : v)} />
          : <Field key={a.k} label={label} value={String(attrs[a.k] ?? '')} onChangeText={update} keyboardType={a.type === 'number' ? 'decimal-pad' : 'default'} placeholder={a.type === 'date' ? 'YYYY-MM-DD' : ''} />;
      })}
    </Panel>
    <Panel title={t('Location')}>
      <PlaceOrCategory value={form.location} onChange={change('location')} />
      {field('address',l('Area or address','क्षेत्र वा ठेगाना'))}
      {field('map_url',l('Google Maps link (optional)','गुगल म्याप लिंक (ऐच्छिक)'),{autoCapitalize:'none'})}
      <T size={13} color={C.g}>{user.name} · {user.phone}</T>
      <Button kind="g" small title={t('Profile')} onPress={() => navigation.push('Account',{section:'profile'})} />
    </Panel>
    <Panel>
      <T size={14}>{l('Standard ads are free. SajiloWay reviews each ad before it goes live.', 'साधारण विज्ञापन निःशुल्क छ। प्रकाशित गर्नुअघि सजिलोवेले समीक्षा गर्छ।')}</T>
      {!!error && <T color={C.red}>{error}</T>}
      <Button title={l('Submit for review','समीक्षाका लागि पठाउनुहोस्')} busy={busy === 'submit'} disabled={!!busy || (!!form.category && (!schema || !!schema.error))} onPress={() => save(false)} />
      <Button kind="g" title={l('Save draft','मस्यौदा सुरक्षित गर्नुहोस्')} busy={busy === 'draft'} disabled={!!busy || (!!form.category && (!schema || !!schema.error))} onPress={() => save(true)} />
    </Panel>
  </View>;
}
