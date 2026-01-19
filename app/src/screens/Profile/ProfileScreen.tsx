import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Window } from '../../components/windows/Window';
import { Y2KButton } from '../../components/buttons/Y2KButton';
import { FriendSearchModal } from '../../components/modals/FriendSearchModal';
import { useAuth } from '../../hooks/useAuth';
import { colors, spacing, typography } from '../../theme';

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { supabaseUser, logout } = useAuth();
  const [showFriendSearch, setShowFriendSearch] = useState(false);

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
      <Window title="Profile.exe" icon="👤" style={styles.window}>
        <View style={styles.content}>
          {/* User Info */}
          <View style={styles.userInfo}>
            <Text style={styles.email}>{supabaseUser?.email || 'Not logged in'}</Text>
            {supabaseUser?.user_metadata?.display_name && (
              <Text style={styles.displayName}>
                {supabaseUser.user_metadata.display_name}
              </Text>
            )}
            {supabaseUser?.user_metadata?.username && (
              <Text style={styles.username}>
                @{supabaseUser.user_metadata.username}
              </Text>
            )}
          </View>

          {/* Find Friends Button */}
          <Y2KButton
            title="👥 Find Friends"
            onPress={() => setShowFriendSearch(true)}
            variant="primary"
            size="medium"
          />

          {/* Logout Button */}
          <Y2KButton
            title="Logout"
            onPress={logout}
            variant="secondary"
            size="medium"
          />
        </View>
      </Window>

      {/* Friend Search Modal */}
      <FriendSearchModal
        visible={showFriendSearch}
        onClose={() => setShowFriendSearch(false)}
      />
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
    padding: spacing.lg,
    gap: spacing.xl,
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
});
