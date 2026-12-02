import { Platform } from 'react-native';
import { palette } from './palette';

// One soft, cool shadow across cards, sheets and floating actions —
// low opacity + large radius reads as "elevated surface", not drop-shadow.
export const shadow = Platform.select({
  ios: {
    shadowColor: palette.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  android: { elevation: 2 },
  default: {},
});
