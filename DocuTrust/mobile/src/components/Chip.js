import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { radius } from '../core/theme/radius';
import { spacing } from '../core/theme/spacing';
import { tapLight } from '../core/utils/haptics';

export default function Chip({ label, active, onPress, style }) {
  const styles = useThemedStyles(makeStyles);

  const handlePress = (e) => {
    tapLight();
    if (onPress) onPress(e);
  };

  return (
      <TouchableOpacity
          onPress={handlePress}
          activeOpacity={0.8}
          disabled={!onPress}
          style={[styles.chip, active && styles.active, !onPress && styles.static, style]}
      >
        <Text style={[styles.text, active && styles.textActive]}>{label}</Text>
      </TouchableOpacity>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  chip: {
    borderRadius: radius.chip,
    borderWidth: 1.5,
    borderColor: palette.line,
    backgroundColor: palette.cream,
    paddingHorizontal: spacing(3),
    paddingVertical: spacing(2),
  },
  active: { backgroundColor: palette.ink, borderColor: palette.ink },
  static: { opacity: 0.9 },
  text: { fontSize: 13, color: palette.slate, fontWeight: '500' },
  textActive: { color: palette.parchment, fontWeight: '600' },
});