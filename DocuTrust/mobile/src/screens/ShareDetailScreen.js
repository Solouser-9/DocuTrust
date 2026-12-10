import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { radius } from '../core/theme/radius';
import { spacing } from '../core/theme/spacing';
import { mono, SERIF, type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { ShareDetailPresenter } from '../microservices/sharing/presenters';
import { usePullRefresh } from '../core/utils/usePullRefresh';
import { formatDateTime, relativeTime, shortHash } from '../core/utils/formatters';
import { publicShareUrl } from '../core/config/env'; // <-- ADDED IMPORT
import Screen from '../components/Screen';
import AppCard from '../components/AppCard';
import AppButton from '../components/AppButton';
import StampBadge from '../components/StampBadge';
import SectionHeader from '../components/SectionHeader';
import ListItem from '../components/ListItem';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';

// Usage counters render as "count / limit"; a null limit (or an irrelevant one, like the
// download budget of a View-only share) falls back to the raw count.
function usageText(count, limit) {
    return limit ? `${count} / ${limit}` : String(count);
}

export default function ShareDetailScreen({ navigation, route }) {
    const styles = useThemedStyles(makeStyles);
    const id = (route && route.params && route.params.id) || null;
    const [state, presenter] = usePresenter(() => new ShareDetailPresenter(navigation));
    const { refreshing, onRefresh } = usePullRefresh(() => presenter.load(id));
    const [confirm, setConfirm] = useState(null); // 'revoke' | 'remove'
    const data = state.data || {};
    const share = data.share;
    const stats = data.stats || {};

    useEffect(() => {
        presenter.load(id);
    }, [presenter, id]);

    if (state.status === 'empty') {
        return (
            <Screen title="Share" onBack={() => navigation.goBack()}>
                <EmptyState variant="share" title="Share not found" message="It may have been deleted." />
            </Screen>
        );
    }

    // Generate the full URL for the UI to display
    const fullShareLink = share && share.linkToken ? publicShareUrl(share.linkToken) : '—';

    return (
        <Screen
            title="Share detail"
            eyebrow={share ? share.documentTitle || share.title : ''}
            onBack={() => navigation.goBack()}
            loading={state.status === 'loading' && !share}
            refreshing={refreshing}
            onRefresh={onRefresh}
        >
            {share ? (
                <View>
                    {/* Hero */}
                    <Animated.View sharedTransitionTag={`share-card-${share.id}`}>
                        <AppCard>
                            <View style={styles.headRow}>
                                <Animated.Text sharedTransitionTag={`share-title-${share.id}`} style={styles.title} numberOfLines={1} ellipsizeMode="tail">{share.documentTitle || share.title || 'Document'}</Animated.Text>
                                <StampBadge status={data.status || 'active'} />
                            </View>
                            <Text style={type.caption}>
                                {share.permission === 'download' ? 'View + download' : 'View only'} · expires {relativeTime(share.expiresAt)}
                            </Text>
                        </AppCard>
                    </Animated.View>

                    {/* The link */}
                    <SectionHeader eyebrow="The link" title="Token & access" />
                    <AppCard>
                        <Text style={styles.eyebrow}>The share link</Text>
                        {/* Displaying the full URL instead of just the raw token */}
                        <Text style={styles.token} numberOfLines={3}>{fullShareLink}</Text>
                        <AppButton label="Copy link" variant="ghost" small onPress={() => presenter.copyLink(share)} style={styles.copyButton} />
                        <Text style={[type.caption, styles.tokenNote]}>Anyone with this link can access the shared document.</Text>
                    </AppCard>

                    {/* Usage */}
                    <SectionHeader eyebrow="Usage" title="Views & downloads" />
                    <AppCard style={styles.listCard}>
                        <ListItem title="Views" value right={<Text style={styles.statNum}>{usageText(stats.viewCount !== undefined ? stats.viewCount : share.viewCount || 0, share.maxViews)}</Text>} />
                        <ListItem title="Downloads" value right={<Text style={styles.statNum}>{usageText(stats.downloadCount !== undefined ? stats.downloadCount : share.downloadCount || 0, share.permission === 'download' ? share.maxDownloads : null)}</Text>} />
                        <ListItem title="Passcode" value right={<Text style={type.caption}>{share.passcodeRequired ? 'Required' : share.passcode ? 'Set' : 'None'}</Text>} />
                        <ListItem title="Last opened" value right={<Text style={type.caption}>{stats.lastViewedAt ? relativeTime(stats.lastViewedAt) : 'Never'}</Text>} last />
                    </AppCard>

                    {stats.history && stats.history.length ? (
                        <React.Fragment>
                            <SectionHeader eyebrow="Audit" title="Recent opens" />
                            <AppCard style={styles.listCard}>
                                {stats.history.slice(0, 5).map((h, i) => (
                                    <ListItem key={String(i)} title={h.action || 'Opened'} value right={<Text style={type.caption}>{relativeTime(h.createdAt)}</Text>} last={i === Math.min(4, stats.history.length - 1)} />
                                ))}
                            </AppCard>
                        </React.Fragment>
                    ) : null}

                    {/* Danger zone */}
                    <View style={styles.actions}>
                        {data.status !== 'revoked' ? (
                            <AppButton label="Revoke now" variant="coral" onPress={() => setConfirm('revoke')} />
                        ) : null}
                        <AppButton label="Delete share record" variant="ghost" onPress={() => setConfirm('remove')} />
                    </View>
                </View>
            ) : state.status === 'error' ? (
                <EmptyState variant="share" title="Share unavailable" message={state.error} actionLabel="Try again" onAction={() => presenter.load(id)} />
            ) : null}

            <ConfirmDialog
                visible={confirm === 'revoke'}
                title="Revoke this share?"
                message="Openers are refused immediately with SHARE_REVOKED. This cannot be undone."
                confirmLabel="Revoke"
                danger
                onCancel={() => setConfirm(null)}
                onConfirm={() => {
                    setConfirm(null);
                    presenter.revoke();
                }}
            />
            <ConfirmDialog
                visible={confirm === 'remove'}
                title="Delete share record?"
                message="Removes the share from your ledger. Existing link rules stop applying."
                confirmLabel="Delete"
                danger
                onCancel={() => setConfirm(null)}
                onConfirm={() => {
                    setConfirm(null);
                    presenter.remove();
                }}
            />
        </Screen>
    );
}

const makeStyles = (palette) => StyleSheet.create({
    headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing(1.5) },
    title: { fontFamily: SERIF, fontSize: 18, fontWeight: '700', color: palette.ink, flex: 1, marginRight: spacing(2) },
    eyebrow: { ...type.micro, marginBottom: spacing(2) },
    token: { ...mono, backgroundColor: palette.cream, borderRadius: radius.input, padding: spacing(2.5), marginBottom: spacing(2.5) },
    copyButton: { alignSelf: 'flex-start' },
    tokenNote: { marginTop: spacing(2) },
    listCard: { padding: 0 },
    statNum: { fontFamily: SERIF, fontSize: 16, fontWeight: '700', color: palette.ink },
    actions: { marginTop: spacing(4), gap: spacing(2.5) },
});
