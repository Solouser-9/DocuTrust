import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { spacing } from '../core/theme/spacing';
import { type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { ResetPasswordPresenter } from '../microservices/auth/presenters';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import Screen from '../components/Screen';
import StampBadge from '../components/StampBadge';
import CodeBoxes from '../components/CodeBoxes';

export default function ResetPasswordScreen({ navigation, route }) {
  const styles = useThemedStyles(makeStyles);
  const [state, presenter] = usePresenter(() => new ResetPasswordPresenter(navigation));
  const [form, setForm] = useState({ email: '', code: '', newPassword: '', confirmPassword: '' });
  const done = state.status === 'success' && state.data && state.data.reset;

  useEffect(() => {
    const email = route && route.params && route.params.email;
    if (email) {
      presenter.configure(email);
      setForm((prevForm) => {
        const newForm = { ...prevForm };
        newForm.email = email;
        return newForm;
      });
    }
  }, [presenter, route]);

  const change = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    presenter.setField(key, value);
  };

  const submit = () => {
    presenter.form = { ...form };
    presenter.submit();
  };

  return (
      <Screen title="Choose a new password" eyebrow="Single-use code" onBack={() => navigation.goBack()}>
        {done ? (
            <View>
              <View style={styles.stampRow}>
                <StampBadge status="approved" label="Password reset" />
              </View>
              <Text style={styles.body}>Your old password no longer works. Sign in with the new one.</Text>
              <AppButton
                  label="Go to sign in"
                  variant="amber"
                  onPress={() => {
                    if (navigation.replace) navigation.replace('Login');
                    else navigation.goBack();
                  }}
              />
            </View>
        ) : (
            <View>
              <Text style={styles.body}>Paste the 6-digit code from your email, then choose a fresh password. The code expires in 10 minutes.</Text>
              <AppInput label="Account email" value={form.email} onChangeText={change('email')} keyboardType="email-address" error={state.fieldErrors.email} placeholder="you@example.com" autoCapitalize="none" />

              <Text style={styles.label}>Reset code</Text>
              <CodeBoxes
                  code={form.code}
                  onChangeText={(v) => change('code')(v.replace(/\D/g, '').slice(0, 6))}
                  onSubmitEditing={submit}
                  accessibilityLabel="6-digit reset code"
              />
              {state.fieldErrors.code ? <Text style={styles.error}>{state.fieldErrors.code}</Text> : null}

              <AppInput label="New password" value={form.newPassword} onChangeText={change('newPassword')} secure error={state.fieldErrors.newPassword} hint="At least 8 characters with letters and numbers." />
              <AppInput label="Repeat new password" value={form.confirmPassword} onChangeText={change('confirmPassword')} secure error={state.fieldErrors.confirmPassword} />

              {state.status === 'error' ? <Text style={styles.error}>{state.error}</Text> : null}

              <AppButton label="Reset password" variant="amber" loading={state.status === 'loading'} onPress={submit} />

              <TouchableOpacity onPress={() => presenter.resend()} disabled={state.status === 'loading'} style={styles.resendBtn}>
                <Text style={styles.resendText}>Didn't receive the code? Resend</Text>
              </TouchableOpacity>
            </View>
        )}
      </Screen>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  body: { ...type.body, lineHeight: 24, marginBottom: spacing(4) },
  stampRow: { marginBottom: spacing(4) },
  label: { ...type.micro, marginBottom: spacing(2) },
  error: { color: palette.coralText, fontSize: 13, marginBottom: spacing(2) },
  resendBtn: { alignSelf: 'center', marginTop: spacing(4) },
  resendText: { color: palette.amberText, fontWeight: '600', fontSize: 14 },
});