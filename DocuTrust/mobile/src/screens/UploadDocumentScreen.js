import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { radius } from '../core/theme/radius';
import { spacing } from '../core/theme/spacing';
import { type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { UploadDocumentPresenter } from '../microservices/documents/presenters';
import { DOC_TYPES, REMINDER_CHOICES } from '../microservices/documents/model';
import { notifySuccess, notifyError } from '../core/utils/haptics';
import Screen from '../components/Screen';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import AppCard from '../components/AppCard';
import Chip from '../components/Chip';
import SegmentedTabs from '../components/SegmentedTabs';
import EmptyState from '../components/EmptyState';

export default function UploadDocumentScreen({ navigation }) {
    const styles = useThemedStyles(makeStyles);
    const [state, presenter] = usePresenter(() => new UploadDocumentPresenter(navigation));
    const form = (state.data && state.data.form) || presenter.form;
    const folders = (state.data && state.data.folders) || presenter.folders;
    const file = (state.data && state.data.file) || null;

    useEffect(() => {
        presenter.load();
    }, [presenter]);

    // Trigger haptics when the presenter finishes its job
    useEffect(() => {
        if (state.status === 'error') notifyError();
        if (state.status === 'success') notifySuccess();
    }, [state.status]);

    const pick = async () => {
        const result = await DocumentPicker.getDocumentAsync({
            copyToCacheDirectory: true,
            type: ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        });
        presenter.pick(result);
    };

    const change = (key) => (value) => presenter.setField(key, value);

    return (
        <Screen title="Seal a document" eyebrow="Upload" onBack={() => navigation.goBack()}>
            {/* 1 · The file */}
            <AppCard>
                <View style={styles.stepRow}>
                    <Text style={styles.stepNum}>1</Text>
                    <Text style={styles.stepTitle}>The file</Text>
                </View>
                {file ? (
                    <View style={styles.fileRow}>
                        <View style={styles.fileGlyph}>
                            <View style={styles.fileGlyphBar} />
                        </View>
                        <View style={styles.fileMeta}>
                            <Text style={styles.fileName} numberOfLines={1}>{file.name || 'Selected file'}</Text>
                            <Text style={type.caption}>{file.mimeType || 'Unknown type'}</Text>
                        </View>
                    </View>
                ) : (
                    <Text style={type.caption}>PDF, PNG, JPEG, WEBP, DOC or DOCX. Up to 25 MB.</Text>
                )}
                <AppButton label={file ? 'Choose a different file' : 'Choose file'} variant="ghost" small onPress={pick} style={{ alignSelf: 'flex-start', marginTop: spacing(2.5) }} />
                {state.fieldErrors.file ? <Text style={styles.error}>{state.fieldErrors.file}</Text> : null}
            </AppCard>

            {/* 2 · Details */}
            <AppCard style={styles.groupCard}>
                <View style={styles.stepRow}>
                    <Text style={styles.stepNum}>2</Text>
                    <Text style={styles.stepTitle}>Details</Text>
                </View>
                <AppInput label="Title" value={form.title} onChangeText={change('title')} error={state.fieldErrors.title} placeholder="Passport — 2031 renewal" />
                <AppInput label="Description (optional)" value={form.description} onChangeText={change('description')} multiline error={state.fieldErrors.description} placeholder="Notes for future you." />
            </AppCard>

            {/* 3 · Classification */}
            <AppCard style={styles.groupCard}>
                <View style={styles.stepRow}>
                    <Text style={styles.stepNum}>3</Text>
                    <Text style={styles.stepTitle}>Classification</Text>
                </View>
                <Text style={styles.label}>Document type</Text>
                <View style={styles.chipWrap}>
                    {DOC_TYPES.map((t) => (
                        <Chip key={t.value} label={t.label} active={form.docType === t.value} onPress={() => change('docType')(t.value)} />
                    ))}
                </View>
                <Text style={styles.label}>Folder (optional)</Text>
                <View style={styles.chipWrap}>
                    <Chip label="No folder" active={!form.folderId} onPress={() => change('folderId')('')} />
                    {folders.map((f) => (
                        <Chip key={String(f.id)} label={f.name} active={String(form.folderId) === String(f.id)} onPress={() => change('folderId')(String(f.id))} />
                    ))}
                </View>
            </AppCard>

            {/* 4 · Expiry & reminders */}
            <AppCard style={styles.groupCard}>
                <View style={styles.stepRow}>
                    <Text style={styles.stepNum}>4</Text>
                    <Text style={styles.stepTitle}>Expiry & reminders</Text>
                </View>
                <AppInput label="Expiry date (optional)" value={form.expiresAt} onChangeText={change('expiresAt')} placeholder="2031-06-30" error={state.fieldErrors.expiresAt} hint="The real-world expiry printed on the document." />
                <Text style={styles.label}>Remind me before expiry</Text>
                <SegmentedTabs
                    options={REMINDER_CHOICES.map((d) => ({ value: String(d), label: `${d} d` }))}
                    value={String(form.reminderDays || 30)}
                    onChange={(v) => change('reminderDays')(Number(v))}
                />
            </AppCard>

            {state.status === 'loading' ? (
                <View style={styles.sealingRow}>
                    <Text style={type.caption}>Sealing…</Text>
                </View>
            ) : null}

            {state.status === 'error' ? (
                <EmptyState variant="vault" title="Upload failed" message={state.error} actionLabel="Try again" onAction={() => presenter.submit()} style={{ paddingVertical: spacing(3) }} />
            ) : null}

            <AppButton label="Seal in the vault" variant="amber" loading={state.status === 'loading'} onPress={() => presenter.submit()} style={{ marginTop: spacing(3) }} />
        </Screen>
    );
}

const makeStyles = (palette) => StyleSheet.create({
    groupCard: { marginTop: spacing(3) },
    stepRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing(3) },
    stepNum: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: palette.cream,
        color: palette.amberText,
        fontSize: 12,
        fontWeight: '700',
        textAlign: 'center',
        lineHeight: 22,
        overflow: 'hidden',
        marginRight: spacing(2),
    },
    stepTitle: { ...type.body, fontWeight: '700' },
    label: { ...type.micro, marginBottom: spacing(1.5) },
    chipWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing(2),
        marginBottom: spacing(3),
    },
    fileRow: { flexDirection: 'row', alignItems: 'center' },
    fileGlyph: {
        width: 38,
        height: 46,
        borderRadius: radius.input,
        borderWidth: 1.5,
        borderColor: palette.line,
        backgroundColor: palette.cream,
        marginRight: spacing(2.5),
    },
    fileGlyphBar: {
        position: 'absolute',
        bottom: 7,
        left: 6,
        right: 6,
        height: 3,
        borderRadius: 2,
        backgroundColor: palette.amber,
    },
    fileMeta: { flex: 1, flexShrink: 1, minWidth: 0 },
    fileName: { fontSize: 15, fontWeight: '600', color: palette.ink },
    sealingRow: { marginBottom: spacing(3) },
    error: { color: palette.coralText, fontSize: 12.5, marginTop: spacing(1.5) },
});