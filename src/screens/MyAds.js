import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Keyboard, Platform, Pressable, ScrollView, View} from 'react-native';
import {currentSession, get} from '../api';
import {t} from '../i18n';
import {useHorizontalSwipe} from '../navigator';
import {useApp} from '../state';
import {C} from '../theme';
import {Button, Chip, Glass, Icon, Input, Skel, T} from '../ui';
import {MemberPage, Panel} from '../ui/Member';
import OwnerAdCard from '../ui/OwnerAdCard';
import Sheet from '../ui/Sheet';

const emptyFilters = {days:0, category:'', from:'', to:''};
const isFiltered = f => !!(f.days || f.category || f.from || f.to);
const dayMs = 86400000;
// The website supplies YYYY-MM-DD in Nepal time, regardless of device zone.
function recent(days) {
  return new Date(Date.now() + 345 * 60000 - (days - 1) * dayMs).toISOString().slice(0,10);
}
function validDate(s) {
  if (!s) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const date = new Date(s+'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === s;
}

async function getPage(token, q, status, page, signal) {
  if (signal.aborted || !currentSession(token)) throw new Error('Cancelled');
  const value = await get('/me/ads',{page, status, q},{fresh:true,signal});
  if (!Array.isArray(value?.rows)) throw new Error(t('Something went wrong. Please try again.'));
  return value;
}

// The account API pages by 20 and supports status and keyword searches.
// Read other pages only on demand for category choices and date filtering.
async function readAll(token, q, status, signal, first) {
  first = first || await getPage(token,q,status,1,signal);
  const byId = new Map(first.rows.map(ad=>[ad.id,ad]));
  for (let n=2; n<=first.pages; n+=2) {
    const batch = [getPage(token,q,status,n,signal)];
    if (n+1 <= first.pages) batch.push(getPage(token,q,status,n+1,signal));
    for (const page of await Promise.all(batch)) page.rows.forEach(ad=>byId.set(ad.id,ad));
  }
  return Array.from(byId.values());
}

function Circle({name, label, testID, onPress, yellow, small, active}) {
  const size = small ? 38 : 46;
  const [hover, setHover] = useState(false);
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label}
    onPress={onPress} onHoverIn={()=>setHover(true)} onHoverOut={()=>setHover(false)}
    style={({pressed})=>({transform:[{scale:pressed ? 0.94 : hover ? 1.04 : 1}]})}>
    <Glass solid={!!(yellow||active)} intensity={40} style={{width:size,height:size,borderRadius:size/2,borderWidth:1,
      alignItems:'center',justifyContent:'center',borderColor:yellow||active||hover?C.y:C.line,
      backgroundColor:yellow||active?C.y:hover?C.ySoft:C.glass}}>
      <Icon name={name} size={small?18:21} color={yellow||active?C.yInk:C.k} width={2}/>
    </Glass>
  </Pressable>;
}

// Scrollbars are hidden. Mouse users can drag the row like a touch screen.
function useStatusDrag(scroll) {
  useEffect(()=>{
    if (Platform.OS!=='web') return;
    const el = scroll.current?.getScrollableNode?.() || scroll.current;
    if (!el?.addEventListener) return;
    let down, moved = false;
    const start = e => {
      moved=false;
      if (e.pointerType==='mouse' && e.button===0) down={x:e.clientX,left:el.scrollLeft,id:e.pointerId};
    };
    const move = e => {
      if (!down || down.id!==e.pointerId) return;
      const dx=e.clientX-down.x;
      if (!moved && Math.abs(dx)<6) return;
      if (!moved) el.setPointerCapture(e.pointerId);
      moved=true;
      e.preventDefault();
      el.scrollLeft=down.left-dx;
    };
    const end = () => { down=null; };
    const click = e => { if (moved && e.detail) { e.preventDefault(); e.stopPropagation(); moved=false; } };
    el.addEventListener('pointerdown',start,true);
    el.addEventListener('pointermove',move,true);
    el.addEventListener('click',click,true);
    window.addEventListener('pointerup',end,true);
    window.addEventListener('pointercancel',end,true);
    return ()=>{
      el.removeEventListener('pointerdown',start,true);
      el.removeEventListener('pointermove',move,true);
      el.removeEventListener('click',click,true);
      window.removeEventListener('pointerup',end,true);
      window.removeEventListener('pointercancel',end,true);
    };
  },[scroll]);
}
function StatusFilters({ label, items, value, onChange }) {
  const horizontalTouch = useHorizontalSwipe();
  const scroll = useRef(null);
  useStatusDrag(scroll);
  const width = useRef(0);
  const positions = useRef({});
  const choose = key => {
    const chip = positions.current[key];
    if (chip) scroll.current?.scrollTo({ x: Math.max(0, chip.x + (chip.width - width.current) / 2), animated: true });
    onChange(key);
  };
  return <View style={{ gap: 8 }}>
    <T size={13} w="s">{label}</T>
    <ScrollView horizontal ref={scroll} testID="ad-status-scroll"
      onTouchStart={()=>{ if(horizontalTouch) horizontalTouch.current=true; }}
      keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false}
      onLayout={e=>{width.current=e.nativeEvent.layout.width;}}
      style={Platform.OS==='web' ? {scrollbarWidth:'none',userSelect:'none',cursor:'grab',overscrollBehaviorX:'contain'} : undefined}
      contentContainerStyle={{gap:7,alignItems:'center',paddingBottom:2}}>
      {Object.entries(items).map(([key,name])=>
        <View key={key} onLayout={e=>{positions.current[key]=e.nativeEvent.layout;}}>
          <Chip on={key===value} label={name} onPress={()=>choose(key)}/>
        </View>)}
    </ScrollView>
  </View>;
}

function FilterSheet({open,close,filters,apply,source,retry,ne}) {
  const [draft, set] = useState(filters);
  const [custom, showCustom] = useState(false);
  useEffect(()=>{
    if (open) { set(filters); showCustom(!!(filters.from||filters.to)); }
  },[open,filters]);
  const choices = useMemo(()=>[...new Set((source.rows||[]).map(r=>r.c).filter(Boolean))].sort((a,b)=>a.localeCompare(b)),[source.rows]);
  const invalid = custom && (!validDate(draft.from) || !validDate(draft.to) || (draft.from && draft.to && draft.from>draft.to));
  const action = (id,title,fn,disabled,yellow) => <Pressable testID={id} accessibilityRole="button"
    accessibilityLabel={title} disabled={!!disabled} accessibilityState={{disabled:!!disabled}}
    onPress={fn} style={({pressed})=>({opacity:disabled?0.45:pressed?0.7:1,backgroundColor:yellow?C.y:C.soft,
      height:44,alignItems:'center',justifyContent:'center',borderRadius:22})}>
    <T w="s" size={14} color={yellow?C.yInk:C.k}>{title}</T>
  </Pressable>;
  return <Sheet open={open} onClose={close} title={t('Filters')}
    left={action('filter-clear',ne?'हटाउनुहोस्':'Clear',()=>apply(emptyFilters))}
    right={action('filter-apply',ne?'लागू गर्नुहोस्':'Apply',()=>apply(draft),invalid||!source.rows,true)}>
    <View style={{gap:12,paddingTop:10}}>
      <T w="s">{ne?'पोस्ट गरेको मिति':'Date posted'}</T>
      <View style={{flexDirection:'row',gap:7,flexWrap:'wrap'}}>
        {[[0,ne?'सबै मिति':'All dates'],[1,ne?'आज':'Today'],[7,ne?'पछिल्लो ७ दिन':'Last 7 days'],[30,ne?'पछिल्लो ३० दिन':'Last 30 days']].map(([days,label])=>
          <Chip key={days} label={label} on={!custom && draft.days===days} onPress={()=>{showCustom(false);set({...draft,days,from:'',to:''});}}/>)}
        <Chip label={ne?'मिति छान्नुहोस्':'Custom range'} on={custom} onPress={()=>{showCustom(true);set({...draft,days:0});}}/>
      </View>
      {custom && <>
        <View style={{flexDirection:'row',gap:10}}>
          {['from','to'].map((key,i)=><View key={key} style={{flex:1,gap:5}}>
            <T size={13}>{i?(ne?'सम्म':'To'):(ne?'देखि':'From')}</T>
            <Input accessibilityLabel={i?'To':'From'} placeholder="YYYY-MM-DD" maxLength={10} value={draft[key]}
              style={{paddingHorizontal:10,height:44}} inputStyle={{fontSize:14}}
              onChangeText={v=>set({...draft,[key]:v})}/>
          </View>)}
        </View>
        {!!invalid && <T color={C.red} size={13}>{ne?'मान्य मिति राख्नुहोस्।':'Enter valid dates in order using YYYY-MM-DD.'}</T>}
      </>}
      <T w="s" style={{marginTop:8}}>{t('Category')}</T>
      {source.error ? <>
        <T color={C.red}>{source.error}</T><Button small title={ne?'पुनः प्रयास':'Retry'} onPress={retry}/>
      </> : !source.rows ? <Skel w="76%" h={38} r={19}/> :
        <View style={{flexDirection:'row',gap:7,flexWrap:'wrap'}}>
          {['',...choices].map(c=><Chip key={c} label={c||t('All categories')} on={draft.category===c}
            onPress={()=>set({...draft,category:c})}/>)}
        </View>}
    </View>
  </Sheet>;
}

function AdSkeletons() {
  return <View testID="account-skeleton" accessibilityState={{busy:true}} style={{gap:14}}>
    {[0,1,2].map(i=><Panel key={i}>
      <View style={{flexDirection:'row',gap:14,alignItems:'center'}}>
        <Skel w={68} h={68} r={12}/>
        <View style={{flex:1,gap:8}}>
          <Skel w="52%" h={16}/><Skel w="70%" h={14}/><Skel w="93%" h={12}/><Skel w="77%" h={11}/>
        </View>
      </View>
      {[0,1].map(k=><View key={k} style={{flexDirection:'row', gap:6}}>
        <Skel w={k?'36%':'24%'} h={32} r={16}/><Skel w="26%" h={32} r={16}/><Skel w="28%" h={32} r={16}/>
      </View>)}
    </Panel>)}
  </View>;
}

export default function MyAds({navigation}) {
  const {lang,token,me,adsVersion,adsChanged,refreshMe,refreshOptions,updateCounts} = useApp();
  const ne = lang==='ne';
  const scroll = useRef(null);
  const listRead = useRef(null);
  const choiceRead = useRef(null);
  const [page,move] = useState(1);
  const [status,setStatus] = useState('');
  const [search,type] = useState('');
  const [q,setQuery] = useState('');
  const [open,toggle] = useState(false);
  const [filters,setFilters] = useState(emptyFilters);
  const [source,setSource] = useState({});
  const [result,show] = useState(null);
  const [loading,wait] = useState(true);
  const [error,fail] = useState('');
  const filtered = isFiltered(filters);
  // Local filters work across pages. Ordinary status and text searches
  // continue to use the server's own pagination and search semantics.
  const requested = filtered ? 1 : page;
  const key = JSON.stringify([lang,status,q,requested,filtered]);
  const data = result?.key===key ? result.value : null;
  const inventory = useRef(null);
  const stamp = lang+'-'+adsVersion;
  const load = useCallback(async (force=false)=>{
    listRead.current?.abort();
    const request = listRead.current = new AbortController();
    const valid = () => !request.signal.aborted && currentSession(token);
    wait(true); fail('');
    try {
      let value;
      if (filtered) {
        const cached = !force && !status && !q && inventory.current?.stamp===stamp && inventory.current.rows;
        const rows = cached || await readAll(token,q,status,request.signal);
        if (!valid()) return;
        if (!q && !status) inventory.current={rows,stamp};
        value={rows,total:rows.length};
      } else {
        value=await getPage(token,q,status,requested,request.signal);
        if (!valid()) return;
        if (requested>Math.max(1,value.pages||1)) { move(Math.max(1,value.pages||1)); return; }
      }
      if (!q && !status && Number.isInteger(value.total)) updateCounts({all:value.total});
      show({key,value});
    } catch(e) {
      if (valid()) fail(e.message);
    } finally { if (valid()) wait(false); }
  },[key,token,filtered,q,status,stamp,requested,updateCounts]);
  useEffect(()=>{
    load();
    return ()=>listRead.current?.abort();
  },[load]);
  useEffect(()=>()=>choiceRead.current?.abort(),[stamp]);

  const loadChoices = async () => {
    choiceRead.current?.abort();
    const request = choiceRead.current = new AbortController();
    setSource({});
    try {
      const first = !status && !q && !filtered && page===1 && data;
      const rows = inventory.current?.stamp===stamp ? inventory.current.rows :
        await readAll(token,'','',request.signal,first);
      if (request.signal.aborted || !currentSession(token)) return;
      inventory.current={rows,stamp};
      setSource({rows});
    } catch(e) { if (!request.signal.aborted) setSource({error:e.message}); }
  };
  const close = () => { choiceRead.current?.abort(); toggle(false); };
  const apply = f => { setFilters(f); move(1); close(); };
  const submit = () => {
    Keyboard.dismiss();
    if (page===1 && search.trim()===q) load(true);
    setQuery(search.trim()); move(1);
  };
  const refresh = () => {
    inventory.current=null;
    return Promise.all([load(true), refreshMe(true), refreshOptions()]);
  };
  const matched = useMemo(()=>{
    if (!data || !filtered) return null;
    const from=filters.days?recent(filters.days):filters.from;
    const to=filters.days?recent(1):filters.to;
    return data.rows.filter(r=>(!filters.category || r.c===filters.category) &&
      (!from || r.date>=from) && (!to || r.date<=to));
  },[filters,data,filtered]);
  const pages=matched?Math.max(1,Math.ceil(matched.length/20)):data?.pages||1;
  const current = matched?Math.min(page,pages):page;
  const initial = page===1 && !q && !status && !filtered && me?.recent;
  const rows=matched ? matched.slice((current-1)*20,current*20) : data?.rows || initial || [];
  const paging = n => { move(n); scroll.current?.scrollTo({y:0,animated:false}); };
  const buttons = <>
    <Circle testID="my-ads-support" name="help" label={ne?'सहायता अनुरोध':'Support requests'}
      onPress={()=>navigation.push('Account',{section:'help'})}/>
    <Circle testID="my-ads-post" name="plus" label={t('Post a free ad')} yellow onPress={()=>navigation.push('PostAd')}/>
  </>;
  return <MemberPage title={t('My ads')} navigation={navigation} headerRight={buttons} onRefresh={refresh} scroll={scroll}>
    <View style={{gap:13, padding:14, borderRadius:22, borderWidth:1, borderColor:C.line, backgroundColor:C.card}}>
      <View style={{flexDirection:'row',gap:9,alignItems:'center'}}>
        <Input testID="my-ads-search" style={{flex:1,minWidth:0,height:48,paddingRight:4}} inputStyle={{minWidth:0}}
          placeholder={ne?'आफ्नो विज्ञापन खोज्नुहोस्':'Search my ads'} accessibilityLabel={ne?'आफ्नो विज्ञापन खोज्नुहोस्':'Search my ads'}
          value={search} onChangeText={type} returnKeyType="search" onSubmitEditing={submit}
          right={<Circle testID="my-ads-submit" name="search" label={t('Search')} small yellow onPress={submit}/>}/>
        <Circle testID="my-ads-filters" name="filter" label={t('Filters')} active={filtered}
          onPress={()=>{Keyboard.dismiss();toggle(true);loadChoices();}}/>
      </View>
      {filtered && <View style={{flexDirection:'row',gap:7,flexWrap:'wrap'}}>
        {!!filters.category && <Chip on label={filters.category} onPress={()=>apply({...filters,category:''})} onClear/>}
        {!!(filters.days||filters.from||filters.to) && <Chip on
          label={filters.days?(filters.days===1?(ne?'आज':'Today'):(ne?'पछिल्लो '+filters.days+' दिन':'Last '+filters.days+' days')):
            (filters.from||'…')+' – '+(filters.to||'…')}
          onPress={()=>apply({...emptyFilters,category:filters.category})} onClear/>}
      </View>}
      <StatusFilters label={ne?'अवस्था':'Status'} value={status} onChange={v=>{setStatus(v);move(1);}}
        items={ne?{'':'सबै',publish:'सक्रिय',pending:'समीक्षामा',draft:'मस्यौदा',umc_rejected:'अस्वीकृत',umc_expired:'म्याद सकिएको',umc_archived:'बिक्री भयो'}:
        {'':'All',publish:'Live',pending:'Pending',draft:'Drafts',umc_rejected:'Rejected',umc_expired:'Expired',umc_archived:'Sold / closed'}}/>
    </View>
    <FilterSheet open={open} close={close} filters={filters} apply={apply} source={source} retry={loadChoices} ne={ne}/>
    {!!error && <Panel><T color={C.red} accessibilityRole="alert">{error}</T>
      <Button small kind="g" title={ne?'पुनः प्रयास':'Retry'} onPress={()=>load(true)}/></Panel>}
    {!data && !error && !rows.length ? <AdSkeletons/> : <>
      {loading && <Skel h={5} r={3}/>}
      {rows.map(row=><OwnerAdCard key={row.id} row={row} navigation={navigation} onChanged={adsChanged}/>)}
      {!!data && !rows.length && !loading && <T center color={C.g}>{ne?'कुनै विज्ञापन भेटिएन।':'No ads found.'}</T>}
      {pages>1 && <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8}}>
        <Button small full={false} disabled={current<=1} kind="g" title={ne?'अघिल्लो':'Previous'} onPress={()=>paging(current-1)}/>
        <T size={13}>{current} / {pages}</T>
        <Button small full={false} disabled={current>=pages} title={ne?'अर्को':'Next'} onPress={()=>paging(current+1)}/>
      </View>}
    </>}
  </MemberPage>;
}
