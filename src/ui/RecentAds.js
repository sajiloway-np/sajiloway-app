import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { t } from '../i18n';
import { clearViewed, loadViewed } from '../recent';
import { useApp } from '../state';
import { C } from '../theme';
import { AdCard, Button, Section, T, toast } from './index';

/** @type {import('react-native').ViewStyle & Pick<React.CSSProperties, 'scrollSnapType' | 'scrollPaddingLeft'>} */
const webList = { scrollSnapType: 'x mandatory', scrollPaddingLeft: 18 };
/** @type {import('react-native').ViewStyle & Pick<React.CSSProperties, 'scrollSnapAlign'>} */
const webCard = { scrollSnapAlign: 'start' };

export default function RecentAds({ navigation, active = true, listings = false }) {
  const { width } = useWindowDimensions();
  const { lang, isSaved, toggleSaved, token, me } = useApp();
  const member = token ? me?.me?.id || null : 0;
  const ne = lang === 'ne';
  const cols = width >= 600 ? 3 : 2;
  const [result, setResult] = useState(null);
  const [retry, setRetry] = useState(0);
  const current = result?.member === member && result?.lang === lang ? result : null;

  useEffect(() => {
    if (!active || member == null) return;
    let visible = true;
    loadViewed(member).then(ads => {
      if (visible) setResult({ member, lang, ads });
    }).catch(() => {
      if (visible) setResult({ member, lang, error: true });
    });
    return () => { visible = false; };
  }, [active, member, lang, retry]);

  const clear = () => {
    clearViewed(member);
    setResult({ member, lang, ads: [] });
    setRetry(n => n + 1);
  };
  const save = async id => {
    const on = await toggleSaved(id);
    toast(on === null ? t('Something went wrong. Please try again.') : on ? t('Saved to your favourites') : t('Removed from saved'));
  };
  if (!current) return null;
  const peek = current.ads?.length > cols ? 18 : 0;
  const cardWidth = Math.floor((Math.min(width, 760) - 36 - peek - (cols - 1) * 12) / cols);
  return (
    <View testID="recent-ads">
      <Section title={ne ? 'भर्खरै हेरिएका' : 'Recently Viewed'}
        sub={listings ? (ne ? 'तपाईंले हेरेका विज्ञापन' : 'Your browsing history')
          : (ne ? 'जहाँ छोड्नुभएको थियो, त्यहीँबाट सुरु गर्नुहोस्।' : 'Pick up where you left off.')}
        action={current.error || current.ads.length ? (ne ? 'हटाउनुहोस्' : 'Clear') : undefined} onAction={clear}>
        {current.error ? (
          <View style={{ paddingHorizontal: 18, gap: 10 }}>
            <T size={14} color={C.g}>{t('Something went wrong. Please try again.')}</T>
            <Button small full={false} title={t('Try again')} onPress={() => setRetry(n => n + 1)} />
          </View>
        ) : current.ads.length ? (
          <ScrollView key={member + ':' + current.ads[0].id} horizontal testID="recent-slider"
            directionalLockEnabled nestedScrollEnabled showsHorizontalScrollIndicator={false}
            snapToInterval={cardWidth + 12} decelerationRate="fast"
            style={Platform.OS === 'web' ? webList : undefined}
            contentContainerStyle={{ paddingHorizontal: 18, gap: 12 }}>
            {current.ads.map(ad => (
              <View key={ad.id} style={{ width: cardWidth, gap: 8, justifyContent: 'space-between', ...(Platform.OS === 'web' && webCard) }}>
                <AdCard ad={ad} width={cardWidth} saved={isSaved(ad.id)} onSave={() => save(ad.id)}
                  onPress={() => navigation.navigate('Ad', { id: ad.id, card: ad })} />
                {!ad.so && <Button small kind="o" icon="chat" title={ne ? 'सम्पर्क' : 'Contact'}
                  onPress={() => navigation.push('Account', { section: 'chat', listing: ad.id, title: ad.t })} />}
              </View>
            ))}
          </ScrollView>
        ) : (
          <T size={14} color={C.g} style={{ paddingHorizontal: 18 }}>
            {ne ? 'तपाईंले खोलेका विज्ञापन यहाँ देखिन्छन्।' : 'Ads you open will appear here.'}
          </T>
        )}
      </Section>
    </View>
  );
}
