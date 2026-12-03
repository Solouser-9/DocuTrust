import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { spacing } from '../core/theme/spacing';
import { type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { VerifyOtpPresenter } from '../microservices/auth/presenters';
import AppButton from '../components/AppButton';
import AppCard from '../components/AppCard';
import CodeBoxes from '../components/CodeBoxes';
import Screen from '../components/Screen';

export default function VerifyOtpScreen({ navigation, route }) {
    const styles = useThemedStyles(makeStyles);
    const [state, presenter] = usePresenter(() => new VerifyOtpPresenter(navigation));
    const email = (route && route.params && route.params.email) || '';
    const code = (state.data && state.data.code) || '';

    useEffect(() => { presenter.configure(email); }, [email, presenter]);
    const submit = () => presenter.submit();

    return (
        <Screen title="Verify your email" eyebrow="Single-use code" onBack={() => navigation.goBack()}>
            <AppCard>
                <Text style={styles.eyebrow}>Check your inbox</Text>
                <Text style={styles.body}>
                    Enter the 6-digit code we sent to <Text style={styles.email}>{email || 'your email address'}</Text>. It expires in 10 minutes.
                </Text>
                <CodeBoxes code={code} onChangeText={(value) => presenter.setCode(value)} onSubmitEditing={submit} accessibilityLabel="6-digit verification code" />
                {state.fieldErrors.code ? <Text style={styles.error}>{state.fieldErrors.code}</Text> : null}
                {state.status === 'error' ? <Text style={styles.error}>{state.error}</Text> : null}
            </AppCard>
            <AppButton label="Verify and continue" variant="amber" loading={state.status === 'loading'} onPress={submit} disabled={code.length !== 6} style={styles.verifyBtn} />
            <TouchableOpacity onPress={() => presenter.resend()} disabled={state.status === 'loading'} style={styles.resendBtn}>
                <Text style={styles.resendText}>Didn't receive the code? Resend</Text>
            </TouchableOpacity>
        </Screen>
    );
}

const makeStyles = (palette) => StyleSheet.create({
    eyebrow: { ...type.micro, color: palette.amberText, marginBottom: spacing(2) },
    body: { ...type.body, lineHeight: 24, marginBottom: spacing(4) },
    email: { color: palette.ink, fontWeight: '700' },
    error: { color: palette.coralText, fontSize: 13, marginBottom: spacing(2) },
    verifyBtn: { marginTop: spacing(4) },
    resendBtn: { alignSelf: 'center', marginTop: spacing(4) },
    resendText: { color: palette.amberText, fontWeight: '600', fontSize: 14 },
});