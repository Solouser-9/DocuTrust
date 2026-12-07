import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useThemedStyles } from '../core/theme/ThemeProvider';
import { radius } from '../core/theme/radius';
import { shadow } from '../core/theme/shadows';
import { spacing } from '../core/theme/spacing';
import { type } from '../core/theme/typography';
import { formatBytes, relativeTime } from '../core/utils/formatters';
import { docTypeColor, docTypeLabel } from '../microservices/documents/model';
import StampBadge from './StampBadge';

export default function FileTabCard({ doc, onPress, meta, right, style }) {
  const styles = useThemedStyles(makeStyles);
  return (
      <Animated.View sharedTransitionTag={`doc-card-${doc.id}`} style={[styles.card, style]}>
        <TouchableOpacity onPress={onPress} disabled={!onPress} activeOpacity={0.9} style={styles.touchable}>
          <View style={[styles.strip, { backgroundColor: docTypeColor(doc.docType) }]} />
          <View style={styles.body}>
            <Text style={styles.eyebrow}>{docTypeLabel(doc.docType)}</Text>
            <Animated.Text sharedTransitionTag={`doc-title-${doc.id}`} style={styles.title} numberOfLines={1}>
              {doc.title}
            </Animated.Text>
            <Text style={styles.meta} numberOfLines={1}>
              {meta || `${relativeTime(doc.updatedAt || doc.createdAt)} · ${formatBytes(doc.fileSize)}`}
            </Text>
          </View>

          <View style={styles.rightWrapper}>
            {right !== undefined ? right : <StampBadge status={doc.status} small />}
          </View>
        </TouchableOpacity>
      </Animated.View>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  card: {
    backgroundColor: palette.paper,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: palette.line,
    marginBottom: spacing(2.5),
    ...shadow,
  },
  touchable: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.card,
    overflow: 'hidden', // <-- THE FIX: Clips the color strip safely inside the rounded borders
  },
  strip: { width: 4, alignSelf: 'stretch' },
  body: { flex: 1, padding: spacing(3), paddingRight: spacing(2) },
  eyebrow: { ...type.micro, fontSize: 10, marginBottom: 2 },
  title: { ...type.body, fontWeight: '600', marginBottom: 2 },
  meta: { fontSize: 12, color: palette.slate },
  rightWrapper: {
    paddingRight: spacing(3),
    justifyContent: 'center',
  },
});