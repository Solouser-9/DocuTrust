import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { spacing } from '../core/theme/spacing';
import { type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { RegisterPresenter } from '../microservices/auth/presenters';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import Screen from '../components/Screen';
import SegmentedTabs from '../components/SegmentedTabs';

const TABS = [
  { value: 'personal', label: 'Personal' },
  { value: 'org', label: 'Organisation' },
];

export default function RegisterScreen({ navigation }) {
  const styles = useThemedStyles(makeStyles);
  const [state, presenter] = usePresenter(() => new RegisterPresenter(navigation));
  const [form, setForm] = useState({ accountType: 'personal', fullName: '', email: '', phone: '', password: '', orgName: '' });
  const accountType = (state.data && state.data.accountType) || form.accountType;

  const change = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    presenter.setField(key, value);
  };

  const setAccountType = (value) => {
    setForm((f) => ({ ...f, accountType: value }));
    presenter.setAccountType(value);
  };

  const submit = () => {
    presenter.form = { ...form };
    presenter.submit();
  };

  return (
    <Screen title="Create your account" eyebrow="DocuTrust" onBack={() => navigation.goBack()}>
      <Text style={styles.lede}>
        A private vault for the documents you cannot afford to lose — passports, deeds, certificates.
      </Text>

      <SegmentedTabs options={TABS} value={accountType} onChange={setAccountType} style={{ marginBottom: spacing(4) }} />

      <AppInput label="Full name" value={form.fullName} onChangeText={change('fullName')} error={state.fieldErrors.fullName} placeholder="Amelia Vance" />
      <AppInput label="Email" value={form.email} onChangeText={change('email')} keyboardType="email-address" error={state.fieldErrors.email} placeholder="you@example.com" />
      <AppInput label="Phone (optional)" value={form.phone} onChangeText={change('phone')} keyboardType="phone-pad" error={state.fieldErrors.phone} placeholder="+1 555 0100" />
      {accountType === 'org' ? (
        <AppInput label="Organisation name" value={form.orgName} onChangeText={change('orgName')} error={state.fieldErrors.orgName} placeholder="Vance & Co." hint="You become the custodian of this organisation." />
      ) : null}
      <AppInput
        label="Password"
        value={form.password}
        onChangeText={change('password')}
        secure
        error={state.fieldErrors.password}
        hint="At least 8 characters, with uppercase and lowercase letters and a number."
      />

      {state.status === 'error' ? <Text style={styles.apiError}>{state.error}</Text> : null}

      <AppButton label="Create account" variant="amber" loading={state.status === 'loading'} onPress={submit} style={{ marginTop: spacing(1) }} />
      <Text style={[type.caption, { marginTop: spacing(3) }]}>
        We email a 6-digit verification code. Verify your address to open your vault.
      </Text>
    </Screen>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  lede: { ...type.caption, marginBottom: spacing(4) },
  apiError: { color: palette.coralText, fontSize: 13, marginBottom: spacing(2), textAlign: 'center' },
});