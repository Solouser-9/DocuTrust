import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { radius } from '../core/theme/radius';
import { spacing } from '../core/theme/spacing';

function LensGlyph() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.glyphWrap}>
      <View style={styles.lensRing} />
      <View style={styles.lensHandle} />
    </View>
  );
}

export default function SearchBar({ value, onChangeText, placeholder = 'Search the vault', onSubmit, autoFocus, style }) {
  const { palette } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.bar, style]}>
      <LensGlyph />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.slate}
        autoFocus={autoFocus}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        autoCorrect={false}
        autoCapitalize="none"
      />
      {value ? (
        <TouchableOpacity onPress={() => onChangeText('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.clear}>Clear</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.paper,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radius.input,
    paddingHorizontal: spacing(3),
  },
  glyphWrap: { width: 14, height: 14, marginRight: spacing(2), justifyContent: 'center' },
  input: { flex: 1, fontSize: 15, color: palette.ink, paddingVertical: spacing(3) },
  clear: { color: palette.amberText, fontWeight: '600', fontSize: 13, marginLeft: spacing(2) },
  lensRing: { position: 'absolute', left: 0, top: 0, width: 11, height: 11, borderRadius: 6, borderWidth: 2, borderColor: palette.slate },
  lensHandle: {
    position: 'absolute', right: 0, bottom: 1, width: 8, height: 2,
    borderRadius: 1, backgroundColor: palette.slate, transform: [{ rotate: '45deg' }],
  },
});