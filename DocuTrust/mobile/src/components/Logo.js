import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useThemedStyles } from '../core/theme/ThemeProvider';

// Canonical DocuTrust mark: a notary seal — circle top, pointed bottom — with an
// engraved check. Plain Views only (no images, no vector dependencies).
// Geometry lives in a 0..100 design space shared verbatim with
// web/components/Logo.jsx and scripts/gen-brand-assets.mjs; the colors come from
// the active theme palette (ThemeProvider) so the mark follows dark mode too.
const STROKE = 7; // check stroke width, design units

const POINTS = [
  { x: 34, y: 46 },
  { x: 46, y: 58 },
  { x: 68, y: 34 },
];

// Each check segment becomes a rounded bar; +STROKE compensates the round caps so
// the endpoints match the SVG stroke rendering exactly.
function bar(index) {
  const a = POINTS[index];
  const b = POINTS[index + 1];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    length: Math.hypot(dx, dy) + STROKE,
    cx: (a.x + b.x) / 2,
    cy: (a.y + b.y) / 2,
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}

const BARS = [bar(0), bar(1)];

export default function Logo({ size = 40, style }) {
  const styles = useThemedStyles(makeStyles);
  const u = (v) => (v / 100) * size;
  return (
    <View
      style={[{ width: size, height: size }, style]}
      accessibilityRole="image"
      accessibilityLabel="DocuTrust seal"
    >
      {/* seal body: circle top */}
      <View
        style={[
          styles.circle,
          { left: u(18), top: u(8), width: u(64), height: u(64), borderRadius: u(32) },
        ]}
      />
      {/* seal body: pointed bottom — tangent triangle, apex at (50, 92) */}
      <View
        style={[
          styles.point,
          {
            left: u(24.78),
            top: u(59.69),
            borderLeftWidth: u(25.22),
            borderRightWidth: u(25.22),
            borderTopWidth: u(32.31),
          },
        ]}
      />
      {/* engraved check: two rounded strokes */}
      {BARS.map((barItem, index) => (
        <View
          key={index}
          style={[
            styles.bar,
            {
              left: u(barItem.cx - barItem.length / 2),
              top: u(barItem.cy - STROKE / 2),
              width: u(barItem.length),
              height: u(STROKE),
              borderRadius: u(STROKE / 2),
              transform: [{ rotate: `${barItem.angle}deg` }],
            },
          ]}
        />
      ))}
    </View>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  circle: { position: 'absolute', backgroundColor: palette.amber },
  point: {
    position: 'absolute',
    width: 0,
    height: 0,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: palette.amber,
  },
  bar: { position: 'absolute', backgroundColor: palette.ink },
});
