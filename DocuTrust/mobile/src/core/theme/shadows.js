import { Platform } from 'react-native';
import { activePalette } from './palette';

// One soft, cool shadow across cards, sheets and floating actions —
// low opacity + large radius reads as "elevated surface", not drop-shadow.
// shadowColor resolves through activePalette() when the object is spread
// into a style (inside useThemedStyles factories), so it tracks dark mode.
export const shadow = Platform.select({
  ios: {
    get shadowColor() { return activePalette().shadow; },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  android: { elevation: 2 },
  default: {},
});
