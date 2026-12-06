import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { radius } from '../core/theme/radius';
import { shadow } from '../core/theme/shadows';
import { spacing } from '../core/theme/spacing';
import { mono, SERIF, type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { DocumentDetailPresenter } from '../microservices/documents/presenters';
import { docTypeLabel } from '../microservices/documents/model';
import { formatBytes, formatDate, daysUntil } from '../core/utils/formatters';
import Screen from '../components/Screen';
import AppCard from '../components/AppCard';
import AppButton from '../components/AppButton';
import StampBadge from '../components/StampBadge';
import SectionHeader from '../components/SectionHeader';
import ListItem from '../components/ListItem';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';

export default function DocumentDetailScreen({ navigation, route }) {
    const styles = useThemedStyles(makeStyles);
    const id = (route && route.params && route.params.id) || null;
    const [state, presenter] = usePresenter(() => new DocumentDetailPresenter(navigation));
    const [confirmTrash, setConfirmTrash] = useState(false);
    const doc = state.data;

    useEffect(() => {
        presenter.load(id);
    }, [presenter, id]);

    if (state.status === 'error') {
        return (
            <Screen title="Document" onBack={() => navigation.goBack()}>
                <EmptyState variant="vault" title="Not available" message={state.error} actionLabel="Back" onAction={() => navigation.goBack()} />
            </Screen>
        );
    }

    const left = doc ? daysUntil(doc.expiresAt) : null;
    const expired = left !== null && left <= 0;
    const showReviewBadge = doc && doc.reviewStatus === 'pending_review' && doc.status !== 'pending_review';

    return (
        <Screen title={doc ? doc.title : 'Document'} eyebrow={doc ? docTypeLabel(doc.docType) : ''} onBack={() => navigation.goBack()} loading={state.status === 'loading' && !doc}>
            {doc ? (
                <View style={styles.content}>
                    {/* Hero: identity, status and the facts that matter */}
                    <Animated.View sharedTransitionTag={`doc-card-${doc.id}`} style={styles.heroCard}>
                        <Text style={styles.typeEyebrow}>{docTypeLabel(doc.docType)}</Text>
                        <Animated.Text sharedTransitionTag={`doc-title-${doc.id}`} style={styles.fileTitle}>
                            {doc.title}
                        </Animated.Text>
                        <View style={styles.stampRow}>
                            <StampBadge status={doc.status} />
                            {showReviewBadge ? <StampBadge status="pending_review" style={styles.reviewBadgeSpacer} /> : null}
                        </View>
                        <Text style={styles.metaRow}>{formatBytes(doc.fileSize)} · sealed {formatDate(doc.createdAt)}</Text>
                        {doc.expiresAt ? (
                            <Text style={[styles.expiryNote, expired && styles.expiryExpired]}>
                                {expired ? 'Expired' : `Expires ${formatDate(doc.expiresAt)} — ${left} day${left === 1 ? '' : 's'}`}
                            </Text>
                        ) : (
                            <Text style={styles.expiryNote}>No expiry recorded for this document.</Text>
                        )}
                    </Animated.View>

                    {/* The record */}
                    <SectionHeader eyebrow="The record" title="Details" />
                    <AppCard style={styles.listCard}>
                        <ListItem title="Size" value right={<Text style={type.caption}>{formatBytes(doc.fileSize)}</Text>} />
                        <ListItem title="Folder" value right={<Text style={type.caption}>{doc.folderId ? 'Assigned' : 'Loose'}</Text>} />
                        <ListItem title="Uploaded" value right={<Text style={type.caption}>{formatDate(doc.createdAt)}</Text>} />
                        <ListItem title="Current version" value right={<Text style={type.caption}>{`v${doc.currentVersion || 1}`}</Text>} last />
                    </AppCard>

                    {/* Integrity */}
                    <SectionHeader eyebrow="Integrity" title="Fingerprint" />
                    <AppCard>
                        <Text style={styles.eyebrow}>SHA-256 fingerprint</Text>
                        <Text style={styles.hash} numberOfLines={2}>{doc.sha256 || '—'}</Text>
                        <AppButton label="Copy fingerprint" variant="ghost" small onPress={() => presenter.copyHash()} style={styles.copyButton} />
                    </AppCard>

                    {/* Primary actions */}
                    <SectionHeader eyebrow="Take action" title="Share & verify" />
                    <View style={styles.actions}>
                        <AppButton label="Share" variant="amber" small onPress={() => navigation.navigate('CreateShare', { documentId: doc.id })} style={styles.actionButton} />
                        <AppButton label="Verify" variant="solid" small onPress={() => navigation.navigate('CreateVerification', { documentId: doc.id })} style={styles.actionButton} />
                        <AppButton label="Save" variant="ghost" small loading={state.working} onPress={() => presenter.download()} style={styles.actionButton} />
                    </View>

                    {/* Lifecycle management */}
                    <SectionHeader eyebrow="Lifecycle" title="Manage" />
                    <AppCard style={styles.listCard}>
                        <ListItem title="Versions" subtitle="Every sealed snapshot" onPress={() => navigation.navigate('Versions', { id: doc.id })} />
                        <ListItem title="History" subtitle="Opens, shares and checks" onPress={() => navigation.navigate('History', { id: doc.id })} />
                        <ListItem title="Edit details" subtitle="Title, folder and expiry" onPress={() => navigation.navigate('EditDocument', { id: doc.id })} last />
                    </AppCard>

                    <AppButton label="Move to trash" variant="coral" small onPress={() => setConfirmTrash(true)} style={styles.trashButton} />
                </View>
            ) : null}

            <ConfirmDialog
                visible={confirmTrash}
                title="Move to trash?"
                message="The document leaves your active vault. You can restore it from Trash."
                confirmLabel="Move to trash"
                danger
                onCancel={() => setConfirmTrash(false)}
                onConfirm={() => {
                    setConfirmTrash(false);
                    presenter.trash();
                }}
            />
        </Screen>
    );
}

const makeStyles = (palette) => StyleSheet.create({
    content: { paddingBottom: spacing(20) },
    heroCard: {
        backgroundColor: palette.paper,
        borderRadius: radius.card,
        borderWidth: 1,
        borderColor: palette.line,
        padding: spacing(4),
        ...shadow,
    },
    typeEyebrow: { ...type.micro, color: palette.amberText, marginBottom: spacing(1) },
    fileTitle: { fontFamily: SERIF, fontSize: 22, fontWeight: '700', color: palette.ink, lineHeight: 28 },
    stampRow: { flexDirection: 'row', marginTop: spacing(3) },
    metaRow: { ...type.caption, marginTop: spacing(2.5), fontWeight: '500' },
    expiryNote: { ...type.caption, marginTop: spacing(2.5) },
    expiryExpired: { color: palette.coralText, fontWeight: '600' },
    listCard: { padding: 0 },
    eyebrow: { ...type.micro, marginBottom: spacing(1.5) },
    hash: { ...mono, backgroundColor: palette.cream, borderRadius: radius.input, padding: spacing(2.5), marginBottom: spacing(2.5) },
    copyButton: { alignSelf: 'flex-start' },
    actions: { flexDirection: 'row', gap: spacing(2) },
    actionButton: { flex: 1 },
    trashButton: { marginTop: spacing(5), marginBottom: spacing(3) },
    reviewBadgeSpacer: { marginLeft: spacing(2) },
});