// A page visit may present one campaign. A failed image never blocks the screen
// or starts the WordPress cooldown. Backgrounding cancels a pending impression.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Keyboard, Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useData, remembered } from '../cache';
import { t } from '../i18n';
import { eligible, roadblockPage, roadblockPlan } from '../roadblock';
import * as store from '../storage';
import { BannerCard, ClearIcon, T } from './index';
import { openBusinessAd } from './BusinessAd';
import { useSheetOpen } from './Sheet';

export const RoadblockStatus = React.createContext(null);
const TTL = 300000;
const LAST = 'roadblock_last';

export default function Roadblock({ navigation, tab, tabParams, route }) {
  const { data, error, reload } = useData('/banners', null, { ttl: TTL });
  const [active, setActive] = useState(AppState.currentState !== 'background');
  const [typing, setTyping] = useState(false);
  const busy = useSheetOpen();
  const history = useRef({ tab: '', visits: new Set(), last: 0 });
  const base = tab + ':' + (tabParams?.key ?? '');
  const visit = route?.key ?? base;
  const page = roadblockPage(route?.name || tab, route ? route.params : tabParams);
  const plan = useMemo(() => roadblockPlan(data, page), [data, page]);

  useEffect(() => {
    const app = AppState.addEventListener('change', state => {
      setActive(state === 'active');
      if (state === 'active') reload(false);
    });
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => { app.remove(); show.remove(); hide.remove(); };
  }, [reload]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => reload(false), TTL);
    return () => clearInterval(timer);
  }, [active, reload]);

  useEffect(() => {
    if (history.current.tab !== base) {
      history.current.tab = base;
      history.current.visits.clear();
    }
  }, [base]);

  const record = () => {
    if (history.current.visits.has(visit)) return false;
    const now = Date.now();
    history.current.visits.add(visit);
    history.current.last = now;
    store.set(LAST, now);
    return true;
  };
  if (route?.closing || busy || typing || !active || !plan || error) return null;
  return <Campaign key={visit} visit={visit} plan={plan} history={history} record={record} navigation={navigation} />;
}

function Campaign({ history, record, visit, plan, navigation }) {
  const [item, setItem] = useState(null);
  const [visible, setVisible] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const w = Math.min(320, width - 32, (height - insets.top - insets.bottom - 80) * 2 / 3);
  useEffect(() => {
    if (history.current.visits.has(visit)) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const [stored, feed] = await Promise.all([store.get(LAST, 0), remembered('/banners', null)]);
      // Don't show an expired offline copy of an old campaign.
      if (cancelled || !feed || Date.now() - feed.at > TTL || history.current.visits.has(visit)) return;
      if (eligible(plan, Math.max(stored, history.current.last), Date.now())) {
        setItem(plan.choices[Math.floor(Math.random() * plan.choices.length)]);
      }
    }, plan.delay);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [history, visit, plan]);

  const report = React.useContext(RoadblockStatus);
  useEffect(() => {
    if (!visible || !item) return;
    report?.(true);
    return () => report?.(false);
  }, [visible, item, report]);
  const close = () => setItem(null);
  useEffect(() => {
    if (!visible || !item || (!plan.lock && !plan.auto)) return;
    const start = Date.now();
    const timer = setInterval(() => {
      const seconds = Math.floor((Date.now() - start) / 1000);
      setElapsed(seconds);
      if (plan.auto && seconds >= plan.auto) close();
      if ((!plan.auto && seconds >= plan.lock) || (plan.auto && seconds >= plan.auto)) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [visible, item, plan.lock, plan.auto]);

  if (!item || !plan.choices.some(candidate => candidate.img === item.img && candidate.id === item.id) || w < 100) return null;
  if (!visible) {
    return <Image accessible={false} pointerEvents="none" source={{ uri: item.img }} style={styles.preload}
      onError={close} onLoad={() => { if (record()) setVisible(true); }} />;
  }
  const locked = elapsed < plan.lock;
  const dismiss = () => { if (!locked) close(); };
  const label = locked ? t('Close in %s', plan.lock - elapsed) : t('Close');
  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismiss}>
      <View style={[styles.backdrop, { paddingTop: insets.top, paddingBottom: insets.bottom }]} accessibilityViewIsModal onAccessibilityEscape={dismiss}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={dismiss} />
        <View style={{ width: w }}>
          <View style={styles.controls}>
            <T w="s" size={12} color="#fff">{t('Advertisement')}</T>
            <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: locked }}
              disabled={locked} hitSlop={5} onPress={dismiss} style={locked ? styles.close : undefined}>
              {locked ? <T w="s" size={13} color="#141414">{label}</T> : <ClearIcon size={24} />}
            </Pressable>
          </View>
          <BannerCard item={item} ratio={2 / 3} style={{ width: w, borderRadius: 18 }}
            onPress={() => { close(); openBusinessAd(navigation, item); }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  preload: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(10,10,10,.72)' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  close: { minWidth: 36, height: 36, paddingHorizontal: 10, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});
