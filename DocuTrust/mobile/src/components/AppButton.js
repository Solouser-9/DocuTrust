import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { radius } from '../core/theme/radius';
import { spacing } from '../core/theme/spacing';
import { tapLight } from '../core/utils/haptics';

const makeTONES = (palette, scheme) =>
    scheme === 'dark'
        ? {
            solid: { bg: palette.ink, fg: palette.parchment },
            amber: { bg: palette.amber, fg: palette.parchment },
            ghost: { bg: 'transparent', fg: palette.ink, bordered: true },
            coral: { bg: palette.coral, fg: palette.parchment },
        }
        : {
            solid: { bg: palette.ink, fg: '#FFFFFF' },
            amber: { bg: palette.amber, fg: '#FFFFFF' },
            ghost: { bg: 'transparent', fg: palette.ink, bordered: true },
            coral: { bg: palette.coral, fg: palette.ink },
        };

export default function AppButton({ label, onPress, variant = 'solid', loading, disabled, small, style }) {
    const { palette, scheme } = useTheme();
    const styles = useThemedStyles(makeStyles);
    const tones = makeTONES(palette, scheme);
    const tone = tones[variant] || tones.solid;
    const inactive = disabled || loading;

    const handlePress = (e) => {
        if (!inactive) {
            tapLight();
        }
        if (onPress) onPress(e);
    };

    return (
        <TouchableOpacity
            activeOpacity={0.85}
            onPress={handlePress}
            disabled={inactive}
            style={[
                styles.base,
                small && styles.small,
                tone.bordered && styles.bordered,
                { backgroundColor: disabled ? palette.cream : tone.bg },
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator size="small" color={tone.fg} />
            ) : (
                <Text style={[styles.label, small && styles.labelSmall, { color: disabled ? palette.slate : tone.fg }]}>{label}</Text>
            )}
        </TouchableOpacity>
    );
}

const makeStyles = (palette) => StyleSheet.create({
    base: {
        minHeight: 48,
        minWidth: 80,
        flexShrink: 0,
        borderRadius: radius.input,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing(5),
        paddingVertical: spacing(3),
        overflow: 'hidden',
    },
    small: { minHeight: 44, paddingHorizontal: spacing(3), paddingVertical: spacing(2), borderRadius: 10 },
    bordered: { borderWidth: 1.5, borderColor: palette.line },
    label: { fontSize: 15, fontWeight: '700', letterSpacing: 0.2 },
    labelSmall: { fontSize: 13 },
});