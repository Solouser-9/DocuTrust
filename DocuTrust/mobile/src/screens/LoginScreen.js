import React, { useState, useEffect } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { radius } from '../core/theme/radius';
import { spacing } from '../core/theme/spacing';
import { SERIF, type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { LoginPresenter } from '../microservices/auth/presenters';
import { notifySuccess, notifyError } from '../core/utils/haptics';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import AppCard from '../components/AppCard';

export default function LoginScreen({ navigation }) {
  const styles = useThemedStyles(makeStyles);
  const [state, presenter] = usePresenter(() => new LoginPresenter(navigation));
  const [form, setForm] = useState({ email: '', password: '' });

  // Trigger haptics when the presenter finishes its job
  useEffect(() => {
    if (state.status === 'error') notifyError();
    if (state.status === 'success') notifySuccess();
  }, [state.status]);

  const change = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    presenter.setField(key, value);
  };

  const submit = () => {
    if (state.status === 'loading') return;
    presenter.form = { ...form };
    presenter.submit();
  };

  return (
      <SafeAreaView style={styles.root}>
        <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
          >
            <View style={styles.hero}>
              <View style={styles.mark}>
                <View style={styles.markDial}>
                  <View style={styles.markPin} />
                </View>
              </View>
              <Text style={styles.eyebrow}>DocuTrust</Text>
              <Text style={styles.title}>Open the vault</Text>
              <Text style={styles.subtitle}>Seal, share and verify the documents that matter.</Text>
            </View>

            <AppCard style={styles.formCard}>
              <AppInput
                  label="Email"
                  value={form.email}
                  onChangeText={change('email')}
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  error={state.fieldErrors.email}
              />
              <AppInput
                  label="Password"
                  value={form.password}
                  onChangeText={change('password')}
                  secure
                  error={state.fieldErrors.password}
              />
              <TouchableOpacity
                  onPress={() => navigation.navigate('ForgotPassword')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={styles.forgotRow}
              >
                <Text style={styles.forgot}>Forgot password?</Text>
              </TouchableOpacity>
              {state.status === 'error' ? <Text style={styles.apiError}>{state.error}</Text> : null}
              <AppButton
                  label="Sign in"
                  variant="amber"
                  loading={state.status === 'loading'}
                  disabled={state.status === 'loading'}
                  onPress={submit}
                  style={{ marginTop: spacing(2) }}
              />
            </AppCard>

            <View style={styles.registerRow}>
              <Text style={type.caption}>New to DocuTrust? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Register')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.link}>Create an account</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.registerRow}>
              <Text style={type.caption}>Invited to an organisation? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('AcceptInvite', { email: form.email })} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.link}>Activate your invite</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.parchment },
  keyboard: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: spacing(5), paddingVertical: spacing(4) },
  hero: { marginBottom: spacing(6) },
  mark: {
    width: 52,
    height: 52,
    borderRadius: radius.card,
    borderWidth: 2,
    borderColor: palette.ink,
    backgroundColor: palette.paper,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing(3),
  },
  markDial: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markPin: { width: 6, height: 6, borderRadius: 3, backgroundColor: palette.amber },
  eyebrow: { ...type.micro, color: palette.amberText, marginBottom: spacing(1.5) },
  title: { fontFamily: SERIF, fontSize: 30, fontWeight: '700', color: palette.ink },
  subtitle: { ...type.caption, marginTop: spacing(1.5) },
  formCard: { marginBottom: spacing(2) },
  forgotRow: { alignSelf: 'flex-end', marginTop: -spacing(2), marginBottom: spacing(3) },
  forgot: { color: palette.amberText, fontWeight: '600', fontSize: 13 },
  apiError: { color: palette.coralText, fontSize: 13, marginBottom: spacing(2), textAlign: 'center' },
  registerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing(5) },
  link: { color: palette.amberText, fontWeight: '700', fontSize: 14 },
});