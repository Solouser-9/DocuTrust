import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { type } from '../core/theme/typography';
import { spacing } from '../core/theme/spacing';
import SkeletonRow from './SkeletonRow';

const Chevron = () => {
  const styles = useThemedStyles(makeStyles);
  return (
  <View style={styles.chevron} />
);
};

// Common chrome for every screen: parchment canvas, serif header, safe area,
// keyboard-safe scroll body with optional pull-to-refresh and skeleton loading.
export default function Screen({
  title,
  eyebrow,
  onBack,
  headerRight,
  children,
  scroll = true,
  loading = false,
  refreshing,
  onRefresh,
  footer,
  padded = true,
}) {
  const { palette } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const contentBottomPadding = Math.max(spacing(12), insets.bottom + spacing(4));
  const refreshControl = onRefresh
    ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={palette.slate} colors={[palette.amber]} />
    : undefined;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView style={styles.keyboardView} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.header}>
          {onBack ? (
            <TouchableOpacity style={styles.back} onPress={onBack} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Chevron />
            </TouchableOpacity>
          ) : (
            <View style={styles.back} />
          )}
          <View style={styles.heading}>
            {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
            {title ? <Text style={styles.title}>{title}</Text> : null}
          </View>
          {headerRight}
        </View>

        {scroll ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.body, { paddingBottom: contentBottomPadding }, !padded && styles.bodyNoPadding, { flexGrow: 1 }]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            refreshControl={refreshControl}
          >
            {loading ? [0, 1, 2, 3].map((i) => <SkeletonRow key={i} />) : children}
          </ScrollView>
        ) : (
          <View style={[styles.body, styles.flexBody, { paddingBottom: contentBottomPadding }, !padded && styles.bodyNoPadding]}>
            {loading ? [0, 1, 2].map((i) => <SkeletonRow key={i} />) : children}
          </View>
        )}
        {footer ? <View style={{ paddingBottom: insets.bottom }}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.parchment },
  keyboardView: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing(4),
    paddingTop: spacing(2),
    paddingBottom: spacing(3),
    minHeight: 64,
  },
  back: { width: 40, alignItems: 'flex-start', justifyContent: 'center' },
  chevron: {
    width: 9,
    height: 9,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: palette.amberText,
    transform: [{ rotate: '45deg' }],
  },
  heading: { flex: 1 },
  eyebrow: { ...type.micro, color: palette.amberText, marginBottom: 2 },
  title: { ...type.title },
  body: { paddingHorizontal: spacing(4), paddingBottom: spacing(12) },
  bodyNoPadding: { paddingHorizontal: 0 },
  scroll: { flex: 1 },
  flexBody: { flex: 1 },
});