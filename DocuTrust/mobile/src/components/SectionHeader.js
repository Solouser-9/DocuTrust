import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { spacing } from '../core/theme/spacing';
import { type } from '../core/theme/typography';

// Eyebrow label + serif title + optional right-hand action link.
export default function SectionHeader({ eyebrow, title, actionLabel, onAction, style }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.row, style]}>
      <View style={styles.content}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        {title ? <Text style={styles.title}>{title}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <TouchableOpacity onPress={onAction} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.action}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', marginTop: spacing(4), marginBottom: spacing(2.5) },
  content: { flex: 1, flexShrink: 1, minWidth: 0, paddingRight: spacing(2) },
  eyebrow: { ...type.micro, marginBottom: 2 },
  title: { ...type.title },
  action: { color: palette.amberText, fontWeight: '700', fontSize: 13, letterSpacing: 0.3, flexShrink: 0 },
});