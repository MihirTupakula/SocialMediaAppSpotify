import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Window } from '../../components/windows/Window';
import { colors, spacing, typography } from '../../theme';

export function GamesScreen() {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={[
        styles.container,
        {
          paddingTop: insets.top, // Safe area for notch/status bar
        }
      ]}
    >
      <Window title="Games.exe" icon="🎮" style={styles.window}>
        <View style={styles.content}>
          <Text style={styles.emoji}>🎮</Text>
          <Text style={styles.title}>Games</Text>
          <Text style={styles.placeholder}>Coming soon...</Text>
        </View>
      </Window>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  window: {
    flex: 1,
    margin: spacing.md,
    marginTop: 0, // No top margin, safe area padding handles it
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    paddingBottom: 90, // Account for taller navigation bar
  },
  emoji: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  title: {
    ...typography.titleLarge,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  placeholder: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },
});
