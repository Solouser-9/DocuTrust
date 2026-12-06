import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { radius } from '../core/theme/radius';
import { shadow } from '../core/theme/shadows';
import { spacing } from '../core/theme/spacing';
import { SERIF, type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { DashboardPresenter } from '../microservices/documents/presenters';
import { usePullRefresh } from '../core/utils/usePullRefresh';
import { AuthStore } from '../core/store/AuthStore';
import { relativeTime, daysUntil } from '../core/utils/formatters';
import { docTypeLabel } from '../microservices/documents/model';
import Screen from '../components/Screen';
import StatTile from '../components/StatTile';
import SectionHeader from '../components/SectionHeader';
import FileTabCard from '../components/FileTabCard';
import AppCard from '../components/AppCard';
import ProgressBar from '../components/ProgressBar';
import EmptyState from '../components/EmptyState';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardScreen({ navigation }) {
  const { palette, scheme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [state, presenter] = usePresenter(() => new DashboardPresenter(navigation));
  const { refreshing, onRefresh } = usePullRefresh(() => presenter.load());

  useEffect(() => {
    presenter.load();
    const unsub = navigation.addListener('focus', () => presenter.load());
    return unsub;
  }, [presenter, navigation]);

  const user = AuthStore.getState().user || {};
  const firstName = (user.fullName || 'there').split(' ')[0];

  // --- FIX: Safely fallback to empty arrays for first render ---
  const d = {
    recent: state.data?.recent || [],
    expiring: state.data?.expiring || [],
    total: state.data?.total || 0,
    sharedCount: state.data?.sharedCount || 0,
  };
  const current = Math.max(d.total - d.expiring.length, 0);
  const health = d.total ? current / d.total : 0;

  return (
      <View style={styles.screenRoot}>
        <Screen
            eyebrow={new Date().toDateString()}
            title={`${greeting()}, ${firstName}.`}
            loading={state.status === 'loading' && !d.total && !d.recent.length}
            refreshing={refreshing}
            onRefresh={onRefresh}
        >
          {/* Progress hero: vault health at a glance */}
          <AppCard style={styles.heroCard}>
            <Text style={styles.heroEyebrow}>Vault health</Text>
            <Text style={styles.heroTitle}>
              {d.total ? `${current} of ${d.total} documents current` : 'Your vault is ready'}
            </Text>
            <Text style={type.caption}>
              {d.total
                  ? (d.expiring.length
                      ? `${d.expiring.length} document${d.expiring.length === 1 ? '' : 's'} need attention before expiry.`
                      : 'Everything under seal is in good standing.')
                  : 'Seal your first document to start the ledger.'}
            </Text>
            <ProgressBar progress={health} tone="amber" style={styles.heroProgress} />
            <Text style={styles.heroFoot}>
              {d.total ? `${Math.round(health * 100)}% clear of expiry` : 'No documents under seal yet'}
            </Text>
          </AppCard>

          <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.statStrip}
              contentContainerStyle={styles.statStripContent}
          >
            <StatTile value={String(d.total)} label="Documents" onPress={() => navigation.navigate('Documents')} style={styles.statTile} />
            <StatTile value={String(d.expiring.length)} label="Expiring soon" tone="coral" onPress={() => navigation.navigate('Expiring')} style={styles.statTile} />
            <StatTile value={String(d.sharedCount)} label="Shared links" onPress={() => navigation.navigate('Shares')} style={styles.statTile} />
          </ScrollView>

          <SectionHeader eyebrow="Under seal" title="Expiring soon" actionLabel="All" onAction={() => navigation.navigate('Expiring')} />
          {d.expiring.length ? (
              <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.expiringStrip}
                  contentContainerStyle={styles.expiringStripContent}
              >
                {d.expiring.map((doc) => {
                  const left = daysUntil(doc.expiresAt);
                  const expired = left !== null && left <= 0;
                  return (
                      <TouchableOpacity key={String(doc.id)} onPress={() => navigation.navigate('DocumentDetail', { id: doc.id })} style={styles.expiringCard}>
                        <Text style={styles.expiringType}>{docTypeLabel(doc.docType)}</Text>
                        <Text style={styles.expiringTitle} numberOfLines={2}>{doc.title}</Text>
                        <View style={styles.expiringFoot}>
                          <Text style={[styles.days, expired && styles.daysExpired]}>{expired ? 'Expired' : `${left} d`}</Text>
                          <Text style={type.caption} numberOfLines={1}>{relativeTime(doc.expiresAt)}</Text>
                        </View>
                      </TouchableOpacity>
                  );
                })}
              </ScrollView>
          ) : (
              <EmptyState variant="vault" title="Nothing near expiry" message="No document expires in the next 30 days - every seal is comfortably dated." style={{ paddingVertical: spacing(3) }} />
          )}

          <SectionHeader eyebrow="Recent activity" title="Latest additions" actionLabel="Vault" onAction={() => navigation.navigate('Documents')} />
          {d.recent.length ? (
              d.recent.map((doc) => (
                  <FileTabCard key={String(doc.id)} doc={doc} onPress={() => navigation.navigate('DocumentDetail', { id: doc.id })} />
              ))
          ) : (
              <EmptyState
                  variant="vault"
                  title="The vault is empty"
                  message="Seal your first document to start the ledger."
                  actionLabel="Upload a document"
                  onAction={() => navigation.navigate('UploadDocument')}
              />
          )}
        </Screen>

        {/* Floating seal action — pinned to the screen root, outside the ScrollView,
            so it stays fixed on screen while the content scrolls */}
        <TouchableOpacity
            style={styles.fab}
            onPress={() => navigation.navigate('UploadDocument')}
            activeOpacity={0.8}
            accessibilityLabel="Seal a new document"
        >
          {/* White on blue-500 would be 3.7:1 in dark, so the glyph flips to
              parchment (5.1:1) — same treatment as AppButton's dark CTA. */}
          <Text style={[styles.fabText, { color: scheme === 'dark' ? palette.parchment : '#FFFFFF' }]}>+</Text>
        </TouchableOpacity>
      </View>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  screenRoot: { flex: 1 },
  heroCard: { marginBottom: spacing(2) },
  heroEyebrow: { ...type.micro, color: palette.amberText, marginBottom: spacing(1) },
  heroTitle: { fontFamily: SERIF, fontSize: 21, fontWeight: '700', color: palette.ink, marginBottom: spacing(1) },
  heroProgress: { marginTop: spacing(3) },
  heroFoot: { ...type.micro, fontSize: 10, marginTop: spacing(1.5) },
  expiringCard: {
    width: 168,
    backgroundColor: palette.paper,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: palette.line,
    padding: spacing(3),
    marginRight: spacing(2.5),
    ...shadow,
  },
  expiringType: { ...type.micro, fontSize: 9.5, marginBottom: spacing(1.5) },
  expiringTitle: { fontFamily: SERIF, fontSize: 15, fontWeight: '700', color: palette.ink, height: 40 },
  expiringFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing(1) },
  days: { fontFamily: SERIF, fontSize: 16, fontWeight: '700', color: palette.amberText },
  daysExpired: { color: palette.coralText },
  statStrip: {
    marginHorizontal: -spacing(4),
    marginBottom: spacing(1),
  },
  statStripContent: {
    paddingHorizontal: spacing(4),
    paddingVertical: 1,
    alignItems: 'center',
  },
  statTile: {
    width: 128,
    flex: 0,
    marginRight: spacing(2),
  },
  expiringStrip: {
    marginHorizontal: -spacing(4),
    marginBottom: spacing(4),
  },
  expiringStripContent: {
    paddingHorizontal: spacing(4),
    paddingBottom: 1,
  },
  fab: {
    position: 'absolute',
    bottom: spacing(6),
    right: spacing(4),
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    elevation: 6,
    zIndex: 10,
  },
  fabText: {
    fontSize: 28,
    color: '#FFFFFF',
    fontWeight: '300',
    marginTop: -2,
  },
});