import React, { useEffect } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { spacing } from '../core/theme/spacing';
import { type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { NotificationPrefsPresenter } from '../microservices/notifications/presenters';
import { PREF_TOGGLES } from '../microservices/notifications/model';
import Screen from '../components/Screen';
import AppCard from '../components/AppCard';
import AppButton from '../components/AppButton';
import EmptyState from '../components/EmptyState';

export default function NotificationPrefsScreen({ navigation }) {
  const { palette } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [state, presenter] = usePresenter(() => new NotificationPrefsPresenter(navigation));
  const settings = state.data && state.data.settings;

  useEffect(() => {
    presenter.load();
  }, [presenter]);

  return (
      <Screen title="Alert preferences" eyebrow="Who gets told, when" onBack={() => navigation.goBack()} loading={state.status === 'loading' && !settings}>
        {settings ? (
            <View>
              <AppCard style={{ padding: 0 }}>
                {PREF_TOGGLES.map((pref, i) => (
                    <View key={pref.key} style={[styles.row, i < PREF_TOGGLES.length - 1 && styles.bordered]}>
                      <View style={{ flex: 1, paddingRight: spacing(3) }}>
                        <Text style={styles.label}>{pref.label}</Text>
                        <Text style={type.caption}>{pref.detail}</Text>
                      </View>
                      <Switch
                          value={!!settings[pref.key]}
                          onValueChange={() => presenter.toggle(pref.key)}
                          trackColor={{ false: palette.cream, true: palette.sage }}
                          thumbColor={palette.paper}
                      />
                    </View>
                ))}
              </AppCard>

              <AppCard style={{ marginTop: spacing(3) }}>
                <Text style={styles.eyebrow}>Reminder lead time</Text>
                <View style={styles.stepper}>
                  <AppButton label="−" variant="ghost" small onPress={() => presenter.cycleOffset(-1)} style={styles.stepBtn} />
                  <Text style={styles.offset} numberOfLines={1}>{`${settings.reminderOffsetDays} days`}</Text>
                  <AppButton label="+" variant="ghost" small onPress={() => presenter.cycleOffset(1)} style={styles.stepBtn} />
                </View>
                <Text style={[type.caption, { textAlign: 'center', marginTop: spacing(2) }]}>Days before expiry</Text>
                <Text style={[type.caption, { marginTop: spacing(3) }]}>Applies to expiry warnings; the scheduler sends at most one per document per day.</Text>
              </AppCard>

              <AppButton label="Save preferences" variant="amber" loading={state.status === 'loading'} onPress={() => presenter.save()} style={{ marginTop: spacing(4) }} />
            </View>
        ) : state.status === 'error' ? (
            <EmptyState variant="bell" title="Preferences unavailable" message={state.error} actionLabel="Try again" onAction={() => presenter.load()} />
        ) : null}
      </Screen>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', padding: spacing(3.5) },
  bordered: { borderBottomWidth: 1, borderBottomColor: palette.line },
  label: { fontSize: 14.5, fontWeight: '600', color: palette.ink, marginBottom: 2 },
  eyebrow: { ...type.micro, marginBottom: spacing(2.5) },

  // FIXED STEPPER SPACING
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing(1)
  },
  stepBtn: { width: 56 }, // Fixed width prevents squishing
  offset: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: palette.ink,
    paddingHorizontal: spacing(2) // Added padding so text doesn't touch buttons
  },
});