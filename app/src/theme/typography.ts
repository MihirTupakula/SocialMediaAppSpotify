import { Platform } from 'react-native';

// Y2K Typography - Slightly UI/monospaced feel
export const typography = {
  // Titles
  titleLarge: {
    fontSize: 28,
    fontWeight: '700' as const,
    fontFamily: Platform.select({
      ios: 'Courier',
      android: 'monospace',
      default: 'monospace',
    }),
    letterSpacing: 0.5,
  },
  titleMedium: {
    fontSize: 22,
    fontWeight: '700' as const,
    fontFamily: Platform.select({
      ios: 'Courier',
      android: 'monospace',
      default: 'monospace',
    }),
    letterSpacing: 0.5,
  },
  titleSmall: {
    fontSize: 18,
    fontWeight: '600' as const,
    fontFamily: Platform.select({
      ios: 'Courier',
      android: 'monospace',
      default: 'monospace',
    }),
  },
  
  // Body
  bodyLarge: {
    fontSize: 16,
    fontWeight: '400' as const,
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'sans-serif',
    }),
  },
  bodyMedium: {
    fontSize: 14,
    fontWeight: '400' as const,
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'sans-serif',
    }),
  },
  bodySmall: {
    fontSize: 12,
    fontWeight: '400' as const,
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'sans-serif',
    }),
  },
  
  // Caption
  caption: {
    fontSize: 11,
    fontWeight: '400' as const,
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'sans-serif',
    }),
    opacity: 0.7,
  },
  
  // Button
  button: {
    fontSize: 16,
    fontWeight: '600' as const,
    fontFamily: Platform.select({
      ios: 'Courier',
      android: 'monospace',
      default: 'monospace',
    }),
    letterSpacing: 1,
  },
};

