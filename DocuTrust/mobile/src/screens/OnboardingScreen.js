import React, { useRef, useState } from 'react';
import { Dimensions, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { radius } from '../core/theme/radius';
import { spacing } from '../core/theme/spacing';
import { SERIF, type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { OnboardingPresenter } from '../microservices/auth/presenters';
import AppButton from '../components/AppButton';

const { width } = Dimensions.get('window');
const ONBOARDING_KEY = 'onboardingCompleted';

// Slide illustrations — pure RN views, no image assets or new deps.
// Vault.io-modern: near-white canvas, cream tiles, ONE royal-blue accent.
const WelcomeArt = () => {
  const styles = useThemedStyles(makeStyles);
  return (
  <View style={styles.artTile}>
    <View style={styles.docSheet}>
      <View style={[styles.docLine, { width: 44 }]} />
      <View style={[styles.docLine, { width: 30 }]} />
      <View style={[styles.docLine, { width: 44 }]} />
      <View style={styles.seal}>
        <View style={styles.sealTick} />
      </View>
    </View>
  </View>
);
};

const FeaturesArt = () => {
  const styles = useThemedStyles(makeStyles);
  return (
  <View style={styles.artTile}>
    <View style={styles.listCard}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={styles.listRow}>
          <View style={[styles.listDot, i === 1 && styles.listDotAlt]} />
          <View style={[styles.listBar, { width: 40 - i * 8 }]} />
        </View>
      ))}
    </View>
  </View>
);
};

const SecurityArt = () => {
  const styles = useThemedStyles(makeStyles);
  return (
  <View style={styles.artTile}>
    <View style={styles.lockShackle} />
    <View style={styles.lockBody}>
      <View style={styles.lockKeyhole} />
    </View>
  </View>
);
};

// Three-slide carousel: Welcome -> Features -> Security. Each slide pairs an
// illustration with a serif title and body copy; dots mark progress.
const SLIDES = [
  {
    key: 'welcome',
    title: 'Welcome to DocuTrust',
    body: 'Every important record in one encrypted vault — upload, organise and find any document in seconds, no cupboards or scattered folders.',
    Art: WelcomeArt,
  },
  {
    key: 'features',
    title: 'Proof built into every file',
    body: 'Documents are fingerprinted with SHA-256 the moment they arrive, versions are tracked, and expiring records surface before it is too late.',
    Art: FeaturesArt,
  },
  {
    key: 'security',
    title: 'Locked down by default',
    body: 'AES-256-GCM encryption at rest, multi-factor sign-in and verification links that prove a file is genuine without ever releasing it.',
    Art: SecurityArt,
  },
];

// Finishing (Skip or Get started) marks onboardingCompleted in AsyncStorage so
// the flow never shows again, then hands off to the presenter (Login replace).
export default function OnboardingScreen({ navigation }) {
  const styles = useThemedStyles(makeStyles);
  const presenter = usePresenter(() => new OnboardingPresenter(navigation))[1];
  const [index, setIndex] = useState(0);
  const listRef = useRef(null);
  const isLast = index >= SLIDES.length - 1;

  const onScroll = (event) => {
    const next = Math.min(SLIDES.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.x / width)));
    setIndex(next);
  };

  const finish = async () => {
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    } catch (e) {
      // Never trap the user on onboarding because of a storage failure.
    }
    presenter.complete();
  };

  const advance = () => {
    if (isLast) {
      finish();
      return;
    }
    if (listRef.current) listRef.current.scrollToIndex({ index: index + 1, animated: true });
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.skipRow}>
        <TouchableOpacity onPress={finish} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Text style={styles.skip}>Skip</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.key}
        onMomentumScrollEnd={onScroll}
        renderItem={({ item }) => (
          <View style={styles.page}>
            <item.Art />
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((slide, i) => (
            <View key={slide.key} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <AppButton label={isLast ? 'Get started' : 'Next'} variant="amber" onPress={advance} style={styles.cta} />
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.parchment },
  skipRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: spacing(4), paddingTop: spacing(2) },
  skip: { color: palette.slate, fontSize: 14, fontWeight: '600' },
  page: { width, paddingHorizontal: spacing(7), alignItems: 'center', justifyContent: 'center', flex: 1 },
  artTile: {
    width: 132,
    height: 132,
    borderRadius: radius.sheet,
    backgroundColor: palette.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docSheet: { width: 76, height: 96, borderRadius: 12, backgroundColor: palette.paper, alignItems: 'center', paddingTop: spacing(4) },
  docLine: { height: 7, borderRadius: 3.5, backgroundColor: palette.line, marginBottom: spacing(2.5) },
  seal: {
    position: 'absolute',
    right: -10,
    bottom: -10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.amber,
    borderWidth: 3,
    borderColor: palette.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealTick: { width: 9, height: 16, borderRightWidth: 3, borderBottomWidth: 3, borderColor: '#FFFFFF', transform: [{ rotate: '45deg' }] },
  listCard: { width: 92, borderRadius: radius.card, backgroundColor: palette.paper, paddingHorizontal: spacing(3), paddingVertical: spacing(3.5) },
  listRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing(2.5) },
  listDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: palette.amber, marginRight: spacing(2) },
  listDotAlt: { backgroundColor: palette.sage },
  listBar: { height: 6, borderRadius: 3, backgroundColor: palette.line },
  lockShackle: {
    width: 32,
    height: 26,
    borderWidth: 6,
    borderBottomWidth: 0,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderColor: palette.amber,
    marginBottom: -4,
  },
  lockBody: { width: 52, height: 40, borderRadius: 10, backgroundColor: palette.amber, alignItems: 'center', justifyContent: 'center' },
  lockKeyhole: { width: 10, height: 10, borderRadius: 5, backgroundColor: palette.paper },
  title: { fontFamily: SERIF, fontSize: 27, lineHeight: 34, fontWeight: '700', color: palette.ink, textAlign: 'center', marginTop: spacing(6) },
  body: { ...type.body, color: palette.slate, textAlign: 'center', marginTop: spacing(3), maxWidth: 300 },
  footer: { paddingHorizontal: spacing(5), paddingBottom: spacing(6) },
  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: spacing(4) },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.line, marginRight: spacing(1.5) },
  dotActive: { backgroundColor: palette.amber, width: 18 },
  cta: { width: '100%' },
});