import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Window } from '../../components/windows/Window';
import { Y2KButton } from '../../components/buttons/Y2KButton';
import { useAuth } from '../../hooks/useAuth';
import { colors, spacing, typography } from '../../theme';

export function ProfileScreen() {
  const { supabaseUser, logout } = useAuth();

  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={styles.container}
    >
      <Window title="Profile.exe" icon="👤" style={styles.window}>
        <View style={styles.content}>
          {supabaseUser && (
            <View style={styles.userInfo}>
              <Text style={styles.email}>{supabaseUser.email}</Text>
              {supabaseUser.user_metadata?.display_name && (
                <Text style={styles.displayName}>
                  {supabaseUser.user_metadata.display_name}
                </Text>
              )}
              {supabaseUser.user_metadata?.username && (
                <Text style={styles.username}>
                  @{supabaseUser.user_metadata.username}
                </Text>
              )}
            </View>
          )}
          <Y2KButton
            title="Logout"
            onPress={logout}
            variant="secondary"
            size="medium"
            style={styles.logoutButton}
          />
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
    justifyContent: 'space-between',
    paddingVertical: spacing.lg,
  },
  userInfo: {
    gap: spacing.sm,
  },
  email: {
    ...typography.titleMedium,
    color: colors.textPrimary,
  },
  displayName: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
  },
  username: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },
  logoutButton: {
    width: '100%',
  },
});
