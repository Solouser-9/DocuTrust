import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { spacing } from '../core/theme/spacing';
import { type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { EditDocumentPresenter } from '../microservices/documents/presenters';
import { DOC_TYPES, REMINDER_CHOICES } from '../microservices/documents/model';
import Screen from '../components/Screen';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import Chip from '../components/Chip';
import SegmentedTabs from '../components/SegmentedTabs';

export default function EditDocumentScreen({ navigation, route }) {
    const styles = useThemedStyles(makeStyles);
    const id = (route && route.params && route.params.id) || null;
    const [state, presenter] = usePresenter(() => new EditDocumentPresenter(navigation));
    const data = state.data || {};
    const form = data.form || presenter.form;
    const folders = data.folders || [];

    useEffect(() => { presenter.load(id); }, [presenter, id]);
    const change = (key) => (value) => presenter.setField(key, value);

    return (
        <Screen title="Edit details" eyebrow="Metadata only" onBack={() => navigation.goBack()} loading={state.status === 'loading' && !data.doc}>
            <AppInput label="Title" value={form.title} onChangeText={change('title')} error={state.fieldErrors.title} />
            <AppInput label="Description" value={form.description} onChangeText={change('description')} multiline error={state.fieldErrors.description} />

            <Text style={styles.eyebrow}>Document type</Text>
            <View style={styles.chipWrap}>
                {DOC_TYPES.map((t) => (
                    <Chip key={t.value} label={t.label} active={form.docType === t.value} onPress={() => change('docType')(t.value)} />
                ))}
            </View>

            <Text style={styles.eyebrow}>Folder</Text>
            <View style={styles.chipWrap}>
                <Chip label="No folder" active={!form.folderId} onPress={() => change('folderId')('')} />
                {folders.map((f) => (
                    <Chip key={String(f.id)} label={f.name} active={String(form.folderId) === String(f.id)} onPress={() => change('folderId')(String(f.id))} />
                ))}
            </View>

            <AppInput label="Expiry date" value={form.expiresAt} onChangeText={change('expiresAt')} placeholder="2031-06-30" error={state.fieldErrors.expiresAt} hint="Leave empty to remove the expiry." />

            <Text style={styles.eyebrow}>Reminder window</Text>
            <SegmentedTabs options={REMINDER_CHOICES.map((d) => ({ value: String(d), label: `${d} d` }))} value={String(form.reminderDays || 30)} onChange={(v) => change('reminderDays')(Number(v))} style={{ marginBottom: spacing(4), alignSelf: 'flex-start' }} />

            {state.status === 'error' ? <Text style={styles.error}>{state.error}</Text> : null}
            <AppButton label="Save changes" variant="amber" loading={state.status === 'loading'} onPress={() => presenter.submit()} />
            <Text style={[type.caption, { marginTop: spacing(3) }]}>New bytes belong in a new version — see Versions on the document.</Text>
        </Screen>
    );
}

const makeStyles = (palette) => StyleSheet.create({
    eyebrow: { ...type.micro, marginBottom: spacing(2) },
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2), marginBottom: spacing(4) },
    error: { color: palette.coralText, fontSize: 13, marginBottom: spacing(2) },
});