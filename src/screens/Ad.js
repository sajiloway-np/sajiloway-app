// One ad, as a pop-up that slides up (swipe down from the top of the ad or tap ✕ to close):
// rounded photo with heart / share, dots, seller, title, price, details, description, seller card,
// report, recommended ads – and a bar at the bottom: [Call]  ✕  [Chat]. Photos: swipe, or enlarge to full screen.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Linking, Modal, PanResponder, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Pressable from '../ui/Pressable';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, R, shadow } from '../theme';
import { getLang, t } from '../i18n';
import { get, post } from '../api';
import { useData, fetchShared } from '../cache';
import { useApp } from '../state';
import { goTab } from '../nav';
import { AdCard, AdPhoto, Button, CardSkel, CloseX, Empty, Glass, Icon, IconButton, Input, Skel, T, toast } from '../ui';
import BusinessAd from '../ui/BusinessAd';
import { featuredCount, otherFeatured } from '../businessAds';
import ZoomPhotos from '../ui/ZoomPhotos';
import Sheet from '../ui/Sheet';
import PublicComments from '../ui/PublicComments';
import AdShare from '../ui/AdShare';
import { MapPreview } from './ListingMap';
import { recordViewed } from '../recent';
import { useSheet, useSheetScroll } from '../navigator';
import { shouldGoBack } from '../swipeBack';

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };
/** The ad's description (simple HTML from the website) as plain text with line breaks and bullets. */
export function htmlText(h) {
  return String(h || '')
    .replace(/\r/g, '')
    .replace(/\n/g, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/(p|div|h[1-6]|ul|ol|blockquote)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => (ENT[n.toLowerCase()] !== undefined ? ENT[n.toLowerCase()] : m))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const META_IC = { cal: 'calendar', loc: 'pin' };
const num = (s) => +String(s || '').replace(/[^\d.]/g, '') || 0;

function Fold({ title, open, onToggle, children }) {
  return (
    <View style={[st.fold, { borderColor: C.line }]}>
      <Pressable onPress={onToggle} style={st.foldHead} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <T w="b" size={17} style={{ flex: 1 }}>{title}</T>
        <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
          <Icon name="down" size={18} color={C.g} width={2} />
        </View>
      </Pressable>
      {open ? <View style={{ paddingBottom: 16 }}>{children}</View> : null}
    </View>
  );
}

// The ad itself handles vertical swipes so the photo viewer and report form
// can keep their own gestures. Decide the direction only once per touch.
function createAdPan(height) {
  let sheet;
  let eligible = false;
  let initialDy = 0;
  const { panHandlers } = PanResponder.create({
    onStartShouldSetPanResponderCapture: (_, g) => {
      // A scroll that reaches the top must not also dismiss the ad.
      eligible = sheet?.half && g.numberActiveTouches === 1 && (!sheet.isExpanded() || sheet.isAtTop());
      return false;
    },
    onMoveShouldSetPanResponderCapture: (_, g) => {
      if (!eligible || Math.max(Math.abs(g.dx), Math.abs(g.dy)) < 8) return false;
      eligible = g.numberActiveTouches === 1 && Math.abs(g.dy) > Math.abs(g.dx) * 1.3 &&
        (!sheet.isExpanded() || (sheet.isAtTop() && g.dy > 0));
      initialDy = g.dy; // PanResponder resets dy on grant.
      return eligible;
    },
    onPanResponderGrant: () => {
      if (initialDy < 0) sheet.expand();
      else sheet.drag(initialDy);
    },
    onPanResponderStart: (_, g) => {
      if (g.numberActiveTouches > 1) {
        eligible = false;
        sheet.restore();
      }
    },
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => {
      if (eligible && initialDy > 0) sheet.drag(initialDy + g.dy);
    },
    onPanResponderRelease: (_, g) => {
      const dy = initialDy + g.dy;
      if (eligible && initialDy > 0 && dy > Math.abs(g.dx) && shouldGoBack(dy, g.vy, height)) sheet.close();
      else sheet.restore();
    },
    onPanResponderTerminate: () => sheet.restore(),
  });
  return { panHandlers, connect: (controller) => { sheet = controller; } };
}

export default function Ad({ navigation, route, active = true }) {
  const { id, card } = route.params || {};
  // Navigation can reuse a sheet for another listing. Reset all per-ad state with it.
  return <AdDetails key={id} navigation={navigation} id={id} card={card} active={active} />;
}

function MoreAds({ title, items, navigation, loading = false }) {
  if (!items.length && !loading) return null;
  return (
    <View style={{ marginTop: 26 }}>
      <T w="b" size={19} style={{ paddingHorizontal: 20, marginBottom: 12 }}>{title}</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
        {!items.length && [0, 1].map(k => <CardSkel key={k} width={170} />)}
        {items.map(x => (
          <AdCard key={x.id} ad={x} width={170} onPress={() => navigation.push('Ad', { id: x.id, card: x })} />
        ))}
      </ScrollView>
    </View>
  );
}

function AdDetails({ navigation, id, card, active }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const W = Math.min(width, 760);
  const { token, me, isSaved, toggleSaved, config, lang } = useApp();
  const [ad, setAd] = useState(null);
  const [err, setErr] = useState('');
  const [photo, setPhoto] = useState(0);
  const [ratio, setRatio] = useState(0); // width ÷ height of the first photo
  const sheetCtl = useSheet();
  // Expanding changes the controller mid-swipe. Keep the same responder
  // through release so it retains the original gesture direction.
  const pan = useMemo(() => createAdPan(height), [height]);
  useLayoutEffect(() => { pan.connect(sheetCtl); }, [pan, sheetCtl]);
  // Wheel and keyboard scrolling can also expand the ad.
  const sheetScroll = useSheetScroll({ onScroll: (e) => sheetCtl && e.nativeEvent.contentOffset.y > 4 && sheetCtl.expand() });
  const [big, setBig] = useState(-1); // full-screen photo viewer (index) or -1
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState('');
  const [report, setReport] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [open, setOpen] = useState({ details: true, desc: true });
  const [similar, setSimilar] = useState([]);
  const [fetchingSimilar, setFetchingSimilar] = useState(false);
  const viewed = useRef(false);
  // Wait for both the fresh listing and its viewer. A login on top of
  // this sheet must not copy a guest view into the new member's history.
  const openedBy = useRef(token);
  const recorded = useRef(false);
  const member = token ? me?.me?.id : 0;
  useEffect(() => {
    if (!ad?.id || member == null || recorded.current || openedBy.current !== token) return;
    recorded.current = true;
    recordViewed(ad, member);
  }, [ad, member, token]);

  const B = useData('/banners', null, { ttl: 5 * 60 * 1000 });
  const showAds = active && big < 0 && !sharing && !report && !commentsOpen;
  const limit = featuredCount(config?.home);
  const FE = useData('/listings', { feat: 1, per_page: Math.max(10, limit) }, { ttl: 5 * 60 * 1000, skip: !limit || !ad });
  const featured = limit && ad ? otherFeatured(FE.data?.items, ad.id) : [];

  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      setErr('');
      try {
        // Show the tapped card immediately and always request current details on open.
        const a = await fetchShared('/items/' + (+id || 0), null, { fresh: true, supersede: true });
        if (!active) return;
        if (!a?.id) throw new Error(t('Something went wrong. Please try again.'));
        setAd(a);
        if (!viewed.current) {
          viewed.current = true;
          post('/items/' + a.id + '/view', {}).catch(() => {});
        }
        if (a.similar?.length) setSimilar(a.similar);
        else if (a.category) {
          setFetchingSimilar(true);
          const related = await fetchShared('/listings', { cat: a.category, per_page: 7, sort: 'new' }, { fresh: true }).catch(() => null);
          if (active) setSimilar((related?.items || []).filter(x => x.id !== a.id).slice(0, 6));
        } else setSimilar([]);
      } catch (e) {
        if (active) setErr(e.status === 404 || e.status === 410 ? t('This ad is no longer available.') : e.message);
      } finally {
        if (active) setFetchingSimilar(false);
      }
    }
    load();
    return () => { active = false; };
  }, [id, lang, retry]);

  const photos = ad ? ad.photos || [] : card && card.ims ? card.ims : card && card.img ? [card.img] : [];
  const title = ad ? ad.title : card ? card.t : '';
  const sold = ad ? !!ad.sold : card ? !!card.so : false;
  const compactCall = phone ? W < 420 : lang === 'ne' && W < 380;
  const saved = isSaved(id);
  const PW = W; // photo: the full width of the pop-up
  // The photo area takes the shape of the photo (no empty bands), within sensible limits.
  const PH = Math.round(Math.max(PW * 0.62, Math.min(PW * 1.25, PW / (ratio || 1.25))));

  const needSignIn = () => {
    toast(t('Sign in to see the phone number.'));
    navigation.navigate('Login');
  };

  const call = async () => {
    if (!token) return needSignIn();
    if (phone) return Linking.openURL('tel:' + phone).catch(() => {});
    setBusy('call');
    try {
      const r = await get('/items/' + ad.id + '/phone');
      if (r && r.phone) {
        setPhone(r.phone);
        Linking.openURL('tel:' + r.phone).catch(() => {});
      }
    } catch (e) {
      toast(e.message);
    }
    setBusy('');
  };

  const whatsapp = async () => {
    if (!token) return needSignIn();
    setBusy('wa');
    try {
      const r = await get('/items/' + ad.id + '/whatsapp', { as: 'json' });
      if (r && r.n) Linking.openURL('https://wa.me/' + r.n + (r.text ? '?text=' + encodeURIComponent(r.text) : '')).catch(() => toast(t('Something went wrong. Please try again.')));
    } catch (e) {
      toast(e.message);
    }
    setBusy('');
  };

  const chat = () => {
    navigation.push('Account', { section: 'chat', listing: ad.id, title: ad.title });
  };

  const share = () => setSharing(true);

  const save = async () => {
    const on = await toggleSaved(id);
    toast(on === null ? t('Something went wrong. Please try again.') : on ? t('Saved to your favourites') : t('Removed from saved'));
  };

  const sendReport = async () => {
    if (!reason) return;
    setBusy('report');
    try {
      const r = await post('/items/' + ad.id + '/report', { reason, note });
      setReport(false);
      setReason('');
      setNote('');
      toast((r && r.message) || t('Done'));
    } catch (e) {
      toast(e.message);
    }
    setBusy('');
  };

  if (err) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }} {...pan.panHandlers}>
        <ScrollView {...sheetScroll} contentContainerStyle={{ paddingTop: 60 }}>
          <Empty icon="ads" title={err} button={t('Try again')} onPress={() => setRetry(n => n + 1)} />
        </ScrollView>
        <View style={[st.barWrap, { alignItems: 'center', paddingBottom: Math.max(insets.bottom, 14) }]} pointerEvents="box-none">
          <CloseX onPress={() => navigation.goBack()} />
        </View>
      </View>
    );
  }

  const tiles = ad ? (ad.tiles || []).filter((x) => (x.value || x.phone) && x.cls !== 'hl') : [];
  const desc = ad ? htmlText(ad.description) : '';
  const seller = ad && ad.seller;
  const was = ad && ad.price && ad.price.was;
  const off = was && num(was) > num(ad.price.value) ? Math.round((1 - num(ad.price.value) / num(was)) * 100) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }} {...(big < 0 && !report && !sharing && !commentsOpen ? pan.panHandlers : {})}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        {...sheetScroll}
        contentContainerStyle={{ paddingBottom: 120 + insets.bottom, width: W, alignSelf: 'center' }}
      >
        {/* photos */}
        <View style={[st.photo, { width: PW, height: PH, backgroundColor: C.card }]}>
          {photos.length ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={(e) => {
                const k = Math.round(e.nativeEvent.contentOffset.x / PW);
                if (k !== photo) setPhoto(k);
              }}
            >
              {photos.map((u, k) => (
                <Pressable key={k} onPress={() => setBig(k)} accessibilityRole="imagebutton" accessibilityLabel={t('Photo %1$s of %2$s', k + 1, photos.length)}>
                  <AdPhoto
                    uri={u}
                    rk={u}
                    style={{ width: PW, height: PH }}
                    onLoad={k === 0 ? (e) => e && e.source && e.source.width && setRatio(e.source.width / e.source.height) : undefined}
                  />
                </Pressable>
              ))}
            </ScrollView>
          ) : !ad ? (
            <Skel w={PW} h={PH} r={0} />
          ) : (
            <AdPhoto style={{ width: PW, height: PH }} />
          )}
          {photos.length ? (
            <View style={st.photoBottom} pointerEvents="box-none">
              {photos.length > 1 ? (
                <Glass style={st.count} intensity={40}>
                  <T w="s" size={12} color={C.k}>{photo + 1} / {photos.length}</T>
                </Glass>
              ) : <View />}
              <Pressable style={{ borderRadius: 20 }} onPress={() => setBig(photo)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('View full screen')}>
                <Glass style={st.enlarge} intensity={40}>
                  <Icon name="expand" size={18} color={C.k} width={2} />
                </Glass>
              </Pressable>
            </View>
          ) : null}
          <View style={st.photoTop} pointerEvents="box-none">
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {off ? <View style={[st.off, { backgroundColor: C.red }]}><T w="b" size={12.5} color="#fff">-{off}%</T></View> : null}
              {sold ? <View style={[st.off, { backgroundColor: C.dk }]}><T w="b" size={12.5} color="#fff">{t('Sold')}</T></View> : null}
            </View>
            <Glass style={st.tools} intensity={50}>
              <Pressable onPress={save} hitSlop={6} style={st.tool} accessibilityRole="button" accessibilityLabel={t('Save')}>
                <Icon name="heart" size={20} color={saved ? C.red : C.k} fill={saved} width={1.9} />
              </Pressable>
              <Pressable onPress={share} hitSlop={6} style={st.tool} accessibilityRole="button" accessibilityLabel={t('Share')}>
                <Icon name="share" size={19} color={C.k} width={1.9} />
              </Pressable>
            </Glass>
          </View>
        </View>
        {photos.length > 1 ? (
          <View style={st.dots}>
            {photos.map((_, k) => <View key={k} style={[st.dot, { backgroundColor: k === photo ? C.k : C.line2 }, k === photo && { width: 18 }]} />)}
          </View>
        ) : null}

        <View style={{ paddingHorizontal: 20, paddingTop: 14 }}>
          {/* seller line */}
          {seller ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={[st.miniAv, { backgroundColor: C.y }]}>
                {seller.avatar ? <Image source={{ uri: seller.avatar }} style={{ width: 24, height: 24 }} /> : <T w="b" size={11} color="#141414">{(seller.name || '?').slice(0, 1).toUpperCase()}</T>}
              </View>
              <T w="s" size={13.5} color={C.g} lines={1} style={{ flexShrink: 1 }}>{seller.name}</T>
              {seller.verified ? <Icon name="vbadge" size={16} color={C.y} /> : null}
              <View style={{ flex: 1 }} />
              {ad.views7 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon name="eye" size={15} color={C.g2} />
                  <T size={12.5} color={C.g2}>{String(ad.views7)}</T>
                </View>
              ) : null}
            </View>
          ) : !ad ? (
            <Skel w="45%" h={14} />
          ) : null}

          {/* title + price */}
          {!ad && !title ? <Skel w="84%" h={26} style={{ marginTop: 10 }} /> : (
            <T w="b" size={25} style={{ marginTop: 10, letterSpacing: getLang() === 'ne' ? 0 : -0.5 }}>{title}</T>
          )}
          {ad && !ad.price ? null : ad ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              <T w="b" size={27} style={{ letterSpacing: -0.5 }}>{ad.price.value}</T>
              {ad.price.suffix ? <T size={14.5} color={C.g} style={{ marginBottom: 4 }}>{ad.price.suffix}</T> : null}
              {was ? <T size={15} color={C.g2} style={{ textDecorationLine: 'line-through', marginBottom: 3 }}>{was}</T> : null}
              {ad.price.note ? <View style={[st.note, { backgroundColor: C.y }]}><T w="s" size={12} color="#141414">{ad.price.note}</T></View> : null}
            </View>
          ) : card?.p ? (
            <T w="b" size={27} style={{ marginTop: 10 }}>{card.p}</T>
          ) : <Skel w="42%" h={26} style={{ marginTop: 10 }} />}

          {ad && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
            <PublicComments ad={ad} navigation={navigation} active={active} onOpenChange={setCommentsOpen} />
            <Button small kind="o" icon="share" testID="ad-qr" style={{ flex: 1 }} onPress={share}
              title={lang === 'ne' ? 'QR सेयर' : 'Share QR'} />
          </View>}

          {/* where / when / what – as chips */}
          {ad ? (
            <View style={[st.chips, { backgroundColor: C.soft }]}>
              {(ad.meta || []).map((m, k) => (
                <View key={k} style={[st.mchip, { backgroundColor: C.card }]}>
                  <Icon name={META_IC[m.icon] || m.icon} size={14} color={C.g} />
                  <T w="m" size={12.5} lines={1} style={{ flexShrink: 1 }}>{m.text}</T>
                </View>
              ))}
            </View>
          ) : (
            <View style={{ marginTop: 16, gap: 10 }}>
              <Skel w="80%" />
              <Skel w="60%" />
            </View>
          )}

          {sold ? (
            <View style={[st.soldBox, { backgroundColor: C.ySoft }]}>
              <T w="m" size={14}>{t('This ad is no longer available.')}</T>
            </View>
          ) : null}

          {tiles.length ? (
            <Fold title={t('Characteristics')} open={open.details} onToggle={() => setOpen({ ...open, details: !open.details })}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {tiles.map((x, k) => (
                  <View key={k} style={[st.tile, { width: (W - 40 - 10) / 2, backgroundColor: C.card, borderColor: C.line }]}>
                    <T size={11.5} color={C.g2}>{x.label}</T>
                    <T w="s" size={14.5} style={{ marginTop: 2 }}>{x.value || x.phone}</T>
                  </View>
                ))}
              </View>
            </Fold>
          ) : null}

          {desc ? (
            <Fold title={t('Description')} open={open.desc} onToggle={() => setOpen({ ...open, desc: !open.desc })}>
              <T size={15} color={C.k} style={{ lineHeight: lang === 'ne' ? 25 : 23, opacity: 0.88 }}>{desc}</T>
            </Fold>
          ) : null}

          {ad && <MapPreview ad={ad} />}

          {/* seller card */}
          {seller ? (
            <View style={[st.seller, { backgroundColor: C.card, borderColor: C.line }, shadow()]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={[st.av, { backgroundColor: C.y }]}>
                  {seller.avatar ? <Image source={{ uri: seller.avatar }} style={{ width: 54, height: 54 }} /> : <T w="b" size={20} color="#141414">{(seller.name || '?').slice(0, 1).toUpperCase()}</T>}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <T w="b" size={16} lines={1} style={{ flexShrink: 1 }}>{seller.name}</T>
                    {seller.verified ? <Icon name="vbadge" size={17} color={C.y} /> : null}
                  </View>
                  <T size={12.5} color={C.g} lines={1}>{[seller.type, seller.since ? t('Member since %s', seller.since) : ''].filter(Boolean).join(' · ')}</T>
                </View>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 16 }}>
                <IconButton name="chat" size={50} bg="glass" onPress={chat} label={t('Chat')} />
                <IconButton name="call" size={50} bg="glass" onPress={call} label={t('Call')} />
                <IconButton name="whatsapp" size={50} bg="soft" color={C.wa} onPress={whatsapp} label={t('WhatsApp')} />
              </View>
              {seller.id ? (
                <Button kind="o" small iconRight="arrow" title={seller.ads ? t('See all %s ads', seller.ads) : t('See all')} onPress={() => { navigation.goBack(); setTimeout(() => goTab('listings', { advertiser: seller.id, advName: seller.name, key: Date.now() }), 260); }} style={{ marginTop: 14 }} />
              ) : null}
            </View>
          ) : null}

          {ad ? (
            <Pressable hitSlop={6} onPress={() => setReport(true)} style={({ pressed }) => [st.reportPill, { backgroundColor: C.ySoft }, pressed && { opacity: 0.7 }]} accessibilityRole="button">
              <Icon name="flag" size={14} color={C.k} />
              <T w="m" size={12.5}>{t('Report this ad')}</T>
            </Pressable>
          ) : null}

          {ad && <BusinessAd name="ad_banner" placement={B.data?.placements?.ad_banner} width={W - 40} active={showAds} />}
        </View>
        <MoreAds title={t('Featured ads')} items={featured} navigation={navigation} />
        <View style={{ paddingHorizontal: 20 }}>
          {ad && <BusinessAd name="ad_square" placement={B.data?.placements?.ad_square} width={W - 40} active={showAds} />}
        </View>

        <MoreAds title={t('Recommended')} items={similar} navigation={navigation} loading={fetchingSimilar} />

      </ScrollView>

      {/* [Call] [Chat] over a soft fade */}
      {ad && sold ? (
        <View style={[st.barWrap, { alignItems: 'center', paddingBottom: Math.max(insets.bottom, 14) }]} pointerEvents="box-none">
          <CloseX onPress={() => navigation.goBack()} />
        </View>
      ) : null}
      {!ad ? (
        <View style={[st.barWrap, { alignItems: 'center', paddingBottom: Math.max(insets.bottom, 14) }]} pointerEvents="box-none">
          <CloseX onPress={() => navigation.goBack()} />
        </View>
      ) : null}
      {ad && !sold ? (
        <View style={st.barWrap} pointerEvents="box-none">
          <LinearGradient pointerEvents="none" colors={[C.bg + '00', C.bg + '35', C.bg + '88']} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
          <View style={[st.bar, { paddingBottom: Math.max(insets.bottom, 14) }]}>
            <View style={{ flex: 1 }}><Button glass kind="o" icon={compactCall ? undefined : 'call'} title={phone || t('Call')}
              style={compactCall ? { paddingHorizontal: 4 } : st.contact} busy={busy === 'call'} onPress={call} /></View>
            <CloseX onPress={() => navigation.goBack()} />
            <View style={{ flex: 1 }}><Button glass icon="chat" title={t('Chat')} style={st.contact} onPress={chat} /></View>
          </View>
        </View>
      ) : null}

      <AdShare ad={ad || card} open={sharing} onClose={() => setSharing(false)} />
      <Modal visible={big > -1} transparent animationType="fade" onRequestClose={() => setBig(-1)} statusBarTranslucent>
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          {big >= 0 && <ZoomPhotos photos={photos} index={big} setIndex={setBig} bottom={Math.max(insets.bottom,18)} />}
          <View style={[st.bigClose, { bottom: Math.max(insets.bottom, 18) }]}>
            <CloseX onPress={() => setBig(-1)} />
          </View>
        </View>
      </Modal>

      <Sheet open={report} onClose={() => setReport(false)} title={t('Report this ad')} right={<Button small title={t('Send report')} disabled={!reason} busy={busy === 'report'} onPress={sendReport} />}>
        <T size={14} color={C.g} center style={{ marginBottom: 6 }}>{t('Why are you reporting this ad?')}</T>
        {((config && config.report_reasons) || []).map((r) => (
          <Pressable key={r.key} style={[st.reason, { borderBottomColor: C.line }]} onPress={() => setReason(r.key)} accessibilityRole="radio" accessibilityState={{ checked: reason === r.key }}>
            <View style={[st.radio, { borderColor: C.line2 }, reason === r.key && { borderColor: C.k, borderWidth: 6 }]} />
            <T w="m" style={{ flex: 1 }}>{r.label}</T>
          </Pressable>
        ))}
        <Input placeholder={t('Add a note (optional)')} value={note} onChangeText={setNote} maxLength={500} style={{ marginTop: 12 }} />
      </Sheet>
    </View>
  );
}

const st = StyleSheet.create({
  photo: { overflow: 'hidden' },
  photoBottom: { position: 'absolute', left: 14, right: 14, bottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { height: 30, paddingHorizontal: 12, borderRadius: 15, justifyContent: 'center' },
  enlarge: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  bigClose: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  photoTop: { position: 'absolute', left: 14, right: 14, top: 18, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  off: { height: 28, paddingHorizontal: 11, borderRadius: 14, justifyContent: 'center' },
  tools: { flexDirection: 'row', borderRadius: 26, padding: 4, gap: 2 },
  tool: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 12 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  miniAv: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  note: { borderRadius: 999, paddingHorizontal: 11, paddingVertical: 4, marginBottom: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 6, borderRadius: 24, marginTop: 16 },
  mchip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 12, borderRadius: 17, maxWidth: '100%' },
  soldBox: { marginTop: 14, borderRadius: 18, padding: 14 },
  fold: { borderBottomWidth: 1, marginTop: 8 },
  foldHead: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
  tile: { borderRadius: R.tile, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11 },
  seller: { marginTop: 22, borderRadius: 26, borderWidth: 1, padding: 16 },
  av: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  report: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'center', marginTop: 24, padding: 10 },
  barWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 34 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  contact: { paddingHorizontal: 8 },
  reportPill: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: 13, borderRadius: 16, marginTop: 14 },
  reason: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, borderBottomWidth: 1 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2 },
});
