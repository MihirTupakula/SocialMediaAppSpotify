import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Window } from '../../components/windows/Window';
import { colors, spacing, typography } from '../../theme';

export function GamesScreen() {
  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={styles.container}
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
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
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
