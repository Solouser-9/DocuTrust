import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { spacing } from '../core/theme/spacing';
import { type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { MfaPresenter } from '../microservices/auth/presenters';
import AppButton from '../components/AppButton';
import Screen from '../components/Screen';
import CodeBoxes from '../components/CodeBoxes';

export default function MfaScreen({ navigation, route }) {
  const styles = useThemedStyles(makeStyles);
  const [state, presenter] = usePresenter(() => new MfaPresenter(navigation));
  const code = (state.data && state.data.code) || '';
  const pendingEmail = (route && route.params && route.params.email) || '';
  const mode = (state.data && state.data.mode) || 'totp';

  useEffect(() => {
    const params = (route && route.params) || {};
    presenter.configure(params.email || '', params.password || '');
  }, [presenter, route]);

  const submit = () => presenter.submit();

  return (
      <Screen
          title={mode === 'email' ? 'Email code' : 'Authenticator code'}
          eyebrow="Two-factor check"
          onBack={() => navigation.goBack()}
      >
        <Text style={styles.body}>
          {mode === 'email'
              ? `We emailed a 6-digit code to ${pendingEmail || 'your address'}. Enter it to finish signing in.`
              : pendingEmail
                  ? `Enter the six-digit code for ${pendingEmail}.`
                  : 'Enter the six-digit code from your authenticator app.'}
        </Text>

        <CodeBoxes
            code={code}
            onChangeText={(value) => presenter.setCode(value)}
            onSubmitEditing={submit}
            accessibilityLabel="MFA sign-in code"
        />

        {state.fieldErrors.code ? <Text style={styles.error}>{state.fieldErrors.code}</Text> : null}
        {state.status === 'error' ? <Text style={styles.error}>{state.error}</Text> : null}

        <AppButton
            label="Verify and continue"
            variant="amber"
            loading={state.status === 'loading'}
            onPress={submit}
            disabled={code.length !== 6}
        />

        {mode === 'totp' ? (
            <AppButton
                label="Email me a code instead"
                variant="ghost"
                loading={state.status === 'loading'}
                onPress={() => presenter.sendEmailCode()}
                style={{ marginTop: spacing(2.5) }}
            />
        ) : (
            <AppButton
                label="Didn't receive it? Resend code"
                variant="ghost"
                loading={state.status === 'loading'}
                onPress={() => presenter.sendEmailCode()}
                style={{ marginTop: spacing(2.5) }}
            />
        )}

        <Text style={[type.caption, { marginTop: spacing(3) }]}>
          {mode === 'email'
              ? 'The emailed code expires in 10 minutes and works once.'
              : 'Codes rotate every 30 seconds. Wait for the next one if yours was just rejected.'}
        </Text>
      </Screen>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  body: { ...type.body, lineHeight: 24, marginBottom: spacing(4) },
  error: { color: palette.coralText, fontSize: 13, marginBottom: spacing(2) },
});