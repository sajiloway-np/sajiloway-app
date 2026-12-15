// One ad: photos, price, details, description, seller, similar ads, call / chat / WhatsApp, save, share, report.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, R, shadow } from '../theme';
import { t } from '../i18n';
import { get, post } from '../api';
import { useApp } from '../state';
import { goTab } from '../nav';
import { follow, openWeb } from '../links';
import { AdCard, BannerCard, Button, Card, Empty, Icon, IconButton, Input, Skel, T, toast } from '../ui';
import Sheet from '../ui/Sheet';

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

export default function Ad({ navigation, route }) {
  const { id, card } = route.params || {};
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const W = Math.min(width, 760);
  const app = useApp();
  const { token, isSaved, toggleSaved, config, lang } = app;
  const [ad, setAd] = useState(null);
  const [err, setErr] = useState('');
  const [photo, setPhoto] = useState(0);
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState('');
  const [banner, setBanner] = useState(null);
  const [report, setReport] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [more, setMore] = useState(false);
  const [similar, setSimilar] = useState([]);
  const viewed = useRef(false);
  const y = useRef(new Animated.Value(0)).current;

  const load = async () => {
    setErr('');
    try {
      const a = await get('/items/' + (+id || 0));
      setAd(a);
      if (!viewed.current) {
        viewed.current = true;
        post('/items/' + a.id + '/view', {}).catch(() => {});
      }
      // Similar ads: the website's list, or the newest in the same category.
      if (a.similar && a.similar.length) setSimilar(a.similar);
      else if (a.category) {
        get('/listings', { cat: a.category, per_page: 7, sort: 'new' })
          .then((r) => setSimilar((r.items || []).filter((x) => x.id !== a.id).slice(0, 6)))
          .catch(() => {});
      }
    } catch (e) {
      setErr(e.status === 404 ? t('This ad is no longer available.') : e.message);
    }
  };

  useEffect(() => {
    load();
    get('/banners')
      .then((b) => setBanner(b && b.placements && b.placements.ad_banner && b.placements.ad_banner.items[0]))
      .catch(() => {});
  }, [id, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const photos = ad ? (ad.photos && ad.photos.length ? ad.photos : []) : card && card.ims ? card.ims : card && card.img ? [card.img] : [];
  const title = ad ? ad.title : card ? card.t : '';
  const sold = ad ? !!ad.sold : card ? !!card.so : false;
  const saved = isSaved(id);

  const needSignIn = () => {
    toast(t('Sign in to see the phone number.'));
    goTab('account');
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
      if (r && r.n) {
        const url = 'https://wa.me/' + r.n + (r.text ? '?text=' + encodeURIComponent(r.text) : '');
        Linking.openURL(url).catch(() => toast(t('Something went wrong. Please try again.')));
      }
    } catch (e) {
      toast(e.message);
    }
    setBusy('');
  };

  const chat = () => {
    toast(t('Chat with sellers arrives in the next update. For now it opens on the website.'));
    setTimeout(() => openWeb(ad.url), 700);
  };

  const share = () => {
    if (!ad) return;
    Share.share({ message: ad.title + '\n' + ad.url, url: ad.url, title: ad.title }).catch(() => {});
  };

  const save = async () => {
    const on = await toggleSaved(id);
    toast(on ? t('Saved to your favourites') : t('Removed from saved'));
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

  const fade = y.interpolate({ inputRange: [W * 0.78 - insets.top - 90, W * 0.78 - insets.top - 50], outputRange: [0, 1], extrapolate: 'clamp' });
  const top = (
    <View style={[s.topBar, { top: insets.top + 6 }]} pointerEvents="box-none">
      <Animated.View pointerEvents="none" style={[s.topBg, { top: -(insets.top + 6), height: insets.top + 62, opacity: fade }]}>
        <T w="s" size={15} lines={1} style={{ position: 'absolute', left: 60, right: 110, bottom: 18 }}>{title}</T>
      </Animated.View>
      <IconButton name="back" onPress={() => navigation.goBack()} label={t('Back')} style={shadow} border={false} />
      <View style={{ flex: 1 }} />
      <IconButton name="share" onPress={share} label={t('Share')} style={shadow} border={false} />
      <IconButton name="heart" onPress={save} label={t('Save')} fill={saved} color={saved ? C.red : C.k} style={shadow} border={false} />
    </View>
  );

  if (err) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 60 }}>
        {top}
        <Empty icon="ads" title={err} button={t('Try again')} onPress={load} />
      </View>
    );
  }

  const tiles = ad ? (ad.tiles || []).filter((x) => (x.value || x.phone) && x.cls !== 'hl') : [];
  const desc = ad ? htmlText(ad.description) : '';
  const longDesc = desc.length > 420;
  const seller = ad && ad.seller;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Animated.ScrollView
        contentContainerStyle={{ paddingBottom: 120 + insets.bottom, width: W, alignSelf: 'center' }}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: Platform.OS !== 'web' })}
      >
        {/* photos */}
        <View style={{ width: W, height: W * 0.78, backgroundColor: C.soft }}>
          {photos.length ? (
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setPhoto(Math.round(e.nativeEvent.contentOffset.x / W))} scrollEventThrottle={16}>
              {photos.map((u, k) => (
                <Image key={k} source={{ uri: u }} style={{ width: W, height: W * 0.78 }} contentFit="cover" transition={150} accessibilityLabel={t('Photo %1$s of %2$s', k + 1, photos.length)} />
              ))}
            </ScrollView>
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="camera" size={40} color={C.g3} />
            </View>
          )}
          {photos.length > 1 ? (
            <View style={s.count}>
              <T w="s" size={12} color="#fff">{photo + 1} / {photos.length}</T>
            </View>
          ) : null}
          {sold ? (
            <View style={[s.count, { left: 14, right: undefined, backgroundColor: C.k }]}>
              <T w="s" size={12} color="#fff">{t('Sold')}</T>
            </View>
          ) : null}
        </View>

        <View style={{ padding: 18 }}>
          {/* title + price */}
          <T w="b" size={22} style={{ letterSpacing: lang === 'ne' ? 0 : -0.3 }}>{title}</T>
          {ad ? (
            <View style={{ marginTop: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 }}>
                <T w="b" size={26} style={{ letterSpacing: -0.4 }}>{ad.price.value}</T>
                {ad.price.suffix ? <T size={15} color={C.g}>{ad.price.suffix}</T> : null}
                {ad.price.was ? <T size={15} color={C.g2} style={{ textDecorationLine: 'line-through' }}>{ad.price.was}</T> : null}
              </View>
              {ad.price.note ? (
                <View style={s.note}>
                  <T w="s" size={12}>{ad.price.note}</T>
                </View>
              ) : null}
            </View>
          ) : card ? (
            <T w="b" size={26} style={{ marginTop: 10 }}>{card.p}</T>
          ) : null}

          {/* where, when */}
          {ad ? (
            <View style={{ marginTop: 14, gap: 8 }}>
              {(ad.meta || []).map((m, k) => (
                <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Icon name={META_IC[m.icon] || m.icon} size={18} color={C.g} />
                  <T size={14} color={C.g} style={{ flex: 1 }}>{m.text}</T>
                </View>
              ))}
            </View>
          ) : (
            <View style={{ marginTop: 16, gap: 10 }}>
              <Skel w="70%" />
              <Skel w="50%" />
              <Skel w="60%" />
            </View>
          )}

          {sold ? (
            <Card style={{ marginTop: 16, backgroundColor: C.ySoft, borderColor: C.ySoft2 }} pad={14}>
              <T w="m" size={14}>{t('This ad is no longer available.')}</T>
            </Card>
          ) : null}

          {/* details */}
          {tiles.length ? (
            <View style={{ marginTop: 24 }}>
              <T w="b" size={18} style={{ marginBottom: 10 }}>{t('Details')}</T>
              <View style={s.tiles}>
                {tiles.map((x, k) => (
                  <View key={k} style={[s.tile, { width: (W - 36 - 10) / 2 }]}>
                    <T size={12} color={C.g2} lines={1}>{x.label}</T>
                    <T w="s" size={14.5} lines={2} style={{ marginTop: 2 }}>{x.value || x.phone}</T>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* description */}
          {desc ? (
            <View style={{ marginTop: 24 }}>
              <T w="b" size={18} style={{ marginBottom: 8 }}>{t('Description')}</T>
              <T size={15} color="#2b2b2b" style={{ lineHeight: lang === 'ne' ? 25 : 23 }} lines={longDesc && !more ? 8 : undefined}>{desc}</T>
              {longDesc ? (
                <Pressable onPress={() => setMore(!more)} hitSlop={8} style={{ marginTop: 6 }}>
                  <T w="s" size={14} style={{ textDecorationLine: 'underline' }}>{more ? '−' : t('See all')}</T>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {/* seller */}
          {seller ? (
            <Card style={{ marginTop: 24 }}>
              <T size={12.5} color={C.g2} style={{ marginBottom: 10 }}>{t('Seller')}</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={s.avatar}>
                  {seller.avatar ? <Image source={{ uri: seller.avatar }} style={{ width: 52, height: 52 }} /> : <T w="b" size={20}>{(seller.name || '?').slice(0, 1).toUpperCase()}</T>}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <T w="b" size={16} lines={1} style={{ flexShrink: 1 }}>{seller.name}</T>
                    {seller.verified ? <Icon name="verified" size={18} color={C.blue} /> : null}
                  </View>
                  <T size={13} color={C.g} lines={1}>
                    {[seller.type, seller.since ? t('Member since %s', seller.since) : '', seller.ads ? t('%s ads posted', seller.ads) : ''].filter(Boolean).join(' · ')}
                  </T>
                </View>
              </View>
              {seller.url ? <Button kind="o" small title={t('See all')} icon="ads" onPress={() => openWeb(seller.url)} style={{ marginTop: 14 }} /> : null}
            </Card>
          ) : null}

          {banner ? <BannerCard item={banner} height={110} style={{ marginTop: 20 }} onPress={() => follow(navigation, banner.link, banner.app)} /> : null}

          {ad ? (
            <Pressable onPress={() => setReport(true)} style={s.report} accessibilityRole="button">
              <Icon name="flag" size={17} color={C.g} />
              <T w="m" size={14} color={C.g}>{t('Report this ad')}</T>
            </Pressable>
          ) : null}
        </View>

        {similar.length ? (
          <View>
            <T w="b" size={18} style={{ paddingHorizontal: 18, marginBottom: 12 }}>{t('Similar ads')}</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, gap: 12 }}>
              {similar.map((x) => (
                <AdCard key={x.id} ad={x} width={170} onPress={() => navigation.push('Ad', { id: x.id, card: x })} />
              ))}
            </ScrollView>
          </View>
        ) : null}
      </Animated.ScrollView>

      {top}

      {/* contact bar */}
      {ad && !sold ? (
        <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={{ flexDirection: 'row', gap: 10, width: '100%', maxWidth: 724, alignSelf: 'center' }}>
            <Button kind="k" icon="call" title={phone || t('Call')} busy={busy === 'call'} onPress={call} full={false} style={{ flex: 1 }} />
            <Button icon="chat" title={t('Chat')} onPress={chat} full={false} style={{ flex: 1 }} />
            <IconButton name="whatsapp" size={52} onPress={whatsapp} label={t('WhatsApp')} color="#128C7E" />
          </View>
        </View>
      ) : null}

      <Sheet
        open={report}
        onClose={() => setReport(false)}
        title={t('Report this ad')}
        footer={<Button title={t('Send report')} disabled={!reason} busy={busy === 'report'} onPress={sendReport} />}
      >
        <T size={14} color={C.g} style={{ marginBottom: 6 }}>{t('Why are you reporting this ad?')}</T>
        {((config && config.report_reasons) || []).map((r) => (
          <Pressable key={r.key} style={s.reason} onPress={() => setReason(r.key)} accessibilityRole="radio" accessibilityState={{ checked: reason === r.key }}>
            <View style={[s.radio, reason === r.key && { borderColor: C.k, borderWidth: 6 }]} />
            <T w="m" style={{ flex: 1 }}>{r.label}</T>
          </Pressable>
        ))}
        <Input placeholder={t('Add a note (optional)')} value={note} onChangeText={setNote} maxLength={500} style={{ marginTop: 12, marginBottom: 8 }} />
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  topBar: { position: 'absolute', left: 14, right: 14, flexDirection: 'row', gap: 10 },
  topBg: { position: 'absolute', left: -14, right: -14, backgroundColor: C.bg, borderBottomWidth: 1, borderBottomColor: C.line },
  count: { position: 'absolute', right: 14, bottom: 14, backgroundColor: 'rgba(20,20,20,.7)', borderRadius: R.pill, paddingHorizontal: 11, paddingVertical: 5 },
  note: { alignSelf: 'flex-start', marginTop: 8, backgroundColor: C.y, borderRadius: R.pill, paddingHorizontal: 11, paddingVertical: 4 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { backgroundColor: C.card, borderRadius: R.tile, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 11 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.y, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  report: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'center', marginTop: 22, padding: 10 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,.97)', borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12, paddingHorizontal: 16 },
  reason: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, borderBottomWidth: 1, borderBottomColor: C.line },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.line2 },
});
